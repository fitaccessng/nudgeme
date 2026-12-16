import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const filename = resolve(process.env.DATABASE_PATH ?? "./data/nudge.sqlite");
mkdirSync(dirname(filename), { recursive: true });

export const db = new Database(filename);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");

const migrations = [
  `
  CREATE TABLE users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE websites (
    id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL, domains TEXT NOT NULL DEFAULT '[]',
    public_key TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE campaigns (
    id TEXT PRIMARY KEY, website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    name TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','published','paused')),
    content TEXT NOT NULL, config TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE variants (
    id TEXT PRIMARY KEY, campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    name TEXT NOT NULL, content TEXT NOT NULL, weight INTEGER NOT NULL DEFAULT 50 CHECK(weight BETWEEN 1 AND 99),
    created_at TEXT NOT NULL
  );
  CREATE TABLE leads (
    id TEXT PRIMARY KEY, website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
    email TEXT, name TEXT, consent INTEGER NOT NULL DEFAULT 0,
    metadata TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL
  );
  CREATE TABLE events (
    id TEXT PRIMARY KEY, website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
    variant_id TEXT REFERENCES variants(id) ON DELETE SET NULL,
    lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK(type IN ('impression','click','conversion')),
    visitor_id TEXT, created_at TEXT NOT NULL
  );
  CREATE TABLE webhook_destinations (
    id TEXT PRIMARY KEY, website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
    url TEXT NOT NULL, events TEXT NOT NULL, secret TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
  );
  CREATE INDEX events_site_time ON events(website_id, created_at);
  CREATE INDEX events_campaign_type ON events(campaign_id, type);
  CREATE INDEX leads_site_time ON leads(website_id, created_at);
  CREATE INDEX campaigns_website_status ON campaigns(website_id, status);
  `,
  `
  ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin'));
  CREATE TABLE audit_logs (
    id TEXT PRIMARY KEY, actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL,
    metadata TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL
  );
  CREATE INDEX audit_logs_created_at ON audit_logs(created_at);
  CREATE TABLE billing_sessions (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stripe_session_id TEXT NOT NULL UNIQUE, plan TEXT NOT NULL CHECK(plan IN ('starter','pro')),
    status TEXT NOT NULL CHECK(status IN ('checkout_created','paid','expired')),
    created_at TEXT NOT NULL
  );
  CREATE INDEX billing_sessions_user_time ON billing_sessions(user_id, created_at);
  CREATE INDEX users_created_at ON users(created_at);
  CREATE INDEX campaigns_updated_at ON campaigns(updated_at);
  CREATE INDEX events_created_at ON events(created_at);
  CREATE INDEX leads_created_at ON leads(created_at);
  `,
  `
  DROP INDEX IF EXISTS billing_sessions_user_time;
  ALTER TABLE billing_sessions RENAME TO billing_sessions_previous;
  CREATE TABLE billing_sessions (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stripe_session_id TEXT NOT NULL UNIQUE,
    plan TEXT NOT NULL CHECK(plan IN ('free','starter','pro','lifetime')),
    mode TEXT NOT NULL CHECK(mode IN ('subscription','payment')),
    status TEXT NOT NULL CHECK(status IN ('checkout_created','completed','paid','expired','failed','refunded')),
    stripe_subscription_id TEXT, stripe_customer_id TEXT, stripe_payment_intent_id TEXT,
    created_at TEXT NOT NULL
  );
  INSERT INTO billing_sessions(id,user_id,stripe_session_id,plan,mode,status,created_at)
    SELECT id,user_id,stripe_session_id,plan,'subscription',status,created_at FROM billing_sessions_previous;
  DROP TABLE billing_sessions_previous;
  CREATE INDEX billing_sessions_user_time ON billing_sessions(user_id, created_at);
  CREATE INDEX billing_sessions_subscription ON billing_sessions(stripe_subscription_id);
  CREATE INDEX billing_sessions_payment_intent ON billing_sessions(stripe_payment_intent_id);
  CREATE TABLE entitlements (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    billing_session_id TEXT NOT NULL UNIQUE REFERENCES billing_sessions(id) ON DELETE CASCADE,
    plan TEXT NOT NULL CHECK(plan IN ('free','starter','pro','lifetime')),
    status TEXT NOT NULL CHECK(status IN ('pending','active','expired','revoked')),
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE INDEX entitlements_user_status ON entitlements(user_id,status,updated_at);
  CREATE TABLE stripe_webhook_events (
    event_id TEXT PRIMARY KEY, event_type TEXT NOT NULL, received_at TEXT NOT NULL
  );
  `,
  `
  ALTER TABLE users ADD COLUMN name TEXT NOT NULL DEFAULT '';
  ALTER TABLE users ADD COLUMN profile_json TEXT NOT NULL DEFAULT '{}';
  ALTER TABLE users ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0 CHECK(auth_version >= 0);
  `,
  `
  CREATE TABLE password_reset_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX password_reset_tokens_user ON password_reset_tokens(user_id);
  CREATE INDEX password_reset_tokens_expiry ON password_reset_tokens(expires_at);
  `,
  `
  ALTER TABLE billing_sessions RENAME COLUMN stripe_session_id TO processor_checkout_id;
  ALTER TABLE billing_sessions RENAME COLUMN stripe_subscription_id TO legacy_processor_subscription_id;
  ALTER TABLE billing_sessions RENAME COLUMN stripe_customer_id TO legacy_processor_customer_id;
  ALTER TABLE billing_sessions RENAME COLUMN stripe_payment_intent_id TO legacy_processor_payment_id;
  ALTER TABLE stripe_webhook_events RENAME TO legacy_processor_webhook_events;
  ALTER TABLE billing_sessions ADD COLUMN bachs_subscription_id TEXT;
  ALTER TABLE billing_sessions ADD COLUMN bachs_customer_id TEXT;
  ALTER TABLE billing_sessions ADD COLUMN bachs_charge_id TEXT;
  CREATE INDEX billing_sessions_bachs_subscription ON billing_sessions(bachs_subscription_id);
  CREATE INDEX billing_sessions_bachs_customer ON billing_sessions(bachs_customer_id);
  CREATE TABLE bachs_webhook_events (
    event_id TEXT PRIMARY KEY, event_type TEXT NOT NULL, received_at TEXT NOT NULL
  );
  `,
  `
  ALTER TABLE users ADD COLUMN google_sub TEXT;
  CREATE UNIQUE INDEX users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL;
  `,
];

db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL
)`);
const applied = db.prepare("SELECT version FROM schema_migrations").all() as { version: number }[];
for (let i = 0; i < migrations.length; i++) {
  if (applied.some((row) => row.version === i + 1)) continue;
  db.transaction(() => {
    db.exec(migrations[i]);
    db.prepare("INSERT INTO schema_migrations(version, applied_at) VALUES (?, ?)")
      .run(i + 1, new Date().toISOString());
  })();
}

// Only explicitly configured account IDs are bootstrapped as platform admins.
// Email addresses are deliberately not used here because registration is public.
const configuredAdminIds = [...new Set((process.env.ADMIN_USER_IDS ?? "")
  .split(",").map((value) => value.trim()).filter(Boolean))];
const grantConfiguredAdmin = db.prepare("UPDATE users SET role='admin' WHERE id=?");
for (const userId of configuredAdminIds) grantConfiguredAdmin.run(userId);

export function closeDatabase(): void {
  db.close();
}
