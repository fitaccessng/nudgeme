import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { after, before, test } from "node:test";

process.env.AUTH_SECRET = "test-secret-with-at-least-thirty-two-characters";
process.env.NODE_ENV = "test";
process.env.APP_URL = "http://localhost:5173";
process.env.BACHS_API_URL = "https://sandbox-api.bachs.io";
process.env.BACHS_API_KEY = "sk_sandbox_test-key-123456";
process.env.BACHS_WEBHOOK_SECRET = "bachs-webhook-test-secret";
process.env.BACHS_PRODUCT_STARTER = "prod_starter123";
process.env.BACHS_PRODUCT_PRO = "prod_pro123";
process.env.BACHS_PRODUCT_LIFETIME = "prod_lifetime123";
const dataDirectory = mkdtempSync(join(tmpdir(), "nudge-bachs-billing-"));
process.env.DATABASE_PATH = join(dataDirectory, "test.sqlite");
const [{ default: app }, { db }] = await Promise.all([
  import("../../server/app.ts"),
  import("../../server/db.ts"),
]);

let server: ReturnType<typeof app.listen>;
let baseUrl: string;
let sessionCookie = "";
let csrfToken = "";
let checkoutId = "";
let billingId = "";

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
      email: "billing@example.com",
      password: "billing-test-password-123",
      name: "Billing Test",
    }),
  });
  assert.equal(registration.status, 201);
  const cookies = registration.headers.getSetCookie().map((cookie) => cookie.split(";")[0]);
  sessionCookie = cookies.find((cookie) => cookie.startsWith("nudge_session=")) ?? "";
  const csrfCookie = cookies.find((cookie) => cookie.startsWith("nudge_csrf=")) ?? "";
  csrfToken = csrfCookie.slice("nudge_csrf=".length);
  assert.ok(sessionCookie);
  assert.ok(csrfToken);
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  db.close();
  rmSync(dataDirectory, { recursive: true, force: true });
});

function authHeaders() {
  return {
    Cookie: `${sessionCookie}; nudge_csrf=${csrfToken}`,
    "X-CSRF-Token": csrfToken,
  };
}

test("paid plans use Bachs configuration and checkout creates a hosted session", async () => {
  const plansResponse = await fetch(`${baseUrl}/api/billing/plans`);
  assert.equal(plansResponse.status, 200);
  const plans = await plansResponse.json() as { plans: Array<{ id: string; checkoutAvailable: boolean }> };
  assert.deepEqual(plans.plans.filter((plan) => plan.checkoutAvailable).map((plan) => plan.id),
    ["free", "starter", "pro", "lifetime"]);

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "https://sandbox-api.bachs.io/v1/checkout-sessions");
    assert.equal(new Headers(init?.headers).get("authorization"), `Bearer ${process.env.BACHS_API_KEY}`);
    assert.ok(new Headers(init?.headers).get("idempotency-key"));
    const body = JSON.parse(String(init?.body)) as {
      product_cart: Array<{ product_id: string; quantity: number }>;
      metadata: Record<string, string>;
      customer: { email: string };
    };
    assert.deepEqual(body.product_cart, [{ product_id: "prod_starter123", quantity: 1 }]);
    assert.equal(body.customer.email, "billing@example.com");
    billingId = body.metadata.nudge_billing_id;
    return new Response(JSON.stringify({
      checkout_id: "chk_123abc",
      checkout_url: "https://sandbox-checkout.bachs.io/c/secure-session",
    }), { status: 201, headers: { "Content-Type": "application/json" } });
  };

  try {
    const response = await originalFetch(`${baseUrl}/api/billing/checkout`, {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ plan: "starter" }),
    });
    assert.equal(response.status, 201);
    assert.equal((await response.json() as { checkoutUrl: string }).checkoutUrl,
      "https://sandbox-checkout.bachs.io/c/secure-session");
    checkoutId = "chk_123abc";
    assert.equal((db.prepare("SELECT processor_checkout_id FROM billing_sessions WHERE id=?")
      .get(billingId) as { processor_checkout_id: string }).processor_checkout_id, checkoutId);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("signed checkout events activate access and the billing portal returns a trusted URL", async () => {
  const event = {
    id: "evt_checkout_complete",
    type: "checkout.completed",
    data: {
      checkout_id: checkoutId,
      payment_status: "paid",
      customer: { customer_id: "cust_customer123" },
      subscription: { subscription_id: "sub_subscription123" },
      metadata: { nudge_billing_id: billingId },
    },
  };
  const body = Buffer.from(JSON.stringify(event));
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", process.env.BACHS_WEBHOOK_SECRET!)
    .update(`${timestamp}.`).update(body).digest("hex");
  const webhook = await fetch(`${baseUrl}/api/billing/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Bachs-Signature-V2": `t=${timestamp},v1=${signature}` },
    body,
  });
  assert.equal(webhook.status, 200);
  assert.deepEqual(
    db.prepare("SELECT status FROM entitlements WHERE billing_session_id=?").get(billingId),
    { status: "active" },
  );
  assert.deepEqual(
    db.prepare("SELECT status,bachs_customer_id FROM billing_sessions WHERE id=?").get(billingId),
    { status: "paid", bachs_customer_id: "cust_customer123" },
  );

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "https://sandbox-api.bachs.io/v1/customers/cust_customer123/portal-sessions");
    assert.equal(new Headers(init?.headers).get("authorization"), `Bearer ${process.env.BACHS_API_KEY}`);
    return new Response(JSON.stringify({
      id: "psn_session123",
      url: "https://portal.bachs.io/s/customer-session",
    }), { status: 201, headers: { "Content-Type": "application/json" } });
  };
  try {
    const portal = await originalFetch(`${baseUrl}/api/billing/portal`, {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(portal.status, 200);
    assert.deepEqual(await portal.json(), { url: "https://portal.bachs.io/s/customer-session" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
