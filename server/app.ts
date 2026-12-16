import express, { type Request, type Response, type NextFunction } from "express";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "./db.js";
import { clearSession, issueSession, requireAuth, requireCsrf } from "./auth.js";
import { verifyBachsSignature } from "./bachs-signature.js";
import { createGoogleOAuthState, verifyGoogleOAuthState } from "./google-oauth.js";

declare global {
  namespace Express {
    interface Request { cookies?: Record<string, string> }
  }
}

const app = express();
const now = () => new Date().toISOString();
const id = () => randomUUID();
type JsonRecord = Record<string, unknown>;
function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonRecord : null;
}
function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.length ? value : null;
}
function metadataValue(data: JsonRecord, key: string): string | null {
  return stringValue(asRecord(data.metadata)?.[key]);
}
function bachsCustomerId(value: unknown): string | null {
  const customer = asRecord(value);
  const candidate = stringValue(customer?.customer_id) || stringValue(customer?.id);
  return candidate && /^cust_[A-Za-z0-9]+$/.test(candidate) ? candidate : null;
}
function bachsSubscriptionId(value: unknown): string | null {
  if (typeof value === "string") return /^sub_[A-Za-z0-9]+$/.test(value) ? value : null;
  const subscription = asRecord(value);
  const candidate = stringValue(subscription?.subscription_id) || stringValue(subscription?.id);
  return candidate && /^sub_[A-Za-z0-9]+$/.test(candidate) ? candidate : null;
}
function bachsChargeId(value: unknown): string | null {
  if (typeof value === "string") return /^ch_[A-Za-z0-9]+$/.test(value) ? value : null;
  const charge = asRecord(value);
  const candidate = stringValue(charge?.charge_id) || stringValue(charge?.id);
  return candidate && /^ch_[A-Za-z0-9]+$/.test(candidate) ? candidate : null;
}
function billingRecordFor(data: JsonRecord, checkoutId?: string | null, subscriptionId?: string | null) {
  const localId = metadataValue(data, "nudge_billing_id");
  if (localId) {
    const record = db.prepare(`SELECT id,user_id,plan,mode,status,processor_checkout_id
      FROM billing_sessions WHERE id=?`).get(localId) as
      { id: string; user_id: string; plan: string; mode: string; status: string; processor_checkout_id: string } | undefined;
    if (!record) throw new Error("Bachs event references a checkout record that is not available yet");
    if (checkoutId && !record.processor_checkout_id.startsWith("pending_") &&
        record.processor_checkout_id !== checkoutId) {
      throw new Error("Bachs checkout identifier does not match the stored record");
    }
    return record;
  }
  if (checkoutId) {
    return db.prepare(`SELECT id,user_id,plan,mode,status,processor_checkout_id
      FROM billing_sessions WHERE processor_checkout_id=?`).get(checkoutId) as
      { id: string; user_id: string; plan: string; mode: string; status: string; processor_checkout_id: string } | undefined;
  }
  if (subscriptionId) {
    return db.prepare(`SELECT id,user_id,plan,mode,status,processor_checkout_id
      FROM billing_sessions WHERE bachs_subscription_id=?`).get(subscriptionId) as
      { id: string; user_id: string; plan: string; mode: string; status: string; processor_checkout_id: string } | undefined;
  }
  return undefined;
}
function activateEntitlement(record: { id: string; plan: string }, eventType: string, status: string) {
  db.prepare(`UPDATE entitlements SET status='active',updated_at=?
    WHERE billing_session_id=? AND status!='revoked'`).run(now(), record.id);
  db.prepare("UPDATE billing_sessions SET status=? WHERE id=?")
    .run(status === "paid" ? "paid" : "completed", record.id);
  writeAudit(null, "billing.entitlement.activated", "billing_session", record.id, {
    plan: record.plan,
    processor: "bachs",
    processorEvent: eventType,
  });
}
function expireEntitlement(record: { id: string }, status: "expired" | "failed", eventType: string) {
  db.prepare("UPDATE billing_sessions SET status=? WHERE id=?").run(status, record.id);
  db.prepare("UPDATE entitlements SET status='expired',updated_at=? WHERE billing_session_id=? AND status!='revoked'")
    .run(now(), record.id);
  writeAudit(null, `billing.${status}`, "billing_session", record.id, {
    processor: "bachs",
    processorEvent: eventType,
  });
}
const emailSchema = z.string().trim().email().max(254).transform((v) => v.toLowerCase());
const passwordSchema = z.string().min(12).max(128);
function boundedJson(value: unknown, depth = 0): boolean {
  if (depth > 8) return false;
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "string") return value.length <= 4096;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.length <= 100 && value.every((item) => boundedJson(item, depth + 1));
  if (typeof value !== "object") return false;
  const entries = Object.entries(value as Record<string, unknown>);
  return entries.length <= 100 && entries.every(([key, item]) =>
    /^[A-Za-z0-9_.-]{1,80}$/.test(key) && !["__proto__", "prototype", "constructor"].includes(key) &&
    boundedJson(item, depth + 1));
}
const builderConfigSchema = z.custom<Record<string, unknown>>((value) => {
  if (!value || typeof value !== "object" || Array.isArray(value) || !boundedJson(value)) return false;
  try { return JSON.stringify(value).length <= 16_384; } catch { return false; }
}, "Builder configuration must be a bounded JSON object");
const boundedJsonValueSchema = z.custom<unknown>((value) => boundedJson(value), "Expected bounded JSON value");
const blocksSchema = z.custom<unknown>((value) => {
  if (!boundedJson(value)) return false;
  try { return JSON.stringify(value).length <= 16_384; } catch { return false; }
}, "Blocks must be bounded JSON");
const interactionSchema = z.object({
  type: z.enum(["spin-to-win", "scratch-card", "quiz", "poll", "discount-reveal"]),
  prompt: z.string().trim().max(500).optional(),
  options: z.array(z.string().trim().min(1).max(120)).max(10).optional(),
  revealText: z.string().trim().max(500).optional(),
  discountCode: z.string().trim().max(80).optional(),
  buttonText: z.string().trim().max(80).optional(),
  correctOption: z.number().int().min(0).max(9).optional(),
  correctText: z.string().trim().max(160).optional(),
  incorrectText: z.string().trim().max(160).optional(),
}).strict().superRefine((value, ctx) => {
  if (["spin-to-win", "quiz", "poll"].includes(value.type) && (!value.options || value.options.length < 2)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["options"], message: "At least two options are required" });
  }
  if (["scratch-card", "discount-reveal"].includes(value.type) && !value.revealText && !value.discountCode) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["revealText"], message: "A reveal value is required" });
  }
  if (value.correctOption !== undefined && value.type !== "quiz") {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["correctOption"], message: "Only quizzes can define a correct option" });
  }
});
const campaignContent = z.object({
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().max(2000).optional().default(""),
  buttonText: z.string().trim().max(80).optional().default(""),
  buttonUrl: z.string().url().max(2048).optional().or(z.literal("")),
  form: z.boolean().optional().default(false),
}).strict();
const campaignConfig = z.object({
  type: z.enum(["modal", "slide-in", "toast", "announcement", "fullscreen"]).default("modal"),
  trigger: z.enum(["delay", "scroll", "click", "exit-intent", "inactivity", "returning"]).default("delay"),
  delayMs: z.number().int().min(0).max(600000).default(3000),
  scrollPercent: z.number().min(1).max(100).default(50),
  clickSelector: z.string().max(200).optional(),
  inactivityMs: z.number().int().min(1000).max(3600000).default(30000),
  frequency: z.enum(["session", "daily", "always"]).default("daily"),
  devices: z.array(z.enum(["mobile", "desktop", "tablet"])).max(3).default(["mobile", "desktop", "tablet"]),
  targeting: z.object({
    paths: z.array(z.string().max(200)).max(30).default([]),
    excludePaths: z.array(z.string().max(200)).max(30).default([]),
    returningOnly: z.boolean().default(false),
  }).strict().default({ paths: [], excludePaths: [], returningOnly: false }),
  theme: z.record(z.string().max(40), z.string().max(100)).optional(),
  interaction: interactionSchema.optional(),
  blocks: blocksSchema.optional(),
  builderConfig: builderConfigSchema.optional(),
}).strict();
const campaignAliasConfig = campaignConfig.partial().extend({
  name: z.string().trim().min(1).max(120).optional(),
  status: z.enum(["draft", "published", "paused"]).optional(),
  format: z.enum(["modal", "slide-in", "toast", "announcement", "fullscreen"]).optional(),
  headline: z.string().trim().min(1).max(160).optional(),
  body: z.string().trim().max(2000).optional(),
  buttonText: z.string().trim().max(80).optional(),
  buttonUrl: z.string().url().max(2048).optional().or(z.literal("")),
  formEnabled: z.boolean().optional(),
  delay: z.number().min(0).max(600).optional(),
  scrollDepth: z.number().min(1).max(100).optional(),
  urlRules: z.array(z.string().max(200)).max(30).optional(),
  blocks: blocksSchema.optional(),
  builderConfig: builderConfigSchema.optional(),
}).catchall(boundedJsonValueSchema).superRefine((value, ctx) => {
  for (const key of Object.keys(value)) {
    if (!/^[A-Za-z0-9_.-]{1,80}$/.test(key) || ["__proto__", "prototype", "constructor"].includes(key)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: "Invalid builder config key" });
    }
  }
});
const campaignPayloadSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  websiteId: z.string().uuid().optional(),
  status: z.enum(["draft", "published", "paused"]).optional(),
  content: campaignContent.optional(),
  config: campaignAliasConfig.optional(),
  format: z.enum(["modal", "slide-in", "toast", "announcement", "fullscreen"]).optional(),
  headline: z.string().trim().min(1).max(160).optional(),
  body: z.string().trim().max(2000).optional(),
  buttonText: z.string().trim().max(80).optional(),
  buttonUrl: z.string().url().max(2048).optional().or(z.literal("")),
  formEnabled: z.boolean().optional(),
  trigger: z.enum(["delay", "scroll", "click", "exit-intent", "inactivity", "returning"]).optional(),
  delay: z.number().min(0).max(600).optional(),
  scrollDepth: z.number().min(1).max(100).optional(),
  frequency: z.enum(["session", "daily", "always"]).optional(),
  devices: z.array(z.enum(["mobile", "desktop", "tablet"])).max(3).optional(),
  urlRules: z.array(z.string().max(200)).max(30).optional(),
  theme: z.record(z.string().max(40), z.string().max(100)).optional(),
  interaction: interactionSchema.optional(),
  blocks: blocksSchema.optional(),
  builderConfig: builderConfigSchema.optional(),
}).strict();
const safeJson = (value: unknown) => JSON.stringify(value);

function readCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie ?? "";
  const result: Record<string, string> = {};
  for (const pair of header.split(";")) {
    const at = pair.indexOf("=");
    if (at > 0) {
      try { result[pair.slice(0, at).trim()] = decodeURIComponent(pair.slice(at + 1).trim()); } catch { /* ignore malformed cookie */ }
    }
  }
  return result;
}

app.disable("x-powered-by");
app.use((req, _res, next) => {
  // Cookie parsing is intentionally local so cookie values are not trusted as decoded input.
  req.cookies = readCookies(req);
  next();
});
app.post("/api/billing/webhook", express.raw({ type: "application/json", limit: "64kb" }), (req, res) => {
  const webhookSecret = process.env.BACHS_WEBHOOK_SECRET;
  if (!webhookSecret) return res.status(503).json({
    error: "Bachs webhook handling is disabled: BACHS_WEBHOOK_SECRET is not configured",
    code: "BACHS_WEBHOOK_NOT_CONFIGURED",
    requiredConfiguration: "BACHS_WEBHOOK_SECRET",
  });
  if (!Buffer.isBuffer(req.body) || !verifyBachsSignature(req.body, {
    signatureV2: req.get("x-bachs-signature-v2"),
    signature: req.get("x-bachs-signature"),
    timestamp: req.get("x-bachs-timestamp"),
  }, webhookSecret)) {
    return res.status(400).json({ error: "Invalid Bachs webhook signature" });
  }
  let event: JsonRecord;
  try {
    const parsed: unknown = JSON.parse(req.body.toString("utf8"));
    const parsedEvent = asRecord(parsed);
    if (!parsedEvent) return res.status(400).json({ error: "Malformed Bachs event" });
    event = parsedEvent;
  } catch {
    return res.status(400).json({ error: "Invalid webhook JSON" });
  }
  const eventId = stringValue(event.id);
  const eventType = stringValue(event.type);
  const data = asRecord(event.data);
  if (!eventId || !eventType || !data) return res.status(400).json({ error: "Malformed Bachs event" });
  if (eventType === "checkout.completed" &&
      !/^chk_[A-Za-z0-9_-]+$/.test(stringValue(data.checkout_id) ?? "")) {
    return res.status(400).json({ error: "Bachs checkout completion is missing a valid checkout ID" });
  }

  try {
    db.transaction(() => {
      if (db.prepare("SELECT 1 FROM bachs_webhook_events WHERE event_id=?").get(eventId)) return;
      const checkoutId = stringValue(data.checkout_id);
      const subscriptionId = bachsSubscriptionId(data.subscription_id || data.subscription);

      if (eventType === "checkout.completed") {
        const record = billingRecordFor(data, checkoutId, subscriptionId);
        if (record) {
          const paymentStatus = stringValue(data.payment_status);
          const customerId = bachsCustomerId(data.customer);
          const linkedSubscriptionId = bachsSubscriptionId(data.subscription);
          const chargeId = bachsChargeId(data.charge);
          db.prepare(`UPDATE billing_sessions SET processor_checkout_id=?,
            bachs_subscription_id=COALESCE(?,bachs_subscription_id),
            bachs_customer_id=COALESCE(?,bachs_customer_id),
            bachs_charge_id=COALESCE(?,bachs_charge_id) WHERE id=?`)
            .run(checkoutId, linkedSubscriptionId, customerId, chargeId, record.id);
          if (paymentStatus === "paid" || paymentStatus === "no_payment_required") {
            activateEntitlement(record, eventType, paymentStatus);
          }
        }
      } else if (eventType === "checkout.expired") {
        const record = billingRecordFor(data, checkoutId);
        if (record) expireEntitlement(record, "expired", eventType);
      } else if (eventType === "collection.succeeded") {
        const record = billingRecordFor(data, checkoutId);
        if (record) {
          const chargeId = bachsChargeId(data.charge_id);
          if (chargeId) db.prepare("UPDATE billing_sessions SET bachs_charge_id=? WHERE id=?").run(chargeId, record.id);
          if (record.mode === "payment") activateEntitlement(record, eventType, "paid");
        }
      } else if (eventType === "customer.subscription.created" || eventType === "customer.subscription.updated") {
        const record = billingRecordFor(data, null, subscriptionId);
        if (record && subscriptionId) {
          const customerId = bachsCustomerId(data.customer);
          db.prepare(`UPDATE billing_sessions SET bachs_subscription_id=?,
            bachs_customer_id=COALESCE(?,bachs_customer_id) WHERE id=?`)
            .run(subscriptionId, customerId, record.id);
          const status = stringValue(data.status);
          if (status === "active" || status === "trialing") {
            activateEntitlement(record, eventType, "paid");
          } else if (status === "past_due" || status === "unpaid") {
            expireEntitlement(record, "failed", eventType);
          } else if (status === "canceled" || status === "paused") {
            expireEntitlement(record, "expired", eventType);
          }
        }
      } else if (eventType === "customer.subscription.deleted") {
        const record = billingRecordFor(data, null, subscriptionId);
        if (record) expireEntitlement(record, "expired", eventType);
      } else if (eventType === "invoice.payment_failed" || eventType === "invoice.paid") {
        const invoiceSubscriptionId = bachsSubscriptionId(data.subscription);
        const record = billingRecordFor(data, null, invoiceSubscriptionId);
        if (record) {
          if (eventType === "invoice.paid") activateEntitlement(record, eventType, "paid");
          else expireEntitlement(record, "failed", eventType);
        }
      } else if (eventType === "refund.paid") {
        const chargeId = bachsChargeId(data.charge_id);
        if (chargeId) {
          const rows = db.prepare("SELECT id FROM billing_sessions WHERE bachs_charge_id=?").all(chargeId) as { id: string }[];
          for (const record of rows) {
            db.prepare("UPDATE billing_sessions SET status='refunded' WHERE id=?").run(record.id);
            db.prepare("UPDATE entitlements SET status='revoked',updated_at=? WHERE billing_session_id=?")
              .run(now(), record.id);
            writeAudit(null, "billing.payment.refunded", "billing_session", record.id, {
              processor: "bachs", processorEvent: eventType,
            });
          }
        }
      }
      db.prepare("INSERT INTO bachs_webhook_events(event_id,event_type,received_at) VALUES(?,?,?)")
        .run(eventId, eventType, now());
    })();
    res.status(200).json({ received: true });
  } catch (error) {
    console.error("Bachs webhook processing failed", error);
    res.status(500).json({ error: "Unable to process Bachs webhook" });
  }
});
app.use(express.json({ limit: "32kb", strict: true }));

const corsOrigins = new Set((process.env.CORS_ORIGINS ?? "").split(",").map((v) => v.trim()).filter(Boolean));
function publicOriginAllowed(key: string, origin: string): boolean {
  try {
    const row = db.prepare("SELECT domains FROM websites WHERE public_key = ?").get(key) as { domains: string } | undefined;
    return !!row && (JSON.parse(row.domains) as string[]).includes(origin);
  } catch { return false; }
}
app.use((req, res, next) => {
  const origin = req.get("origin");
  let allowed = !origin || corsOrigins.has(origin);
  const match = req.path.match(/^\/api\/public\/site\/([^/]+)(?:\/|$)/);
  if (!allowed && origin && match) allowed = publicOriginAllowed(match[1], origin);
  if (origin && allowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", corsOrigins.has(origin) ? "true" : "false");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,X-CSRF-Token");
  }
  if (req.method === "OPTIONS") {
    if (!allowed) return res.status(403).end();
    return res.status(204).end();
  }
  if (origin && !allowed && !req.path.startsWith("/api/public/site/")) {
    return res.status(403).json({ error: "Origin is not allowed" });
  }
  next();
});

// Lightweight per-process throttling is a safety net; deploy behind a shared limiter for multi-worker setups.
const buckets = new Map<string, { count: number; reset: number }>();
app.use((req, res, next) => {
  const category = req.path.startsWith("/api/auth") ? "auth" :
    req.path.startsWith("/api/public/site/") && req.path.endsWith("/leads") ? "leads" :
    req.path.startsWith("/api/public/site/") ? "widget" : "api";
  const key = `${req.ip}:${category}`;
  const limit = category === "auth" ? 20 : category === "leads" ? 30 : category === "widget" ? 300 : 240;
  const current = buckets.get(key);
  if (!current || current.reset < Date.now()) buckets.set(key, { count: 1, reset: Date.now() + 60_000 });
  else if (++current.count > limit) return res.status(429).json({ error: "Too many requests" });
  if (buckets.size > 10000) {
    for (const [k, value] of buckets) if (value.reset < Date.now()) buckets.delete(k);
  }
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// Dashboard mutations require CSRF proof; anonymous widget event requests do not use cookies.
app.use("/api", (req, res, next) => {
  if (req.cookies?.nudge_session && !req.path.startsWith("/public/site/")) return requireCsrf(req, res, next);
  next();
});

function validate<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw Object.assign(new Error("Invalid request data"), {
    status: 400, details: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
  });
  return parsed.data;
}
function ownedWebsite(websiteId: string, userId: string): boolean {
  return !!db.prepare("SELECT 1 FROM websites WHERE id = ? AND owner_id = ?").get(websiteId, userId);
}
function ownedCampaign(campaignId: string, userId: string): boolean {
  return !!db.prepare(`SELECT 1 FROM campaigns c JOIN websites w ON w.id=c.website_id
    WHERE c.id=? AND w.owner_id=?`).get(campaignId, userId);
}
function requireAdmin(_req: Request, res: Response, next: NextFunction): void {
  const configuredIds = (process.env.ADMIN_USER_IDS ?? "").split(",").map((value) => value.trim()).filter(Boolean);
  if (!configuredIds.length) {
    res.status(503).json({ error: "Admin access is disabled: configure ADMIN_USER_IDS" });
    return;
  }
  const user = db.prepare("SELECT role FROM users WHERE id=?").get(res.locals.userId) as { role: string } | undefined;
  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Administrator access required" });
    return;
  }
  res.locals.userRole = user.role;
  next();
}
function writeAudit(actorId: string | null, action: string, entityType: string, entityId: string, metadata: unknown = {}): void {
  db.prepare(`INSERT INTO audit_logs(id,actor_id,action,entity_type,entity_id,metadata,created_at)
    VALUES(?,?,?,?,?,?,?)`).run(id(), actorId, action, entityType, entityId, safeJson(metadata), now());
}
function requireWebsite(req: Request, res: Response): boolean {
  const websiteId = String(req.params.websiteId ?? req.params.id ?? "");
  if (!ownedWebsite(websiteId, res.locals.userId)) {
    res.status(404).json({ error: "Website not found" });
    return false;
  }
  return true;
}
function toCampaign(row: any): any {
  const content = JSON.parse(row.content);
  const storedConfig = JSON.parse(row.config);
  const aliasConfig = {
    ...(storedConfig.builderConfig ?? {}),
    ...storedConfig,
    name: row.name,
    status: row.status,
    format: storedConfig.type,
    headline: content.title,
    body: content.body,
    buttonText: content.buttonText,
    buttonUrl: content.buttonUrl,
    formEnabled: content.form,
    delay: storedConfig.delayMs / 1000,
    scrollDepth: storedConfig.scrollPercent,
    urlRules: storedConfig.targeting?.paths ?? [],
    theme: storedConfig.theme ?? {},
  };
  return {
    ...row,
    websiteId: row.website_id,
    content,
    config: aliasConfig,
    format: aliasConfig.format,
    headline: aliasConfig.headline,
    body: aliasConfig.body,
    buttonText: aliasConfig.buttonText,
    buttonUrl: aliasConfig.buttonUrl,
    trigger: storedConfig.trigger,
    delay: aliasConfig.delay,
    scrollDepth: aliasConfig.scrollDepth,
    frequency: storedConfig.frequency,
    devices: storedConfig.devices,
    urlRules: aliasConfig.urlRules,
    theme: storedConfig.theme ?? {},
    interaction: storedConfig.interaction,
    blocks: storedConfig.blocks,
    builderConfig: storedConfig.builderConfig ?? {},
    formEnabled: aliasConfig.formEnabled,
  };
}
function normalizeCampaign(input: any, fallback?: any): { name: string; content: any; config: any; status: string } {
  const oldContent = fallback?.content ?? {};
  const oldConfig = fallback?.config ?? {};
  const alias = input.config ?? {};
  const knownConfigKeys = new Set([
    "name", "status", "format", "headline", "body", "buttonText", "buttonUrl", "formEnabled",
    "delay", "scrollDepth", "urlRules", "type", "trigger", "delayMs", "scrollPercent",
    "clickSelector", "inactivityMs", "frequency", "devices", "targeting", "theme",
    "interaction", "blocks", "builderConfig",
  ]);
  const customBuilderFields = Object.fromEntries(Object.entries(alias)
    .filter(([key]) => !knownConfigKeys.has(key)));
  const name = input.name ?? alias.name ?? fallback?.name;
  if (typeof name !== "string") {
    throw Object.assign(new Error("Campaign name is required"), { status: 400 });
  }
  const content = campaignContent.parse({
    title: input.headline ?? alias.headline ?? input.content?.title ?? oldContent.title,
    body: input.body ?? alias.body ?? input.content?.body ?? oldContent.body ?? "",
    buttonText: input.buttonText ?? alias.buttonText ?? input.content?.buttonText ?? oldContent.buttonText ?? "",
    buttonUrl: input.buttonUrl ?? alias.buttonUrl ?? input.content?.buttonUrl ?? oldContent.buttonUrl ?? "",
    form: input.formEnabled ?? alias.formEnabled ?? input.content?.form ?? oldContent.form ?? false,
  });
  const oldTargeting = oldConfig.targeting ?? {};
  const config = campaignConfig.parse({
    type: input.format ?? alias.format ?? alias.type ?? oldConfig.type,
    trigger: input.trigger ?? alias.trigger ?? oldConfig.trigger,
    delayMs: input.delay !== undefined ? Math.round(input.delay * 1000)
      : alias.delay !== undefined ? Math.round(alias.delay * 1000) : (alias.delayMs ?? oldConfig.delayMs),
    scrollPercent: input.scrollDepth ?? alias.scrollDepth ?? alias.scrollPercent ?? oldConfig.scrollPercent,
    clickSelector: alias.clickSelector ?? oldConfig.clickSelector,
    inactivityMs: alias.inactivityMs ?? oldConfig.inactivityMs,
    frequency: input.frequency ?? alias.frequency ?? oldConfig.frequency,
    devices: input.devices ?? alias.devices ?? oldConfig.devices,
    targeting: {
      ...oldTargeting,
      ...(alias.targeting ?? {}),
      paths: input.urlRules ?? alias.urlRules ?? alias.targeting?.paths ?? oldTargeting.paths,
    },
    theme: input.theme ?? alias.theme ?? oldConfig.theme,
    interaction: input.interaction ?? alias.interaction ?? oldConfig.interaction,
    blocks: input.blocks ?? alias.blocks ?? oldConfig.blocks,
    builderConfig: {
      ...(oldConfig.builderConfig ?? {}),
      ...customBuilderFields,
      ...(alias.builderConfig ?? {}),
      ...(input.builderConfig ?? {}),
    },
  });
  return {
    name,
    content,
    config,
    status: input.status ?? alias.status ?? fallback?.status ?? "draft",
  };
}
function toWebsite(row: any): any {
  return { ...row, domains: JSON.parse(row.domains) };
}

app.get("/health", (_req, res) => res.json({ status: "ok" }));

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(1).max(100).optional(),
}).strict();
const googleTokenSchema = z.object({ access_token: z.string().min(1).max(8192) });
const googleProfileSchema = z.object({
  sub: z.string().min(1).max(255),
  email: emailSchema,
  email_verified: z.boolean(),
  name: z.string().trim().max(100).optional(),
}).passthrough();
const googleStateCookie = "nudge_google_oauth";
const googleStateCookiePath = "/api/auth/google";

function googleOAuthConfig(): { clientId: string; clientSecret: string; appUrl: URL; redirectUri: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const appUrl = appBaseUrl();
  if (!clientId || !clientSecret || !appUrl) return null;
  const callback = new URL("/api/auth/google/callback", appUrl);
  return { clientId, clientSecret, appUrl: new URL(appUrl), redirectUri: callback.toString() };
}

function clearGoogleOAuthState(res: Response): void {
  const secure = process.env.NODE_ENV === "production";
  res.clearCookie(googleStateCookie, {
    httpOnly: true, secure, sameSite: "lax", path: googleStateCookiePath,
  });
}

function googleOAuthFailure(res: Response, appUrl: URL | null, reason: "unavailable" | "failed"): void {
  const destination = appUrl ? new URL("/login", appUrl) : new URL("/login", "http://localhost");
  destination.searchParams.set("google", reason);
  res.redirect(303, appUrl ? destination.toString() : `${destination.pathname}${destination.search}`);
}

app.get("/api/auth/google", (req, res) => {
  const config = googleOAuthConfig();
  if (!config) {
    res.setHeader("Cache-Control", "no-store");
    return googleOAuthFailure(res, null, "unavailable");
  }

  const requestHost = req.get("host");
  if (requestHost && requestHost.toLowerCase() !== config.appUrl.host.toLowerCase()) {
    return res.redirect(302, new URL("/api/auth/google", config.appUrl).toString());
  }

  const authSecret = process.env.AUTH_SECRET;
  if (!authSecret || authSecret.length < 32) {
    res.setHeader("Cache-Control", "no-store");
    return googleOAuthFailure(res, config.appUrl, "unavailable");
  }

  const { state, cookieValue, challenge } = createGoogleOAuthState(authSecret);
  res.setHeader("Cache-Control", "no-store");
  res.cookie(googleStateCookie, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: googleStateCookiePath,
    maxAge: 10 * 60 * 1000,
  });

  const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorizationUrl.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  return res.redirect(302, authorizationUrl.toString());
});

app.get("/api/auth/google/callback", async (req, res, next) => {
  const config = googleOAuthConfig();
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  clearGoogleOAuthState(res);

  if (!config) return googleOAuthFailure(res, null, "unavailable");
  if (typeof req.query.error === "string" || typeof req.query.code !== "string" ||
      typeof req.query.state !== "string") {
    return googleOAuthFailure(res, config.appUrl, "failed");
  }
  const authSecret = process.env.AUTH_SECRET;
  const cookieValue = req.cookies?.[googleStateCookie];
  if (!authSecret || !cookieValue) return googleOAuthFailure(res, config.appUrl, "failed");
  const verifier = verifyGoogleOAuthState(authSecret, cookieValue, req.query.state);
  if (!verifier) return googleOAuthFailure(res, config.appUrl, "failed");

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code: req.query.code,
        code_verifier: verifier,
        grant_type: "authorization_code",
        redirect_uri: config.redirectUri,
      }),
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!tokenResponse?.ok) return googleOAuthFailure(res, config.appUrl, "failed");
    const tokenPayload = await tokenResponse.json().catch(() => null);
    const token = googleTokenSchema.safeParse(tokenPayload);
    if (!token.success) return googleOAuthFailure(res, config.appUrl, "failed");

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${token.data.access_token}` },
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (!profileResponse?.ok) return googleOAuthFailure(res, config.appUrl, "failed");
    const profilePayload = await profileResponse.json().catch(() => null);
    const profile = googleProfileSchema.safeParse(profilePayload);
    if (!profile.success || !profile.data.email_verified) {
      return googleOAuthFailure(res, config.appUrl, "failed");
    }

    const linkedUser = db.prepare("SELECT id,auth_version FROM users WHERE google_sub=?")
      .get(profile.data.sub) as { id: string; auth_version: number } | undefined;
    let user = linkedUser;
    if (!user) {
      const emailUser = db.prepare("SELECT id,google_sub,auth_version FROM users WHERE email=?")
        .get(profile.data.email) as { id: string; google_sub: string | null; auth_version: number } | undefined;
      if (emailUser?.google_sub && emailUser.google_sub !== profile.data.sub) {
        return googleOAuthFailure(res, config.appUrl, "failed");
      }

      if (emailUser) {
        db.prepare(`UPDATE users SET google_sub=?,name=CASE WHEN name='' THEN ? ELSE name END
          WHERE id=? AND (google_sub IS NULL OR google_sub=?)`)
          .run(profile.data.sub, profile.data.name ?? "", emailUser.id, profile.data.sub);
        user = db.prepare("SELECT id,auth_version FROM users WHERE google_sub=?")
          .get(profile.data.sub) as { id: string; auth_version: number } | undefined;
      } else {
        const userId = id();
        const passwordHash = await bcrypt.hash(randomBytes(32).toString("base64url"), 12);
        try {
          db.prepare(`INSERT INTO users(id,email,password_hash,name,profile_json,created_at,google_sub)
            VALUES(?,?,?,?,?,?,?)`)
            .run(userId, profile.data.email, passwordHash, profile.data.name ?? "", "{}", now(), profile.data.sub);
          user = { id: userId, auth_version: 0 };
        } catch (error) {
          if ((error as { code?: string })?.code !== "SQLITE_CONSTRAINT_UNIQUE") throw error;
          user = db.prepare("SELECT id,auth_version FROM users WHERE google_sub=?")
            .get(profile.data.sub) as { id: string; auth_version: number } | undefined;
          if (!user) return googleOAuthFailure(res, config.appUrl, "failed");
        }
      }
    }

    if (!user) return googleOAuthFailure(res, config.appUrl, "failed");
    issueSession(user.id, res, user.auth_version);
    return res.redirect(303, new URL("/app", config.appUrl).toString());
  } catch (error) {
    return next(error);
  }
});

app.post("/api/auth/register", async (req, res, next) => {
  try {
    const input = validate(registerSchema, req.body);
    const userId = id();
    const hash = await bcrypt.hash(input.password, 12);
    db.prepare("INSERT INTO users(id,email,password_hash,name,profile_json,created_at) VALUES(?,?,?,?,?,?)")
      .run(userId, input.email, hash, input.name ?? "", "{}", now());
    issueSession(userId, res);
    res.status(201).json({ id: userId, email: input.email });
  } catch (error: any) {
    if (error?.code === "SQLITE_CONSTRAINT_UNIQUE") return res.status(409).json({ error: "Email is already registered" });
    next(error);
  }
});
app.post("/api/auth/login", async (req, res, next) => {
  try {
    const input = validate(registerSchema, req.body);
    const user = db.prepare("SELECT id,email,password_hash,auth_version FROM users WHERE email=?").get(input.email) as any;
    if (!user || !(await bcrypt.compare(input.password, user.password_hash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    issueSession(user.id, res, user.auth_version);
    res.json({ id: user.id, email: user.email });
  } catch (error) { next(error); }
});
const passwordResetRequestSchema = z.object({ email: emailSchema }).strict();
const passwordResetSchema = z.object({
  token: z.string().min(32).max(128),
  newPassword: passwordSchema,
}).strict();
const passwordResetLifetimeMs = 30 * 60 * 1000;
const passwordResetResponse = { message: "If the account exists, recovery instructions will be sent when available." };

function passwordResetDeliveryConfig(): { url: URL; token: string; appUrl: URL } | null {
  const rawUrl = process.env.PASSWORD_RESET_DELIVERY_URL;
  const deliveryToken = process.env.PASSWORD_RESET_DELIVERY_TOKEN;
  const rawAppUrl = process.env.APP_URL;
  if (!rawUrl || !deliveryToken || !rawAppUrl) return null;
  try {
    const url = new URL(rawUrl);
    const appUrl = new URL(rawAppUrl);
    const localHttpAllowed = ["development", "test"].includes(process.env.NODE_ENV ?? "");
    const isLocalHost = (hostname: string) =>
      hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
    if ((!["https:"].includes(url.protocol) && !(localHttpAllowed && url.protocol === "http:" && isLocalHost(url.hostname))) ||
        (!["https:"].includes(appUrl.protocol) && !(localHttpAllowed && appUrl.protocol === "http:" && isLocalHost(appUrl.hostname))) ||
        url.username || url.password || appUrl.username || appUrl.password) return null;
    return { url, token: deliveryToken, appUrl };
  } catch {
    return null;
  }
}

app.post("/api/auth/forgot-password", async (req, res) => {
  const parsed = passwordResetRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "A valid email address is required" });
  const delivery = passwordResetDeliveryConfig();
  if (!delivery) return res.status(503).json({
    error: "Password recovery is unavailable until a secure delivery endpoint is configured",
    code: "PASSWORD_RESET_DELIVERY_NOT_CONFIGURED",
    requiredConfiguration: ["APP_URL", "PASSWORD_RESET_DELIVERY_URL", "PASSWORD_RESET_DELIVERY_TOKEN"],
  });

  db.prepare("DELETE FROM password_reset_tokens WHERE expires_at<=?").run(now());
  const user = db.prepare("SELECT id,email FROM users WHERE email=?").get(parsed.data.email) as
    { id: string; email: string } | undefined;
  let tokenHash: string | undefined;
  let resetUrl: string | null = null;
  let expiresAt: string | null = null;
  if (user) {
    const token = randomBytes(32).toString("base64url");
    tokenHash = createHash("sha256").update(token).digest("hex");
    expiresAt = new Date(Date.now() + passwordResetLifetimeMs).toISOString();
    db.transaction(() => {
      db.prepare("DELETE FROM password_reset_tokens WHERE user_id=?").run(user.id);
      db.prepare("INSERT INTO password_reset_tokens(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)")
        .run(tokenHash, user.id, expiresAt, now());
    })();

    const link = new URL("/reset-password", delivery.appUrl);
    link.searchParams.set("token", token);
    resetUrl = link.toString();
  }
  let deliveryFailed = false;
  try {
    // The receiver must ignore requests with a null recipient (unknown account).
    // Using the same delivery path for both cases reduces account-existence timing leaks.
    const response = await fetch(delivery.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${delivery.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "password_reset",
        to: user?.email ?? null,
        resetUrl,
        expiresAt,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error("Password reset delivery failed");
  } catch {
    if (tokenHash) db.prepare("DELETE FROM password_reset_tokens WHERE token_hash=?").run(tokenHash);
    console.error("Password reset delivery failed");
    deliveryFailed = true;
  }
  if (deliveryFailed) {
    return res.status(503).json({ error: "Password reset delivery is temporarily unavailable" });
  }
  return res.status(202).json(passwordResetResponse);
});

app.post("/api/auth/reset-password", async (req, res, next) => {
  try {
    const input = validate(passwordResetSchema, req.body);
    const tokenHash = createHash("sha256").update(input.token).digest("hex");
    const tokenRecord = db.prepare(`SELECT user_id,expires_at FROM password_reset_tokens
      WHERE token_hash=?`).get(tokenHash) as { user_id: string; expires_at: string } | undefined;
    if (!tokenRecord || Date.parse(tokenRecord.expires_at) <= Date.now()) {
      db.prepare("DELETE FROM password_reset_tokens WHERE token_hash=?").run(tokenHash);
      return res.status(400).json({ error: "Password reset token is invalid or expired" });
    }

    const passwordHash = await bcrypt.hash(input.newPassword, 12);
    const changed = db.transaction(() => {
      const consumed = db.prepare("DELETE FROM password_reset_tokens WHERE token_hash=? AND expires_at>?")
        .run(tokenHash, now());
      if (!consumed.changes) return false;
      const updated = db.prepare(`UPDATE users SET password_hash=?,auth_version=auth_version+1
        WHERE id=?`).run(passwordHash, tokenRecord.user_id);
      if (!updated.changes) return false;
      db.prepare("DELETE FROM password_reset_tokens WHERE user_id=?").run(tokenRecord.user_id);
      return true;
    })();
    if (!changed) return res.status(400).json({ error: "Password reset token is invalid or expired" });
    clearSession(res);
    return res.json({ changed: true });
  } catch (error) { next(error); }
});
app.post("/api/auth/logout", requireAuth, (_req, res) => {
  clearSession(res);
  res.status(204).end();
});
app.get("/api/auth/me", requireAuth, (_req, res) => {
  const user = db.prepare(`SELECT id,email,name,profile_json AS profile,role,created_at AS createdAt
    FROM users WHERE id=?`).get(res.locals.userId) as any;
  if (!user) return res.status(401).json({ error: "Authentication required" });
  res.json({ ...user, profile: JSON.parse(user.profile) });
});
const profileSchema = builderConfigSchema;
app.patch("/api/auth/me", requireAuth, (req, res, next) => {
  try {
    const input = validate(z.object({
      name: z.string().trim().min(1).max(100).optional(),
      email: emailSchema.optional(),
      profile: profileSchema.optional(),
    }).strict(), req.body);
    if (!Object.keys(input).length) return res.status(400).json({ error: "At least one field is required" });
    const current = db.prepare("SELECT name,email,profile_json FROM users WHERE id=?").get(res.locals.userId) as any;
    if (!current) return res.status(401).json({ error: "Authentication required" });
    const updatedProfile = input.profile
      ? validate(profileSchema, { ...JSON.parse(current.profile_json), ...input.profile })
      : JSON.parse(current.profile_json);
    db.prepare("UPDATE users SET name=?,email=?,profile_json=? WHERE id=?")
      .run(input.name ?? current.name, input.email ?? current.email, safeJson(updatedProfile), res.locals.userId);
    const updated = db.prepare(`SELECT id,email,name,profile_json AS profile,role,created_at AS createdAt
      FROM users WHERE id=?`).get(res.locals.userId) as any;
    res.json({ ...updated, profile: JSON.parse(updated.profile) });
  } catch (error: any) {
    if (error?.code === "SQLITE_CONSTRAINT_UNIQUE") return res.status(409).json({ error: "Email address is already in use" });
    next(error);
  }
});
app.post("/api/auth/change-password", requireAuth, async (req, res, next) => {
  try {
    const input = validate(z.object({
      currentPassword: z.string().min(1).max(128),
      newPassword: passwordSchema,
    }).strict(), req.body);
    const user = db.prepare("SELECT password_hash,auth_version FROM users WHERE id=?")
      .get(res.locals.userId) as { password_hash: string; auth_version: number } | undefined;
    if (!user || !(await bcrypt.compare(input.currentPassword, user.password_hash))) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }
    const hash = await bcrypt.hash(input.newPassword, 12);
    const newVersion = user.auth_version + 1;
    const updated = db.prepare("UPDATE users SET password_hash=?,auth_version=? WHERE id=? AND auth_version=?")
      .run(hash, newVersion, res.locals.userId, user.auth_version);
    if (!updated.changes) return res.status(409).json({ error: "Password changed concurrently; please sign in again" });
    issueSession(res.locals.userId, res, newVersion);
    res.json({ changed: true });
  } catch (error) { next(error); }
});

app.get("/api/admin/overview", requireAuth, requireAdmin, (_req, res) => {
  const counts = db.prepare(`SELECT
    (SELECT COUNT(*) FROM users) AS users,
    (SELECT COUNT(*) FROM users WHERE role='admin') AS admins,
    (SELECT COUNT(*) FROM websites) AS websites,
    (SELECT COUNT(*) FROM campaigns) AS campaigns,
    (SELECT COUNT(*) FROM campaigns WHERE status='published') AS activeCampaigns,
    (SELECT COUNT(*) FROM leads) AS leads,
    (SELECT COUNT(*) FROM events WHERE type='impression') AS impressions,
    (SELECT COUNT(*) FROM events WHERE type='click') AS clicks,
    (SELECT COUNT(*) FROM events WHERE type='conversion') AS conversions,
    (SELECT COUNT(*) FROM billing_sessions WHERE status='checkout_created') AS checkoutSessions,
    (SELECT COUNT(*) FROM billing_sessions WHERE status IN ('completed','paid')) AS completedCheckoutSessions,
    (SELECT COUNT(*) FROM entitlements WHERE status='active') AS activeEntitlements`)
    .get() as any;
  const recentUsers = db.prepare(`SELECT id,email,name,role,created_at AS createdAt FROM users
    ORDER BY created_at DESC LIMIT 10`).all();
  const recentCampaigns = (db.prepare(`SELECT c.*,w.owner_id AS ownerId,u.email AS ownerEmail
    FROM campaigns c JOIN websites w ON w.id=c.website_id JOIN users u ON u.id=w.owner_id
    ORDER BY c.updated_at DESC LIMIT 10`).all() as any[]).map((row) => ({
      ...toCampaign(row), ownerId: row.ownerId, ownerEmail: row.ownerEmail,
    }));
  res.json({ ...counts, recentUsers, recentCampaigns });
});
app.get("/api/admin/users", requireAuth, requireAdmin, (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const offset = Math.max(0, Math.min(1000000, Number(req.query.offset) || 0));
  const items = db.prepare(`SELECT id,email,name,role,created_at AS createdAt FROM users
    ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
  const total = (db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number }).count;
  res.json({ items, total, limit, offset });
});
app.get("/api/admin/users/:id", requireAuth, requireAdmin, (req, res) => {
  const user = db.prepare("SELECT id,email,name,role,created_at AS createdAt FROM users WHERE id=?").get(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});
app.patch("/api/admin/users/:id", requireAuth, requireAdmin, (req, res, next) => {
  try {
    const input = validate(z.object({ role: z.enum(["user", "admin"]) }).strict(), req.body);
    const target = db.prepare("SELECT id,role FROM users WHERE id=?").get(req.params.id) as { id: string; role: string } | undefined;
    if (!target) return res.status(404).json({ error: "User not found" });
    if (target.id === res.locals.userId && input.role !== "admin") {
      return res.status(409).json({ error: "You cannot revoke your own administrator role" });
    }
    const configuredIds = (process.env.ADMIN_USER_IDS ?? "").split(",").map((value) => value.trim()).filter(Boolean);
    if (input.role === "user" && configuredIds.includes(target.id)) {
      return res.status(409).json({ error: "Remove this identity from ADMIN_USER_IDS before demoting it" });
    }
    db.transaction(() => {
      db.prepare("UPDATE users SET role=? WHERE id=?").run(input.role, target.id);
      writeAudit(res.locals.userId, "user.role.updated", "user", target.id, { role: input.role });
    })();
    const updated = db.prepare("SELECT id,email,name,role,created_at AS createdAt FROM users WHERE id=?").get(target.id);
    res.json(updated);
  } catch (error) { next(error); }
});
app.get("/api/admin/sites", requireAuth, requireAdmin, (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const offset = Math.max(0, Math.min(1000000, Number(req.query.offset) || 0));
  const rows = db.prepare(`SELECT w.*,u.email AS ownerEmail FROM websites w
    JOIN users u ON u.id=w.owner_id ORDER BY w.created_at DESC LIMIT ? OFFSET ?`).all(limit, offset) as any[];
  res.json({ items: rows.map((row) => ({ ...toWebsite(row), ownerEmail: row.ownerEmail })), limit, offset });
});
app.get("/api/admin/campaigns", requireAuth, requireAdmin, (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const offset = Math.max(0, Math.min(1000000, Number(req.query.offset) || 0));
  const rows = db.prepare(`SELECT c.*,w.owner_id AS ownerId,w.name AS websiteName,u.email AS ownerEmail
    FROM campaigns c JOIN websites w ON w.id=c.website_id JOIN users u ON u.id=w.owner_id
    ORDER BY c.updated_at DESC LIMIT ? OFFSET ?`).all(limit, offset) as any[];
  res.json({ items: rows.map((row) => ({
    ...toCampaign(row), ownerId: row.ownerId, ownerEmail: row.ownerEmail, websiteName: row.websiteName,
  })), limit, offset });
});
app.get("/api/admin/payments", requireAuth, requireAdmin, (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const offset = Math.max(0, Math.min(1000000, Number(req.query.offset) || 0));
  const items = db.prepare(`SELECT b.id,b.user_id AS userId,u.email,b.processor_checkout_id AS checkoutId,
      b.plan,b.status,b.created_at AS createdAt
    FROM billing_sessions b JOIN users u ON u.id=b.user_id
    ORDER BY b.created_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
  res.json({ items, limit, offset, note: "Records reflect Bachs checkout sessions; payment outcomes are confirmed by signed webhooks." });
});
app.get("/api/admin/activity", requireAuth, requireAdmin, (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const items = db.prepare(`SELECT id,source,type,createdAt,actorEmail,entityType,entityId,metadata FROM (
    SELECT a.id,'audit' AS source,a.action AS type,a.created_at AS createdAt,
      u.email AS actorEmail,a.entity_type AS entityType,a.entity_id AS entityId,a.metadata AS metadata
      FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id
    UNION ALL
    SELECT e.id,'event' AS source,e.type,e.created_at AS createdAt,NULL AS actorEmail,
      'campaign' AS entityType,e.campaign_id AS entityId,'{}' AS metadata
      FROM events e
    UNION ALL
    SELECT l.id,'lead' AS source,'lead.created' AS type,l.created_at AS createdAt,NULL AS actorEmail,
      'lead' AS entityType,l.id AS entityId,'{}' AS metadata
      FROM leads l
  ) ORDER BY createdAt DESC LIMIT ?`).all(limit) as any[];
  res.json({ items: items.map((item) => ({ ...item, metadata: JSON.parse(item.metadata) })), limit });
});

app.get("/api/dashboard/metrics", requireAuth, (_req, res) => {
  const ownerId = res.locals.userId;
  const metrics = db.prepare(`SELECT
    (SELECT COUNT(*) FROM websites WHERE owner_id=?) AS websites,
    (SELECT COUNT(*) FROM campaigns c JOIN websites w ON w.id=c.website_id WHERE w.owner_id=?) AS campaigns,
    (SELECT COUNT(*) FROM campaigns c JOIN websites w ON w.id=c.website_id WHERE w.owner_id=? AND c.status='published') AS publishedCampaigns,
    (SELECT COUNT(*) FROM events e JOIN websites w ON w.id=e.website_id WHERE w.owner_id=? AND e.type='impression') AS impressions,
    (SELECT COUNT(*) FROM events e JOIN websites w ON w.id=e.website_id WHERE w.owner_id=? AND e.type='click') AS clicks,
    (SELECT COUNT(*) FROM events e JOIN websites w ON w.id=e.website_id WHERE w.owner_id=? AND e.type='conversion') AS conversions,
    (SELECT COUNT(*) FROM leads l JOIN websites w ON w.id=l.website_id WHERE w.owner_id=?) AS leads`)
    .get(ownerId, ownerId, ownerId, ownerId, ownerId, ownerId, ownerId);
  res.json(metrics);
});

function dashboardSummary(ownerId: string): any {
  const metrics = db.prepare(`SELECT
    (SELECT COUNT(*) FROM events e JOIN websites w ON w.id=e.website_id WHERE w.owner_id=? AND e.type='impression') AS impressions,
    (SELECT COUNT(*) FROM events e JOIN websites w ON w.id=e.website_id WHERE w.owner_id=? AND e.type='click') AS clicks,
    (SELECT COUNT(*) FROM events e JOIN websites w ON w.id=e.website_id WHERE w.owner_id=? AND e.type='conversion') AS conversions,
    (SELECT COUNT(*) FROM campaigns c JOIN websites w ON w.id=c.website_id WHERE w.owner_id=? AND c.status='published') AS activeCampaigns`)
    .get(ownerId, ownerId, ownerId, ownerId) as any;
  const recentCampaigns = (db.prepare(`SELECT c.* FROM campaigns c JOIN websites w ON w.id=c.website_id
    WHERE w.owner_id=? ORDER BY c.updated_at DESC LIMIT 5`).all(ownerId) as any[]).map(toCampaign);
  const activity = db.prepare(`SELECT e.id,'event' AS source,e.type,e.created_at AS createdAt,
      e.campaign_id AS campaignId,c.name AS campaignName
    FROM events e JOIN websites w ON w.id=e.website_id LEFT JOIN campaigns c ON c.id=e.campaign_id
    WHERE w.owner_id=?
    UNION ALL
    SELECT l.id,'lead' AS source,'lead.created' AS type,l.created_at AS createdAt,
      l.campaign_id AS campaignId,c.name AS campaignName
    FROM leads l JOIN websites w ON w.id=l.website_id LEFT JOIN campaigns c ON c.id=l.campaign_id
    WHERE w.owner_id=?
    ORDER BY createdAt DESC LIMIT 10`).all(ownerId, ownerId);
  return { ...metrics, recentCampaigns, activity };
}
app.get("/api/dashboard", requireAuth, (_req, res) => {
  res.json(dashboardSummary(res.locals.userId));
});

const domainList = z.array(z.string().url().max(300)
  .refine((item) => {
    try {
      const url = new URL(item);
      return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
    } catch { return false; }
  }, "HTTP(S) website URL required")).min(1).max(20).transform((items) =>
    [...new Set(items.map((item) => new URL(item).origin))]);
const websiteSchema = z.object({
  name: z.string().trim().min(1).max(100),
  domains: domainList,
}).strict();
app.get("/api/websites", requireAuth, (_req, res) => {
  const rows = db.prepare("SELECT * FROM websites WHERE owner_id=? ORDER BY created_at DESC").all(res.locals.userId);
  res.json({ items: rows.map(toWebsite) });
});
app.post("/api/websites", requireAuth, (req, res, next) => {
  try {
    const input = validate(websiteSchema, req.body);
    const created = now(), websiteId = id(), publicKey = `pub_${randomBytes(24).toString("base64url")}`;
    db.prepare("INSERT INTO websites(id,owner_id,name,domains,public_key,created_at,updated_at) VALUES(?,?,?,?,?,?,?)")
      .run(websiteId, res.locals.userId, input.name, safeJson(input.domains), publicKey, created, created);
    res.status(201).json(toWebsite(db.prepare("SELECT * FROM websites WHERE id=?").get(websiteId)));
  } catch (error) { next(error); }
});
app.get("/api/websites/:id", requireAuth, (req, res) => {
  if (!requireWebsite(req, res)) return;
  res.json(toWebsite(db.prepare("SELECT * FROM websites WHERE id=?").get(req.params.id)));
});
app.patch("/api/websites/:id", requireAuth, (req, res, next) => {
  if (!requireWebsite(req, res)) return;
  try {
    const input = validate(websiteSchema.partial(), req.body);
    if (!Object.keys(input).length) return res.status(400).json({ error: "At least one field is required" });
    const current = db.prepare("SELECT name,domains FROM websites WHERE id=?").get(req.params.id) as any;
    db.prepare("UPDATE websites SET name=?,domains=?,updated_at=? WHERE id=?")
      .run(input.name ?? current.name, safeJson(input.domains ?? JSON.parse(current.domains)), now(), req.params.id);
    res.json(toWebsite(db.prepare("SELECT * FROM websites WHERE id=?").get(req.params.id)));
  } catch (error) { next(error); }
});
app.delete("/api/websites/:id", requireAuth, (req, res) => {
  if (!requireWebsite(req, res)) return;
  db.prepare("DELETE FROM websites WHERE id=?").run(req.params.id);
  res.status(204).end();
});
app.get("/api/websites/:id/installation", requireAuth, (req, res) => {
  if (!requireWebsite(req, res)) return;
  const row = db.prepare("SELECT public_key FROM websites WHERE id=?").get(req.params.id) as { public_key: string };
  const configuredApi = process.env.PUBLIC_API_URL ?? `${req.protocol}://${req.get("host")}`;
  let api: string;
  try {
    const parsed = new URL(configuredApi);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
    api = parsed.origin;
  } catch { return res.status(500).json({ error: "PUBLIC_API_URL must be an absolute HTTP(S) URL" }); }
  res.json({ publicKey: row.public_key, snippet: `<script async src="${api}/widget.js" data-site="${row.public_key}"></script>` });
});

const createCampaignSchema = z.object({
  name: z.string().trim().min(1).max(120), content: campaignContent,
  config: campaignConfig.optional(),
}).strict();
const globalCampaignCreateSchema = campaignPayloadSchema.extend({
  websiteId: z.string().uuid(),
}).refine((value) => !!(value.name ?? value.config?.name), "Campaign name is required")
  .refine((value) => !!(value.content?.title ?? value.headline ?? value.config?.headline), "Campaign headline is required");

app.get("/api/campaigns", requireAuth, (req, res) => {
  const websiteId = typeof req.query.websiteId === "string" ? req.query.websiteId : undefined;
  if (websiteId && !ownedWebsite(websiteId, res.locals.userId)) return res.status(404).json({ error: "Website not found" });
  const rows = websiteId
    ? db.prepare("SELECT * FROM campaigns WHERE website_id=? ORDER BY updated_at DESC").all(websiteId)
    : db.prepare(`SELECT c.* FROM campaigns c JOIN websites w ON w.id=c.website_id
        WHERE w.owner_id=? ORDER BY c.updated_at DESC`).all(res.locals.userId);
  res.json({ items: (rows as any[]).map(toCampaign) });
});
app.post("/api/campaigns", requireAuth, (req, res, next) => {
  try {
    const input = validate(globalCampaignCreateSchema, req.body);
    if (!ownedWebsite(input.websiteId, res.locals.userId)) return res.status(404).json({ error: "Website not found" });
    const normalized = normalizeCampaign(input);
    const campaignId = id(), timestamp = now();
    db.prepare(`INSERT INTO campaigns(id,website_id,name,status,content,config,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?)`).run(campaignId, input.websiteId, normalized.name, normalized.status,
      safeJson(normalized.content), safeJson(normalized.config), timestamp, timestamp);
    res.status(201).json(toCampaign(db.prepare("SELECT * FROM campaigns WHERE id=?").get(campaignId)));
  } catch (error) { next(error); }
});
app.get("/api/websites/:websiteId/campaigns", requireAuth, (req, res) => {
  if (!requireWebsite(req, res)) return;
  const rows = db.prepare("SELECT * FROM campaigns WHERE website_id=? ORDER BY created_at DESC").all(req.params.websiteId);
  res.json({ items: rows.map(toCampaign) });
});
app.post("/api/websites/:websiteId/campaigns", requireAuth, (req, res, next) => {
  if (!requireWebsite(req, res)) return;
  try {
    const input = validate(createCampaignSchema, req.body);
    const campaignId = id(), timestamp = now(), config = campaignConfig.parse(input.config ?? {});
    db.prepare(`INSERT INTO campaigns(id,website_id,name,status,content,config,created_at,updated_at)
      VALUES(?,?,?,'draft',?,?,?,?)`)
      .run(campaignId, req.params.websiteId, input.name, safeJson(input.content), safeJson(config), timestamp, timestamp);
    res.status(201).json(toCampaign(db.prepare("SELECT * FROM campaigns WHERE id=?").get(campaignId)));
  } catch (error) { next(error); }
});
app.get("/api/campaigns/:id", requireAuth, (req, res) => {
  if (!ownedCampaign(req.params.id, res.locals.userId)) return res.status(404).json({ error: "Campaign not found" });
  res.json(toCampaign(db.prepare("SELECT * FROM campaigns WHERE id=?").get(req.params.id)));
});
app.patch("/api/campaigns/:id", requireAuth, (req, res, next) => {
  if (!ownedCampaign(req.params.id, res.locals.userId)) return res.status(404).json({ error: "Campaign not found" });
  try {
    const input = validate(campaignPayloadSchema.omit({ websiteId: true }), req.body);
    if (!Object.keys(input).length) return res.status(400).json({ error: "At least one field is required" });
    const old = toCampaign(db.prepare("SELECT * FROM campaigns WHERE id=?").get(req.params.id));
    const normalized = normalizeCampaign(input, old);
    db.prepare("UPDATE campaigns SET name=?,content=?,config=?,status=?,updated_at=? WHERE id=?").run(
      normalized.name, safeJson(normalized.content), safeJson(normalized.config), normalized.status, now(), req.params.id);
    res.json(toCampaign(db.prepare("SELECT * FROM campaigns WHERE id=?").get(req.params.id)));
  } catch (error) { next(error); }
});
app.post("/api/campaigns/:id/publish", requireAuth, (req, res) => {
  if (!ownedCampaign(req.params.id, res.locals.userId)) return res.status(404).json({ error: "Campaign not found" });
  db.prepare("UPDATE campaigns SET status='published',updated_at=? WHERE id=?").run(now(), req.params.id);
  res.json(toCampaign(db.prepare("SELECT * FROM campaigns WHERE id=?").get(req.params.id)));
});
app.post("/api/campaigns/:id/unpublish", requireAuth, (req, res) => {
  if (!ownedCampaign(req.params.id, res.locals.userId)) return res.status(404).json({ error: "Campaign not found" });
  db.prepare("UPDATE campaigns SET status='draft',updated_at=? WHERE id=?").run(now(), req.params.id);
  res.json(toCampaign(db.prepare("SELECT * FROM campaigns WHERE id=?").get(req.params.id)));
});
app.delete("/api/campaigns/:id", requireAuth, (req, res) => {
  if (!ownedCampaign(req.params.id, res.locals.userId)) return res.status(404).json({ error: "Campaign not found" });
  db.prepare("DELETE FROM campaigns WHERE id=?").run(req.params.id);
  res.status(204).end();
});

const variantSchema = z.object({
  name: z.string().trim().min(1).max(100), content: campaignContent,
  weight: z.number().int().min(1).max(99).default(50),
}).strict();
const experimentCreateSchema = z.object({
  campaignId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  content: campaignContent.optional(),
  headline: z.string().trim().min(1).max(160).optional(),
  body: z.string().trim().max(2000).optional(),
  buttonText: z.string().trim().max(80).optional(),
  buttonUrl: z.string().url().max(2048).optional().or(z.literal("")),
  weight: z.number().int().min(1).max(99).default(50),
}).strict().refine((value) => !!(value.content?.title ?? value.headline), "Experiment headline is required");
function enforceVariantTrafficLimit(campaignId: string, weight: number, excludingVariantId?: string): void {
  const total = excludingVariantId
    ? db.prepare("SELECT COALESCE(SUM(weight),0) AS total FROM variants WHERE campaign_id=? AND id!=?")
      .get(campaignId, excludingVariantId) as { total: number }
    : db.prepare("SELECT COALESCE(SUM(weight),0) AS total FROM variants WHERE campaign_id=?")
      .get(campaignId) as { total: number };
  if (total.total + weight > 99) {
    throw Object.assign(new Error("Combined variant traffic share cannot exceed 99%"), { status: 400 });
  }
}
app.get("/api/experiments", requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT v.id,v.campaign_id AS campaignId,c.name AS campaignName,
      v.name,v.content,v.weight,v.created_at AS createdAt,
      SUM(CASE WHEN e.type='impression' THEN 1 ELSE 0 END) AS impressions,
      SUM(CASE WHEN e.type='click' THEN 1 ELSE 0 END) AS clicks,
      SUM(CASE WHEN e.type='conversion' THEN 1 ELSE 0 END) AS conversions
    FROM variants v JOIN campaigns c ON c.id=v.campaign_id
    JOIN websites w ON w.id=c.website_id LEFT JOIN events e ON e.variant_id=v.id
    WHERE w.owner_id=? GROUP BY v.id ORDER BY v.created_at DESC`).all(res.locals.userId) as any[];
  res.json({ items: rows.map((row) => ({ ...row, content: JSON.parse(row.content) })) });
});
app.post("/api/experiments", requireAuth, (req, res, next) => {
  try {
    const input = validate(experimentCreateSchema, req.body);
    if (!ownedCampaign(input.campaignId, res.locals.userId)) return res.status(404).json({ error: "Campaign not found" });
    const content = input.content ?? campaignContent.parse({
      title: input.headline, body: input.body ?? "", buttonText: input.buttonText ?? "",
      buttonUrl: input.buttonUrl ?? "", form: false,
    });
    const variantId = id();
    db.transaction(() => {
      enforceVariantTrafficLimit(input.campaignId, input.weight);
      db.prepare("INSERT INTO variants(id,campaign_id,name,content,weight,created_at) VALUES(?,?,?,?,?,?)")
        .run(variantId, input.campaignId, input.name, safeJson(content), input.weight, now());
    }).immediate();
    res.status(201).json({ id: variantId, campaignId: input.campaignId, name: input.name, content, weight: input.weight });
  } catch (error) { next(error); }
});
app.get("/api/campaigns/:id/variants", requireAuth, (req, res) => {
  if (!ownedCampaign(req.params.id, res.locals.userId)) return res.status(404).json({ error: "Campaign not found" });
  res.json(db.prepare("SELECT id,campaign_id AS campaignId,name,content,weight,created_at AS createdAt FROM variants WHERE campaign_id=?")
    .all(req.params.id).map((v: any) => ({ ...v, content: JSON.parse(v.content) })));
});
app.post("/api/campaigns/:id/variants", requireAuth, (req, res, next) => {
  if (!ownedCampaign(req.params.id, res.locals.userId)) return res.status(404).json({ error: "Campaign not found" });
  try {
    const input = validate(variantSchema, req.body), variantId = id();
    db.transaction(() => {
      enforceVariantTrafficLimit(req.params.id, input.weight);
      db.prepare("INSERT INTO variants(id,campaign_id,name,content,weight,created_at) VALUES(?,?,?,?,?,?)")
        .run(variantId, req.params.id, input.name, safeJson(input.content), input.weight, now());
    }).immediate();
    res.status(201).json({ id: variantId, campaignId: req.params.id, ...input });
  } catch (error) { next(error); }
});
app.patch("/api/variants/:id", requireAuth, (req, res, next) => {
  const row = db.prepare("SELECT v.* FROM variants v JOIN campaigns c ON c.id=v.campaign_id JOIN websites w ON w.id=c.website_id WHERE v.id=? AND w.owner_id=?")
    .get(req.params.id, res.locals.userId) as any;
  if (!row) return res.status(404).json({ error: "Variant not found" });
  try {
    const input = validate(variantSchema.partial(), req.body);
    db.transaction(() => {
      enforceVariantTrafficLimit(row.campaign_id, input.weight ?? row.weight, req.params.id);
      db.prepare("UPDATE variants SET name=?,content=?,weight=? WHERE id=?")
        .run(input.name ?? row.name, safeJson(input.content ?? JSON.parse(row.content)), input.weight ?? row.weight, req.params.id);
    }).immediate();
    const updated = db.prepare("SELECT * FROM variants WHERE id=?").get(req.params.id) as any;
    res.json({ id: updated.id, campaignId: updated.campaign_id, name: updated.name, content: JSON.parse(updated.content), weight: updated.weight });
  } catch (error) { next(error); }
});
app.delete("/api/variants/:id", requireAuth, (req, res) => {
  const result = db.prepare(`DELETE FROM variants WHERE id=? AND campaign_id IN
    (SELECT c.id FROM campaigns c JOIN websites w ON w.id=c.website_id WHERE w.owner_id=?)`).run(req.params.id, res.locals.userId);
  if (!result.changes) return res.status(404).json({ error: "Variant not found" });
  res.status(204).end();
});

function canUsePublicSite(req: Request, publicKey: string): { id: string; domains: string[] } | null {
  const row = db.prepare("SELECT id,domains FROM websites WHERE public_key=?").get(publicKey) as any;
  if (!row) return null;
  let origin = req.get("origin");
  if (!origin) {
    // Same-origin browser fetches commonly omit Origin; use Referer when present,
    // otherwise accept the request host only when that origin is configured.
    try {
      origin = req.get("referer")
        ? new URL(req.get("referer")!).origin
        : `${req.protocol}://${req.get("host")}`;
    } catch { return null; }
  }
  const domains = JSON.parse(row.domains) as string[];
  if (!origin || !domains.includes(origin)) return null;
  return { id: row.id, domains };
}
app.get("/api/public/site/:key/campaigns", (req, res) => {
  const site = canUsePublicSite(req, req.params.key);
  if (!site) return res.status(404).json({ error: "Site not found" });
  res.setHeader("Cache-Control", "no-store");
  const rows = db.prepare("SELECT id,name,content,config FROM campaigns WHERE website_id=? AND status='published'")
    .all(site.id) as any[];
  res.json(rows.map((row) => ({
    id: row.id, name: row.name, content: JSON.parse(row.content), config: JSON.parse(row.config),
    variants: (db.prepare("SELECT id,name,content,weight FROM variants WHERE campaign_id=?").all(row.id) as any[])
      .map((variant) => ({ ...variant, content: JSON.parse(variant.content) })),
  })));
});

const leadSchema = z.object({
  campaignId: z.string().uuid().optional(), email: emailSchema.optional(),
  name: z.string().trim().min(1).max(100).optional(),
  consent: z.literal(true),
}).strict().refine((value) => !!value.email || !!value.name, "At least one contact field is required");
app.post("/api/public/site/:key/leads", (req, res, next) => {
  const site = canUsePublicSite(req, req.params.key);
  if (!site) return res.status(404).json({ error: "Site not found" });
  try {
    const input = validate(leadSchema, req.body);
    if (input.campaignId && !db.prepare("SELECT 1 FROM campaigns WHERE id=? AND website_id=? AND status='published'").get(input.campaignId, site.id)) {
      return res.status(400).json({ error: "Campaign is not available" });
    }
    const leadId = id();
    db.prepare("INSERT INTO leads(id,website_id,campaign_id,email,name,consent,metadata,created_at) VALUES(?,?,?,?,?,1,?,?)")
      .run(leadId, site.id, input.campaignId ?? null, input.email ?? null, input.name ?? null, "{}", now());
    res.status(201).json({ id: leadId, created: true });
  } catch (error) { next(error); }
});
app.get("/api/websites/:websiteId/leads", requireAuth, (req, res) => {
  if (!requireWebsite(req, res)) return;
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const rows = db.prepare(`SELECT id,campaign_id AS campaignId,email,name,consent,metadata,created_at AS createdAt
    FROM leads WHERE website_id=? ORDER BY created_at DESC LIMIT ?`).all(req.params.websiteId, limit) as any[];
  res.json(rows.map((row) => ({ ...row, metadata: JSON.parse(row.metadata), consent: Boolean(row.consent) })));
});
app.get("/api/websites/:websiteId/contacts", requireAuth, (req, res) => {
  if (!requireWebsite(req, res)) return;
  const rows = db.prepare(`SELECT id,campaign_id AS campaignId,email,name,created_at AS createdAt FROM leads
    WHERE website_id=? AND consent=1 ORDER BY created_at DESC LIMIT 100`).all(req.params.websiteId);
  res.json(rows);
});
app.get("/api/leads", requireAuth, (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const rows = db.prepare(`SELECT l.id,l.website_id AS websiteId,w.name AS websiteName,
      l.campaign_id AS campaignId,c.name AS campaignName,l.email,l.name,l.consent,
      l.created_at AS createdAt
    FROM leads l JOIN websites w ON w.id=l.website_id LEFT JOIN campaigns c ON c.id=l.campaign_id
    WHERE w.owner_id=? ORDER BY l.created_at DESC LIMIT ?`).all(res.locals.userId, limit) as any[];
  res.json({ items: rows.map((row) => ({ ...row, consent: Boolean(row.consent) })) });
});

const eventSchema = z.object({
  campaignId: z.string().uuid(), variantId: z.string().uuid().optional(),
  type: z.enum(["impression", "click", "conversion"]),
  consent: z.literal(true),
}).strict();
app.post("/api/public/site/:key/events", (req, res, next) => {
  const site = canUsePublicSite(req, req.params.key);
  if (!site) return res.status(404).json({ error: "Site not found" });
  try {
    const input = validate(eventSchema, req.body);
    if (!db.prepare("SELECT 1 FROM campaigns WHERE id=? AND website_id=? AND status='published'").get(input.campaignId, site.id)) {
      return res.status(400).json({ error: "Campaign is not available" });
    }
    if (input.variantId && !db.prepare("SELECT 1 FROM variants WHERE id=? AND campaign_id=?").get(input.variantId, input.campaignId)) {
      return res.status(400).json({ error: "Variant is not available" });
    }
    // Aggregate analytics do not require storing a browser identifier.
    db.prepare("INSERT INTO events(id,website_id,campaign_id,variant_id,type,created_at) VALUES(?,?,?,?,?,?)")
      .run(id(), site.id, input.campaignId, input.variantId ?? null, input.type, now());
    res.status(202).json({ accepted: true });
  } catch (error) { next(error); }
});

app.get("/api/websites/:websiteId/analytics", requireAuth, (req, res) => {
  if (!requireWebsite(req, res)) return;
  const metrics = db.prepare(`SELECT
    (SELECT COUNT(*) FROM events WHERE website_id=? AND type='impression') AS impressions,
    (SELECT COUNT(*) FROM events WHERE website_id=? AND type='click') AS clicks,
    (SELECT COUNT(*) FROM events WHERE website_id=? AND type='conversion') AS conversions,
    (SELECT COUNT(*) FROM leads WHERE website_id=?) AS leads`)
    .get(req.params.websiteId, req.params.websiteId, req.params.websiteId, req.params.websiteId) as any;
  const campaigns = db.prepare(`SELECT c.id,c.name,c.status,
    SUM(CASE WHEN e.type='impression' THEN 1 ELSE 0 END) AS impressions,
    SUM(CASE WHEN e.type='click' THEN 1 ELSE 0 END) AS clicks,
    SUM(CASE WHEN e.type='conversion' THEN 1 ELSE 0 END) AS conversions
    FROM campaigns c LEFT JOIN events e ON e.campaign_id=c.id WHERE c.website_id=?
    GROUP BY c.id ORDER BY c.created_at DESC`).all(req.params.websiteId);
  const variants = db.prepare(`SELECT v.id,v.name,v.weight,
    SUM(CASE WHEN e.type='impression' THEN 1 ELSE 0 END) AS impressions,
    SUM(CASE WHEN e.type='click' THEN 1 ELSE 0 END) AS clicks,
    SUM(CASE WHEN e.type='conversion' THEN 1 ELSE 0 END) AS conversions
    FROM variants v LEFT JOIN events e ON e.variant_id=v.id JOIN campaigns c ON c.id=v.campaign_id
    WHERE c.website_id=? GROUP BY v.id`).all(req.params.websiteId);
  res.json({ ...metrics, campaigns, variants });
});
app.get("/api/analytics", requireAuth, (req, res) => {
  const summary = dashboardSummary(res.locals.userId);
  const leads = db.prepare(`SELECT COUNT(*) AS count FROM leads l JOIN websites w ON w.id=l.website_id
    WHERE w.owner_id=?`).get(res.locals.userId) as { count: number };
  res.json({ ...summary, leads: leads.count });
});

const webhookSchema = z.object({
  url: z.string().url().max(2048).refine((value) => new URL(value).protocol === "https:", "HTTPS URL required"),
  events: z.array(z.enum(["lead.created", "campaign.conversion"])).min(1).max(2),
  active: z.boolean().default(true),
}).strict();
app.get("/api/integrations/webhooks", requireAuth, (_req, res) => {
  const rows = db.prepare(`SELECT d.id,d.website_id AS websiteId,w.name AS websiteName,
      d.url,d.events,d.active,d.created_at AS createdAt
    FROM webhook_destinations d JOIN websites w ON w.id=d.website_id
    WHERE w.owner_id=? ORDER BY d.created_at DESC`).all(res.locals.userId) as any[];
  res.json({ items: rows.map((row) => ({ ...row, events: JSON.parse(row.events), active: Boolean(row.active) })) });
});
app.post("/api/integrations/webhooks", requireAuth, (req, res, next) => {
  try {
    const input = validate(z.object({
      websiteId: z.string().uuid(),
      url: webhookSchema.shape.url,
      events: webhookSchema.shape.events,
      active: z.boolean().default(true),
    }).strict(), req.body);
    if (!ownedWebsite(input.websiteId, res.locals.userId)) return res.status(404).json({ error: "Website not found" });
    if (!safeWebhookUrl(input.url)) return res.status(400).json({ error: "Private network destinations are not allowed" });
    const destinationId = id(), secret = `whsec_${randomBytes(32).toString("base64url")}`;
    db.prepare(`INSERT INTO webhook_destinations(id,website_id,url,events,secret,active,created_at)
      VALUES(?,?,?,?,?,?,?)`).run(destinationId, input.websiteId, input.url,
      safeJson(input.events), secret, Number(input.active), now());
    res.status(201).json({
      id: destinationId, websiteId: input.websiteId, url: input.url,
      events: input.events, active: input.active, secret,
    });
  } catch (error) { next(error); }
});
function safeWebhookUrl(value: string): boolean {
  const host = new URL(value).hostname.toLowerCase();
  return !["localhost", "127.0.0.1", "::1"].includes(host) &&
    !host.endsWith(".local") && !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
}
app.get("/api/websites/:websiteId/webhooks", requireAuth, (req, res) => {
  if (!requireWebsite(req, res)) return;
  const rows = db.prepare("SELECT id,url,events,active,created_at AS createdAt FROM webhook_destinations WHERE website_id=?")
    .all(req.params.websiteId) as any[];
  res.json(rows.map((r) => ({ ...r, events: JSON.parse(r.events), active: !!r.active })));
});
app.post("/api/websites/:websiteId/webhooks", requireAuth, (req, res, next) => {
  if (!requireWebsite(req, res)) return;
  try {
    const input = validate(webhookSchema, req.body);
    if (!safeWebhookUrl(input.url)) return res.status(400).json({ error: "Private network destinations are not allowed" });
    const destinationId = id(), secret = `whsec_${randomBytes(32).toString("base64url")}`;
    db.prepare(`INSERT INTO webhook_destinations(id,website_id,url,events,secret,active,created_at)
      VALUES(?,?,?,?,?,?,?)`).run(destinationId, req.params.websiteId, input.url, safeJson(input.events), secret, Number(input.active), now());
    // Delivery is intentionally not claimed; secret is only shown at creation because no worker is configured.
    res.status(201).json({ id: destinationId, url: input.url, events: input.events, active: input.active, secret });
  } catch (error) { next(error); }
});
app.patch("/api/webhooks/:id", requireAuth, (req, res, next) => {
  const row = db.prepare(`SELECT d.* FROM webhook_destinations d JOIN websites w ON w.id=d.website_id
    WHERE d.id=? AND w.owner_id=?`).get(req.params.id, res.locals.userId) as any;
  if (!row) return res.status(404).json({ error: "Webhook destination not found" });
  try {
    const input = validate(webhookSchema.partial(), req.body);
    if (!Object.keys(input).length) return res.status(400).json({ error: "At least one field is required" });
    const url = input.url ?? row.url;
    if (!safeWebhookUrl(url)) return res.status(400).json({ error: "Private network destinations are not allowed" });
    db.prepare("UPDATE webhook_destinations SET url=?,events=?,active=? WHERE id=?")
      .run(url, safeJson(input.events ?? JSON.parse(row.events)), Number(input.active ?? !!row.active), req.params.id);
    res.json({ id: row.id, url, events: input.events ?? JSON.parse(row.events), active: input.active ?? !!row.active });
  } catch (error) { next(error); }
});
app.delete("/api/webhooks/:id", requireAuth, (req, res) => {
  const result = db.prepare(`DELETE FROM webhook_destinations WHERE id=? AND website_id IN
    (SELECT id FROM websites WHERE owner_id=?)`).run(req.params.id, res.locals.userId);
  if (!result.changes) return res.status(404).json({ error: "Webhook destination not found" });
  res.status(204).end();
});

type AiProvider = "gemini" | "openai";
function aiConfiguration() {
  const providerValue = process.env.AI_PROVIDER?.trim().toLowerCase();
  const provider: AiProvider = providerValue === "openai" ||
    (!providerValue && !process.env.GEMINI_API_KEY && Boolean(process.env.OPENAI_API_KEY))
    ? "openai" : "gemini";
  const model = provider === "gemini"
    ? process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite"
    : process.env.OPENAI_MODEL?.trim() || "gpt-4.1-nano";
  const modelIsValid = /^[A-Za-z0-9._-]{1,80}$/.test(model);
  const apiKey = provider === "gemini" ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY;
  const providerIsValid = !providerValue || ["gemini", "openai"].includes(providerValue);
  return {
    provider, model, apiKey, modelIsValid,
    enabled: Boolean(apiKey && modelIsValid && providerIsValid),
    requiredConfiguration: provider === "gemini" ? "GEMINI_API_KEY" : "OPENAI_API_KEY",
  };
}
app.get("/api/ai/status", requireAuth, (_req, res) => {
  const config = aiConfiguration();
  res.json({
    enabled: config.enabled,
    provider: config.provider,
    model: config.model,
    modelLabel: config.provider === "gemini" ? "Gemini Flash-Lite (low-cost)" : `OpenAI ${config.model}`,
  });
});
const aiCampaignSchema = z.object({
  name: z.string().max(120).optional(),
  status: z.enum(["draft", "published", "paused"]).optional(),
  format: z.enum(["modal", "slide-in", "toast", "announcement", "fullscreen"]).optional(),
  headline: z.string().max(160).optional(),
  title: z.string().max(160).optional(),
  body: z.string().max(2000).optional(),
  buttonText: z.string().max(80).optional(),
  buttonUrl: z.string().max(2048).optional(),
  trigger: z.string().max(40).optional(),
  content: campaignContent.partial().optional(),
  config: campaignAliasConfig.optional(),
});
const aiOutputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  headline: z.string().trim().min(1).max(160),
  body: z.string().trim().max(2000).default(""),
  buttonText: z.string().trim().max(80).default(""),
  buttonUrl: z.string().url().max(2048).optional().or(z.literal("")).default(""),
  format: z.enum(["modal", "slide-in", "toast", "announcement", "fullscreen"]),
  trigger: z.enum(["delay", "scroll", "click", "exit-intent", "inactivity", "returning"]),
  formEnabled: z.boolean(),
}).strict();
app.post("/api/ai/generate", requireAuth, async (req, res, next) => {
  const config = aiConfiguration();
  if (!config.enabled || !config.apiKey) return res.status(503).json({
    error: `AI popup generation is disabled: ${config.requiredConfiguration} is not configured or the selected model is invalid`,
    code: "AI_PROVIDER_NOT_CONFIGURED",
    requiredConfiguration: config.requiredConfiguration,
  });
  try {
    const input = validate(z.object({
      prompt: z.string().trim().min(1).max(2000),
      campaign: aiCampaignSchema.optional(),
    }).strict(), req.body);
    const campaign = input.campaign;
    const campaignContext = campaign ? {
      name: campaign.name ?? campaign.config?.name,
      format: campaign.format ?? campaign.config?.format ?? campaign.config?.type,
      headline: campaign.headline ?? campaign.title ?? campaign.content?.title ?? campaign.config?.headline,
      body: campaign.body ?? campaign.content?.body ?? campaign.config?.body,
      buttonText: campaign.buttonText ?? campaign.content?.buttonText ?? campaign.config?.buttonText,
      buttonUrl: campaign.buttonUrl ?? campaign.content?.buttonUrl ?? campaign.config?.buttonUrl,
      trigger: campaign.trigger ?? campaign.config?.trigger,
    } : undefined;
    const response = await fetch(config.provider === "gemini"
      ? `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`
      : "https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.4,
        max_tokens: 600,
        ...(config.provider === "openai" ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: "Create a complete, concise website popup from the user's instructions. Return only one JSON object with name, headline, body, buttonText, buttonUrl, format, trigger, and formEnabled. Allowed format values: modal, slide-in, toast, announcement, fullscreen. Allowed trigger values: delay, scroll, click, exit-intent, inactivity, returning. If unspecified, choose modal and delay. Enable formEnabled only when the user requests collecting contact details. Never invent discounts, guarantees, factual claims, or URLs. buttonUrl must be empty unless the user supplied one. Keep the copy short." },
          { role: "user", content: JSON.stringify({ instructions: input.prompt, existingPopup: campaignContext }) },
        ],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return res.status(502).json({ error: "Configured AI provider request failed" });
    const responseData: unknown = await response.json();
    const data = asRecord(responseData);
    const choices = Array.isArray(data?.choices) ? data.choices : [];
    const choice = asRecord(choices[0]);
    const message = asRecord(choice?.message);
    const raw = stringValue(message?.content);
    if (typeof raw !== "string") return res.status(502).json({ error: "AI provider returned no generated content" });
    let decoded: unknown;
    try { decoded = JSON.parse(raw); } catch {
      return res.status(502).json({ error: "AI provider returned invalid generated content" });
    }
    const generatedData = asRecord(decoded);
    if (!generatedData) return res.status(502).json({ error: "AI provider returned invalid generated content" });
    const parsedGenerated = aiOutputSchema.safeParse({
      name: generatedData.name,
      headline: generatedData.headline ?? generatedData.title,
      body: generatedData.body ?? "",
      buttonText: generatedData.buttonText ?? "",
      buttonUrl: generatedData.buttonUrl ?? "",
      format: generatedData.format,
      trigger: generatedData.trigger,
      formEnabled: generatedData.formEnabled,
    });
    if (!parsedGenerated.success) {
      return res.status(502).json({ error: "AI provider returned popup details in an unsupported format" });
    }
    const generated = parsedGenerated.data;
    res.json({ content: generated, generatedContent: generated, result: generated });
  } catch (error) { next(error); }
});

const billingPlans = [
  { id: "free", paid: false, mode: "subscription", productEnv: "" },
  { id: "starter", paid: true, mode: "subscription", productEnv: "BACHS_PRODUCT_STARTER" },
  { id: "pro", paid: true, mode: "subscription", productEnv: "BACHS_PRODUCT_PRO" },
  { id: "lifetime", paid: true, mode: "payment", productEnv: "BACHS_PRODUCT_LIFETIME" },
] as const;
function bachsApiBase(): string | null {
  const configured = process.env.BACHS_API_URL?.trim() || "https://sandbox-api.bachs.io";
  try {
    const url = new URL(configured);
    if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash || url.username || url.password) return null;
    if (url.hostname !== "sandbox-api.bachs.io" && url.hostname !== "api.bachs.io") return null;
    return url.origin;
  } catch {
    return null;
  }
}
function bachsKeyMatchesEnvironment(): boolean {
  const key = process.env.BACHS_API_KEY ?? "";
  const base = bachsApiBase();
  return base === "https://sandbox-api.bachs.io"
    ? /^sk_sandbox_.{8,}$/.test(key)
    : base === "https://api.bachs.io" && /^sk_live_.{8,}$/.test(key);
}
function appBaseUrl(): string | null {
  try {
    const url = new URL(process.env.APP_URL ?? "");
    const isLocal = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
    if (url.username || url.password || url.search || url.hash ||
        (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && isLocal && url.protocol === "http:"))) return null;
    return url.origin;
  } catch {
    return null;
  }
}
function missingBachsConfiguration(plan?: (typeof billingPlans)[number]): string[] {
  const required = ["BACHS_API_KEY", "BACHS_WEBHOOK_SECRET"];
  if (!bachsApiBase() || !bachsKeyMatchesEnvironment()) required.push("BACHS_API_URL (must match the API key environment)");
  if (!appBaseUrl()) required.push("APP_URL (must be a valid HTTPS application URL)");
  if (plan?.paid) {
    required.push(plan.productEnv);
    const productId = process.env[plan.productEnv] ?? "";
    if (productId && !/^prod_[A-Za-z0-9_-]+$/.test(productId)) required.push(`${plan.productEnv} (must be a Bachs product ID)`);
  }
  return required.filter((name) => !process.env[name]);
}
app.get("/api/billing/plans", (_req, res) => {
  const plans = billingPlans.map((plan) => ({
    id: plan.id, paid: plan.paid, mode: plan.mode,
    checkoutAvailable: !plan.paid || missingBachsConfiguration(plan).length === 0,
    requiresBachs: plan.paid,
  }));
  const paidPlans = plans.filter((plan) => plan.paid);
  const missingConfiguration = [...new Set(billingPlans.filter((plan) => plan.paid)
    .flatMap((plan) => missingBachsConfiguration(plan)))];
  const checkoutAvailable = paidPlans.some((plan) => plan.checkoutAvailable);
  res.json({
    plans,
    checkoutAvailable,
    missingConfiguration,
    message: !checkoutAvailable
      ? "Bachs checkout and webhook-verified entitlements require the listed environment variables."
      : missingConfiguration.length ? "Some plans are not configured for checkout." : undefined,
  });
});
app.get("/api/billing/entitlement", requireAuth, (req, res) => {
  const entitlement = db.prepare(`SELECT plan,status,created_at AS createdAt,updated_at AS updatedAt
    FROM entitlements WHERE user_id=? AND status IN ('active','pending')
    ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END,updated_at DESC LIMIT 1`).get(res.locals.userId) ?? null;
  res.json({ entitlement });
});
app.post("/api/billing/checkout", requireAuth, async (req, res, next) => {
  const parsed = z.object({ plan: z.enum(["starter", "pro", "lifetime"]) }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid checkout plan" });
  const plan = parsed.data.plan;
  const planConfig = billingPlans.find((candidate) => candidate.id === plan)!;
  const productId = process.env[planConfig.productEnv];
  const missingConfiguration = missingBachsConfiguration(planConfig);
  if (missingConfiguration.length || !productId) {
    return res.status(503).json({
      error: "Bachs checkout and webhook-verified entitlements are not configured",
      code: "BACHS_NOT_CONFIGURED",
      missingConfiguration,
    });
  }
  const apiBase = bachsApiBase();
  const siteUrl = appBaseUrl();
  const apiKey = process.env.BACHS_API_KEY;
  if (!apiBase || !siteUrl || !apiKey) return res.status(503).json({
    error: "Bachs checkout is not available in the configured environment",
    code: "BACHS_NOT_CONFIGURED",
  });
  const user = db.prepare("SELECT email,name FROM users WHERE id=?").get(res.locals.userId) as
    { email: string; name: string } | undefined;
  if (!user) return res.status(401).json({ error: "Authentication required" });
  const billingId = id();
  const pendingCheckoutId = `pending_${billingId}`;
  db.transaction(() => {
    db.prepare(`INSERT INTO billing_sessions(id,user_id,processor_checkout_id,plan,mode,status,created_at)
      VALUES(?,?,?,?,?,?,?)`).run(billingId, res.locals.userId, pendingCheckoutId, plan, planConfig.mode, "checkout_created", now());
    db.prepare(`INSERT INTO entitlements(id,user_id,billing_session_id,plan,status,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?)`).run(id(), res.locals.userId, billingId, plan, "pending", now(), now());
  })();
  const failCheckout = () => {
    db.prepare("UPDATE billing_sessions SET status='failed' WHERE id=? AND status='checkout_created'").run(billingId);
    db.prepare("UPDATE entitlements SET status='expired',updated_at=? WHERE billing_session_id=? AND status='pending'")
      .run(now(), billingId);
  };
  let result: Response;
  try {
    result = await fetch(`${apiBase}/v1/checkout-sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `nudge-checkout-${billingId}`,
      },
      body: JSON.stringify({
        product_cart: [{ product_id: productId, quantity: 1 }],
        customer: { email: user.email, ...(user.name ? { name: user.name } : {}) },
        success_url: `${siteUrl}/app/billing?checkout=complete`,
        cancel_url: `${siteUrl}/app/billing?checkout=cancelled`,
        metadata: { nudge_billing_id: billingId, nudge_user_id: res.locals.userId, nudge_plan: plan },
      }),
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    failCheckout();
    return next(error);
  }
  if (!result.ok) {
    failCheckout();
    return res.status(502).json({ error: "Bachs could not create a checkout session" });
  }
  let checkout: unknown;
  try {
    checkout = await result.json();
  } catch {
    failCheckout();
    return res.status(502).json({ error: "Bachs returned an invalid checkout response" });
  }
  const checkoutData = asRecord(checkout);
  const checkoutId = stringValue(checkoutData?.checkout_id);
  const checkoutUrl = stringValue(checkoutData?.checkout_url);
  let trustedCheckoutUrl: URL | null = null;
  try {
    const candidate = new URL(checkoutUrl ?? "");
    if (candidate.protocol === "https:" &&
        ["checkout.bachs.io", "sandbox-checkout.bachs.io"].includes(candidate.hostname) &&
        candidate.pathname.startsWith("/c/")) {
      trustedCheckoutUrl = candidate;
    }
  } catch {
    trustedCheckoutUrl = null;
  }
  if (!checkoutId || !/^chk_[A-Za-z0-9_-]+$/.test(checkoutId) || !trustedCheckoutUrl) {
    failCheckout();
    return res.status(502).json({ error: "Bachs returned an invalid checkout session" });
  }
  db.prepare(`UPDATE billing_sessions SET processor_checkout_id=?
    WHERE id=? AND processor_checkout_id=?`).run(checkoutId, billingId, pendingCheckoutId);
  res.status(201).json({ checkoutUrl: trustedCheckoutUrl.toString(), status: "checkout_created", entitlementStatus: "pending" });
});
app.post("/api/billing/portal", requireAuth, async (req, res, next) => {
  const apiBase = bachsApiBase();
  const apiKey = process.env.BACHS_API_KEY;
  if (!apiBase || !apiKey || !bachsKeyMatchesEnvironment()) {
    return res.status(503).json({ error: "Bachs billing portal is not configured", code: "BACHS_NOT_CONFIGURED" });
  }
  const customer = db.prepare(`SELECT bachs_customer_id AS customerId FROM billing_sessions
    WHERE user_id=? AND bachs_customer_id IS NOT NULL AND status NOT IN ('expired','failed','refunded')
    ORDER BY created_at DESC LIMIT 1`).get(res.locals.userId) as { customerId: string } | undefined;
  if (!customer) return res.status(409).json({
    error: "A Bachs billing profile is available after your first completed checkout",
    code: "BACHS_CUSTOMER_NOT_FOUND",
  });
  try {
    const result = await fetch(`${apiBase}/v1/customers/${encodeURIComponent(customer.customerId)}/portal-sessions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(20000),
    });
    if (!result.ok) return res.status(502).json({ error: "Bachs could not open the billing portal" });
    let response: unknown;
    try {
      response = await result.json();
    } catch {
      return res.status(502).json({ error: "Bachs returned an invalid billing portal response" });
    }
    const portalUrl = stringValue(asRecord(response)?.url);
    try {
      const candidate = new URL(portalUrl ?? "");
      if (candidate.protocol !== "https:" || candidate.hostname !== "portal.bachs.io") {
        return res.status(502).json({ error: "Bachs returned an invalid billing portal URL" });
      }
      return res.json({ url: candidate.toString() });
    } catch {
      return res.status(502).json({ error: "Bachs returned an invalid billing portal URL" });
    }
  } catch (error) { next(error); }
});

app.get("/widget.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "public, max-age=300")
    .sendFile(fileURLToPath(new URL("../sdk/widget.js", import.meta.url)), (error) => {
      if (error && !res.headersSent) res.status(404).end();
    });
});
app.get("/widget.css", (_req, res) => {
  res.type("text/css").setHeader("Cache-Control", "public, max-age=300")
    .sendFile(fileURLToPath(new URL("../sdk/widget.css", import.meta.url)), (error) => {
      if (error && !res.headersSent) res.status(404).end();
    });
});

if (process.env.NODE_ENV === "production") {
  const webRoot = fileURLToPath(new URL("../dist/", import.meta.url));
  app.use((req, res, next) => {
    if (req.path === "/reset-password") {
      res.setHeader("Referrer-Policy", "no-referrer");
      res.setHeader("Cache-Control", "no-store");
    }
    next();
  });
  app.use(express.static(webRoot, { index: false, dotfiles: "deny" }));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/") ||
        ["/health", "/widget.js", "/widget.css"].includes(req.path)) return next();
    res.sendFile(fileURLToPath(new URL("../dist/index.html", import.meta.url)), (error) => {
      if (error && !res.headersSent) next(error);
    });
  });
}

app.use((_req, res) => res.status(404).json({ error: "Not found" }));
app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
  if (res.headersSent) return;
  if (error?.status === 400) return res.status(400).json({ error: error.message, details: error.details });
  if (error?.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  // Do not leak SQL errors, upstream details, stack traces, or submitted values.
  console.error("Request failed", error?.message ?? "unknown error");
  res.status(500).json({ error: "Internal server error" });
});

export default app;
