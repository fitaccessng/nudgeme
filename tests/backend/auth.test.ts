import assert from "node:assert/strict";
import { test } from "node:test";

process.env.AUTH_SECRET = "test-secret-with-at-least-thirty-two-characters";
const { issueSession, sessionUserId } = await import("../../server/auth.ts");

function tokenFor(userId: string): string {
  const cookies: Array<{ name: string; value: string }> = [];
  const response = {
    cookie(name: string, value: string) { cookies.push({ name, value }); },
  };
  issueSession(userId, response as never);
  return cookies.find((cookie) => cookie.name === "nudge_session")!.value;
}

test("signed sessions identify their subject", () => {
  const token = tokenFor("user-123");
  assert.equal(sessionUserId(token), "user-123");
});

test("session parser rejects tampering, malformed values, and missing tokens", () => {
  const token = tokenFor("user-123");
  assert.equal(sessionUserId(`${token.slice(0, -1)}x`), null);
  assert.equal(sessionUserId("not-a-token"), null);
  assert.equal(sessionUserId(undefined), null);
});
