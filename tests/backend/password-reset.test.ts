import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

process.env.AUTH_SECRET = "test-secret-with-at-least-thirty-two-characters";
process.env.NODE_ENV = "test";
delete process.env.PASSWORD_RESET_DELIVERY_URL;
delete process.env.PASSWORD_RESET_DELIVERY_TOKEN;
process.env.APP_URL = "http://localhost:5173";
const dataDirectory = mkdtempSync(join(tmpdir(), "nudge-password-reset-"));
process.env.DATABASE_PATH = join(dataDirectory, "test.sqlite");
const [{ default: app }, { db }] = await Promise.all([
  import("../../server/app.ts"),
  import("../../server/db.ts"),
]);

let server: ReturnType<typeof app.listen>;
let baseUrl: string;
let userId: string;
let sessionCookie: string;

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  db.close();
  rmSync(dataDirectory, { recursive: true, force: true });
});

async function post(path: string, body: unknown, cookie?: string): Promise<Response> {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

test("auth registration, current-user, and plans routes start and respond", async () => {
  const registration = await post("/api/auth/register", {
    email: "recovery@example.com",
    password: "original-password-123",
    name: "Recovery",
  });
  assert.equal(registration.status, 201);
  const registered = await registration.json() as { id: string };
  userId = registered.id;
  const cookies = registration.headers.getSetCookie();
  sessionCookie = cookies.map((cookie) => cookie.split(";")[0]).join("; ");

  const me = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: sessionCookie } });
  assert.equal(me.status, 200);
  assert.equal((await me.json() as { id: string }).id, userId);

  const plans = await fetch(`${baseUrl}/api/billing/plans`);
  assert.equal(plans.status, 200);
  assert.ok(Array.isArray((await plans.json() as { plans: unknown[] }).plans));
});

test("password reset request does not reveal accounts or leak tokens without delivery config", async () => {
  const known = await post("/api/auth/forgot-password", { email: "recovery@example.com" });
  const unknown = await post("/api/auth/forgot-password", { email: "missing@example.com" });
  assert.equal(known.status, 503);
  assert.equal(unknown.status, 503);
  assert.deepEqual(await known.json(), await unknown.json());
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM password_reset_tokens").get().count, 0);
});

test("configured delivery receives a one-time link while unknown accounts get a null-recipient request", async () => {
  let payload: any;
  let failDelivery = false;
  const deliveryServer = createServer((request, response) => {
    assert.equal(request.headers.authorization, "Bearer reset-delivery-test-secret");
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      response.writeHead(failDelivery ? 500 : 204).end();
    });
  });
  await new Promise<void>((resolve) => deliveryServer.listen(0, "127.0.0.1", resolve));
  const address = deliveryServer.address();
  assert.ok(address && typeof address !== "string");
  process.env.PASSWORD_RESET_DELIVERY_URL = `http://127.0.0.1:${address.port}/deliver`;
  process.env.PASSWORD_RESET_DELIVERY_TOKEN = "reset-delivery-test-secret";

  try {
    const known = await post("/api/auth/forgot-password", { email: "recovery@example.com" });
    assert.equal(known.status, 202);
    const knownResponse = await known.json();
    assert.equal(payload.to, "recovery@example.com");
    assert.equal(payload.type, "password_reset");
    const token = new URL(payload.resetUrl).searchParams.get("token");
    assert.ok(token);
    const tokenHash = createHash("sha256").update(token).digest("hex");
    assert.equal(db.prepare("SELECT token_hash FROM password_reset_tokens WHERE user_id=?").get(userId).token_hash, tokenHash);
    assert.equal(db.prepare("SELECT 1 FROM password_reset_tokens WHERE token_hash=?").get(token), undefined);

    const unknown = await post("/api/auth/forgot-password", { email: "missing@example.com" });
    assert.equal(unknown.status, 202);
    assert.deepEqual(await unknown.json(), knownResponse);
    assert.deepEqual([payload.to, payload.resetUrl, payload.expiresAt], [null, null, null]);

    failDelivery = true;
    const knownFailure = await post("/api/auth/forgot-password", { email: "recovery@example.com" });
    const unknownFailure = await post("/api/auth/forgot-password", { email: "missing@example.com" });
    assert.equal(knownFailure.status, 503);
    assert.equal(unknownFailure.status, 503);
    assert.deepEqual(await knownFailure.json(), await unknownFailure.json());
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM password_reset_tokens").get().count, 0);
  } finally {
    delete process.env.PASSWORD_RESET_DELIVERY_URL;
    delete process.env.PASSWORD_RESET_DELIVERY_TOKEN;
    await new Promise<void>((resolve, reject) =>
      deliveryServer.close((error) => error ? reject(error) : resolve()));
  }
});

test("reset accepts a hashed, unexpired token once and invalidates existing sessions", async () => {
  const rawToken = randomBytes(32).toString("base64url");
  const digest = createHash("sha256").update(rawToken).digest("hex");
  db.prepare(`INSERT INTO password_reset_tokens(token_hash,user_id,expires_at,created_at)
    VALUES(?,?,?,?)`).run(digest, userId, new Date(Date.now() + 60_000).toISOString(), new Date().toISOString());

  const reset = await post("/api/auth/reset-password", {
    token: rawToken,
    newPassword: "a-new-password-456",
  });
  assert.equal(reset.status, 200);
  assert.deepEqual(await reset.json(), { changed: true });
  assert.equal(db.prepare("SELECT 1 FROM password_reset_tokens WHERE token_hash=?").get(digest), undefined);

  const user = db.prepare("SELECT password_hash,auth_version FROM users WHERE id=?").get(userId) as
    { password_hash: string; auth_version: number };
  const bcrypt = (await import("bcryptjs")).default;
  assert.equal(await bcrypt.compare("a-new-password-456", user.password_hash), true);
  assert.equal(user.auth_version, 1);

  const replay = await post("/api/auth/reset-password", {
    token: rawToken,
    newPassword: "another-new-password-789",
  });
  assert.equal(replay.status, 400);
  const oldSession = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: sessionCookie } });
  assert.equal(oldSession.status, 401);
});

test("reset rejects expired tokens and passwords below registration policy", async () => {
  const expiredToken = randomBytes(32).toString("base64url");
  db.prepare(`INSERT INTO password_reset_tokens(token_hash,user_id,expires_at,created_at)
    VALUES(?,?,?,?)`).run(
    createHash("sha256").update(expiredToken).digest("hex"),
    userId,
    new Date(Date.now() - 60_000).toISOString(),
    new Date().toISOString(),
  );
  const expired = await post("/api/auth/reset-password", {
    token: expiredToken,
    newPassword: "another-new-password-789",
  });
  assert.equal(expired.status, 400);

  const weakToken = randomBytes(32).toString("base64url");
  db.prepare(`INSERT INTO password_reset_tokens(token_hash,user_id,expires_at,created_at)
    VALUES(?,?,?,?)`).run(
    createHash("sha256").update(weakToken).digest("hex"),
    userId,
    new Date(Date.now() + 60_000).toISOString(),
    new Date().toISOString(),
  );
  const weak = await post("/api/auth/reset-password", { token: weakToken, newPassword: "too-short" });
  assert.equal(weak.status, 400);
});
