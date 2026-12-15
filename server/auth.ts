import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

const cookieName = "nudge_session";
const csrfName = "nudge_csrf";
const lifetimeSeconds = 60 * 60 * 24 * 7;
const secret = process.env.AUTH_SECRET;
if (!secret || secret.length < 32) {
  throw new Error("AUTH_SECRET must be configured with at least 32 characters");
}

function sign(value: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function issueSession(userId: string, response: Response, version = 0): void {
  const payload = Buffer.from(JSON.stringify({
    sub: userId, exp: Math.floor(Date.now() / 1000) + lifetimeSeconds, ver: version,
  })).toString("base64url");
  const token = `${payload}.${sign(payload)}`;
  const csrf = randomBytes(32).toString("base64url");
  const secure = process.env.NODE_ENV === "production";
  // Production dashboards may live on a different site from the API. SameSite=None
  // is required for those credentialed requests and is only valid with Secure.
  const sameSite = secure ? "none" : "lax";
  response.cookie(cookieName, token, {
    httpOnly: true, secure, sameSite, path: "/", maxAge: lifetimeSeconds * 1000,
  });
  response.cookie(csrfName, csrf, {
    httpOnly: false, secure, sameSite, path: "/", maxAge: lifetimeSeconds * 1000,
  });
}

export function clearSession(response: Response): void {
  const secure = process.env.NODE_ENV === "production";
  const sameSite = secure ? "none" : "lax";
  response.clearCookie(cookieName, { httpOnly: true, secure, sameSite, path: "/" });
  response.clearCookie(csrfName, { httpOnly: false, secure, sameSite, path: "/" });
}

function sessionClaims(token?: string): { sub: string; exp: number; ver: number } | null {
  if (!token) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: string; exp?: number; ver?: number };
    if (!data.sub || !data.exp || data.exp <= Math.floor(Date.now() / 1000)) return null;
    if (data.ver !== undefined && (!Number.isSafeInteger(data.ver) || data.ver < 0)) return null;
    return { sub: data.sub, exp: data.exp, ver: data.ver ?? 0 };
  } catch {
    return null;
  }
}

export function sessionUserId(token?: string): string | null {
  return sessionClaims(token)?.sub ?? null;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const claims = sessionClaims(req.cookies?.[cookieName]);
  if (!claims) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  try {
    // Load the database lazily so token parsing utilities remain independently testable.
    const { db } = await import("./db.js");
    const user = db.prepare("SELECT role,auth_version FROM users WHERE id=?").get(claims.sub) as
      { role: string; auth_version: number } | undefined;
    if (!user || user.auth_version !== claims.ver) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    res.locals.userId = claims.sub;
    res.locals.userRole = user.role;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireCsrf(req: Request, res: Response, next: NextFunction): void {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("origin");
  const allowlist = (process.env.CORS_ORIGINS ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  if (origin && !allowlist.includes(origin)) {
    res.status(403).json({ error: "Origin is not allowed" });
    return;
  }
  const cookie = req.cookies?.[csrfName];
  const header = req.get("x-csrf-token");
  if (!cookie || !header || cookie.length !== header.length ||
      !timingSafeEqual(Buffer.from(cookie), Buffer.from(header))) {
    res.status(403).json({ error: "CSRF token is missing or invalid" });
    return;
  }
  next();
}
