import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { after, before, test } from "node:test";

process.env.AUTH_SECRET = "test-secret-with-at-least-thirty-two-characters";
process.env.NODE_ENV = "test";
process.env.GOOGLE_CLIENT_ID = "test-google-client-id";
process.env.GOOGLE_CLIENT_SECRET = "test-google-client-secret";
const dataDirectory = mkdtempSync(join(tmpdir(), "nudge-google-oauth-"));
process.env.DATABASE_PATH = join(dataDirectory, "test.sqlite");
const [{ default: app }, { db }] = await Promise.all([
  import("../../server/app.ts"),
  import("../../server/db.ts"),
]);

const originalFetch = globalThis.fetch;
let server: ReturnType<typeof app.listen>;
let baseUrl: string;

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`;
  process.env.APP_URL = baseUrl;
});

after(async () => {
  globalThis.fetch = originalFetch;
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  db.close();
  rmSync(dataDirectory, { recursive: true, force: true });
});

async function beginFlow() {
  const response = await originalFetch(`${baseUrl}/api/auth/google`, { redirect: "manual" });
  assert.equal(response.status, 302);
  const authorizationUrl = new URL(response.headers.get("location")!);
  const cookie = response.headers.getSetCookie().find((value) => value.startsWith("nudge_google_oauth="));
  assert.ok(cookie);
  assert.match(cookie, /;\s*HttpOnly/i);
  assert.match(cookie, /;\s*SameSite=Lax/i);
  assert.match(cookie, /;\s*Max-Age=600/i);
  return {
    authorizationUrl,
    cookie: cookie.split(";")[0],
    state: authorizationUrl.searchParams.get("state")!,
  };
}

async function finishFlow(
  flow: Awaited<ReturnType<typeof beginFlow>>,
  profile: Record<string, unknown>,
) {
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url === "https://oauth2.googleapis.com/token") {
      const body = new URLSearchParams(String(init?.body));
      assert.equal(body.get("client_id"), "test-google-client-id");
      assert.equal(body.get("client_secret"), "test-google-client-secret");
      assert.equal(body.get("redirect_uri"), `${baseUrl}/api/auth/google/callback`);
      assert.ok(body.get("code_verifier"));
      return Response.json({ access_token: "mock-google-access-token" });
    }
    if (url === "https://openidconnect.googleapis.com/v1/userinfo") {
      assert.equal(new Headers(init?.headers).get("authorization"), "Bearer mock-google-access-token");
      return Response.json(profile);
    }
    throw new Error(`Unexpected OAuth request: ${url}`);
  };

  return originalFetch(
    `${baseUrl}/api/auth/google/callback?code=mock-code&state=${encodeURIComponent(flow.state)}`,
    { headers: { Cookie: flow.cookie }, redirect: "manual" },
  );
}

test("Google sign-in starts a PKCE authorization flow with short-lived HttpOnly state", async () => {
  const flow = await beginFlow();
  assert.equal(flow.authorizationUrl.origin, "https://accounts.google.com");
  assert.equal(flow.authorizationUrl.searchParams.get("client_id"), "test-google-client-id");
  assert.equal(flow.authorizationUrl.searchParams.get("redirect_uri"), `${baseUrl}/api/auth/google/callback`);
  assert.equal(flow.authorizationUrl.searchParams.get("code_challenge_method"), "S256");
  assert.equal(flow.authorizationUrl.searchParams.get("response_type"), "code");
  assert.equal(flow.authorizationUrl.searchParams.has("client_secret"), false);
  assert.match(flow.cookie, /^nudge_google_oauth=/);
});

test("Google sign-in reports missing deployment credentials without starting OAuth", async () => {
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  delete process.env.GOOGLE_CLIENT_SECRET;
  try {
    const response = await originalFetch(`${baseUrl}/api/auth/google`, { redirect: "manual" });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), "/login?google=unavailable");
  } finally {
    process.env.GOOGLE_CLIENT_SECRET = clientSecret;
  }
});

test("Google callback creates a verified account and establishes the app session", async () => {
  const flow = await beginFlow();
  const response = await finishFlow(flow, {
    sub: "google-sub-new",
    email: "google-user@example.com",
    email_verified: true,
    name: "Google User",
  });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), `${baseUrl}/app`);

  const sessionCookie = response.headers.getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .find((cookie) => cookie.startsWith("nudge_session="));
  assert.ok(sessionCookie);
  const me = await originalFetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(me.status, 200);
  assert.equal((await me.json() as { email: string; name: string }).email, "google-user@example.com");
  assert.equal(db.prepare("SELECT google_sub FROM users WHERE email=?").get("google-user@example.com").google_sub, "google-sub-new");
});

test("Google sign-in links to an existing account with the same verified email", async () => {
  const userCountBeforeRegistration = db.prepare("SELECT COUNT(*) AS count FROM users").get().count as number;
  const registration = await originalFetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "existing@example.com",
      password: "existing-account-password",
      name: "Existing Account",
    }),
  });
  assert.equal(registration.status, 201);
  const existingUserId = (await registration.json() as { id: string }).id;

  const flow = await beginFlow();
  const response = await finishFlow(flow, {
    sub: "google-sub-existing",
    email: "existing@example.com",
    email_verified: true,
    name: "Google Profile",
  });
  assert.equal(response.status, 303);
  assert.equal(db.prepare("SELECT id,google_sub FROM users WHERE email=?").get("existing@example.com").id, existingUserId);
  assert.equal(db.prepare("SELECT google_sub FROM users WHERE id=?").get(existingUserId).google_sub, "google-sub-existing");
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM users").get().count, userCountBeforeRegistration + 1);
});

test("Google callback rejects unverified emails and mismatched OAuth state", async () => {
  const unverifiedFlow = await beginFlow();
  const unverified = await finishFlow(unverifiedFlow, {
    sub: "google-sub-unverified",
    email: "unverified@example.com",
    email_verified: false,
  });
  assert.equal(unverified.status, 303);
  assert.match(unverified.headers.get("location")!, /google=failed/);
  assert.equal(db.prepare("SELECT 1 FROM users WHERE email=?").get("unverified@example.com"), undefined);

  const invalidStateFlow = await beginFlow();
  const invalidState = await originalFetch(
    `${baseUrl}/api/auth/google/callback?code=mock-code&state=wrong-state`,
    { headers: { Cookie: invalidStateFlow.cookie }, redirect: "manual" },
  );
  assert.equal(invalidState.status, 303);
  assert.match(invalidState.headers.get("location")!, /google=failed/);
});
