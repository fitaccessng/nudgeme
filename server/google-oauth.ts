import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const stateLifetimeSeconds = 10 * 60;

const signedStateSchema = z.object({
  state: z.string().regex(/^[A-Za-z0-9_-]{40,}={0,2}$/),
  verifier: z.string().regex(/^[A-Za-z0-9_-]{40,}={0,2}$/),
  expiresAt: z.number().int().positive(),
}).strict();

function signature(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function constantTimeEqual(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export function createGoogleOAuthState(secret: string): { state: string; cookieValue: string; challenge: string } {
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    state,
    verifier,
    expiresAt: Math.floor(Date.now() / 1000) + stateLifetimeSeconds,
  })).toString("base64url");

  return {
    state,
    cookieValue: `${payload}.${signature(payload, secret)}`,
    challenge: createHash("sha256").update(verifier).digest("base64url"),
  };
}

export function verifyGoogleOAuthState(secret: string, cookieValue: string, returnedState: string): string | null {
  const [payload, providedSignature, extra] = cookieValue.split(".");
  if (!payload || !providedSignature || extra || !constantTimeEqual(signature(payload, secret), providedSignature)) {
    return null;
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  const parsed = signedStateSchema.safeParse(decoded);
  if (!parsed.success || parsed.data.expiresAt <= Math.floor(Date.now() / 1000) ||
      !constantTimeEqual(parsed.data.state, returnedState)) {
    return null;
  }
  return parsed.data.verifier;
}
