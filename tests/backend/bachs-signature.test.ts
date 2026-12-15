import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { verifyBachsSignature } from "../../server/bachs-signature.ts";

const secret = "bachs-webhook-test-secret";
const timestamp = 1_800_000_000;
const body = Buffer.from('{"id":"evt_test","type":"checkout.completed"}');
const digest = createHmac("sha256", secret).update(`${timestamp}.`).update(body).digest("hex");

test("accepts a current Bachs V2 signature", () => {
  assert.equal(verifyBachsSignature(
    body,
    { signatureV2: `t=${timestamp},v1=${digest}` },
    secret,
    timestamp,
  ), true);
});

test("accepts any matching V2 signature during secret rotation", () => {
  assert.equal(verifyBachsSignature(
    body,
    { signatureV2: `t=${timestamp},v1=${"0".repeat(64)},v1=${digest}` },
    secret,
    timestamp,
  ), true);
});

test("rejects modified, malformed, and stale webhook signatures", () => {
  assert.equal(verifyBachsSignature(
    Buffer.from(`${body.toString()} `),
    { signatureV2: `t=${timestamp},v1=${digest}` },
    secret,
    timestamp,
  ), false);
  assert.equal(verifyBachsSignature(body, { signatureV2: "t=bad,v1=invalid" }, secret, timestamp), false);
  assert.equal(verifyBachsSignature(
    body,
    { signatureV2: `t=${timestamp - 301},v1=${digest}` },
    secret,
    timestamp,
  ), false);
});

test("accepts the documented legacy signature headers", () => {
  assert.equal(verifyBachsSignature(
    body,
    { signature: digest, timestamp: String(timestamp) },
    secret,
    timestamp,
  ), true);
});
