import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { after, before, test } from "node:test";

process.env.AUTH_SECRET = "test-secret-with-at-least-thirty-two-characters";
process.env.NODE_ENV = "test";
process.env.AI_PROVIDER = "gemini";
process.env.GEMINI_API_KEY = "test-gemini-api-key";
process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";
const dataDirectory = mkdtempSync(join(tmpdir(), "nudge-ai-generator-"));
process.env.DATABASE_PATH = join(dataDirectory, "test.sqlite");
const [{ default: app }, { db }] = await Promise.all([
  import("../../server/app.ts"),
  import("../../server/db.ts"),
]);

let server: ReturnType<typeof app.listen>;
let baseUrl: string;
let sessionCookie = "";
let csrfToken = "";

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`;

  const registration = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "ai@example.com",
      password: "ai-test-password-123",
      name: "AI Test",
    }),
  });
  assert.equal(registration.status, 201);
  const cookies = registration.headers.getSetCookie().map((cookie) => cookie.split(";")[0]);
  sessionCookie = cookies.find((cookie) => cookie.startsWith("nudge_session=")) ?? "";
  const csrfCookie = cookies.find((cookie) => cookie.startsWith("nudge_csrf=")) ?? "";
  csrfToken = csrfCookie.slice("nudge_csrf=".length);
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  db.close();
  rmSync(dataDirectory, { recursive: true, force: true });
});

test("AI status reports the low-cost Gemini Flash-Lite model", async () => {
  const response = await fetch(`${baseUrl}/api/ai/status`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    enabled: true,
    provider: "gemini",
    model: "gemini-3.5-flash-lite",
    modelLabel: "Gemini Flash-Lite (low-cost)",
  });
});

test("typed instructions generate structured popup settings through Gemini", async () => {
  const originalFetch = globalThis.fetch;
  let submittedBody: Record<string, unknown> | undefined;
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input),
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("authorization"), `Bearer ${process.env.GEMINI_API_KEY}`);
    submittedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    const messages = submittedBody.messages as Array<{ role: string; content: string }>;
    assert.match(messages[0].content, /complete, concise website popup/);
    assert.equal(JSON.parse(messages[1].content).instructions,
      "Welcome flower-shop visitors and invite them to join the email list.");
    return new Response(JSON.stringify({
      choices: [{
        message: {
          content: JSON.stringify({
            name: "Flower shop welcome",
            headline: "A little welcome for you",
            body: "Join our list for fresh flowers and seasonal notes.",
            buttonText: "Join the list",
            buttonUrl: "",
            format: "slide-in",
            trigger: "scroll",
            formEnabled: true,
          }),
        },
      }],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };

  try {
    const response = await originalFetch(`${baseUrl}/api/ai/generate`, {
      method: "POST",
      headers: {
        Cookie: `${sessionCookie}; nudge_csrf=${csrfToken}`,
        "X-CSRF-Token": csrfToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: "Welcome flower-shop visitors and invite them to join the email list.",
      }),
    });
    assert.equal(response.status, 200);
    const result = await response.json() as { content: Record<string, unknown> };
    assert.deepEqual(result.content, {
      name: "Flower shop welcome",
      headline: "A little welcome for you",
      body: "Join our list for fresh flowers and seasonal notes.",
      buttonText: "Join the list",
      buttonUrl: "",
      format: "slide-in",
      trigger: "scroll",
      formEnabled: true,
    });
    assert.ok(submittedBody);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
