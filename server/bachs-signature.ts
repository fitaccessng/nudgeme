import { createHmac, timingSafeEqual } from "node:crypto";

const toleranceSeconds = 300;

export function verifyBachsSignature(
  rawBody: Buffer,
  headers: { signatureV2?: string | null; signature?: string | null; timestamp?: string | null },
  secret: string,
  currentTimeSeconds = Math.floor(Date.now() / 1000),
): boolean {
  const parsed = headers.signatureV2
    ? parseV2(headers.signatureV2)
    : parseLegacy(headers.signature, headers.timestamp);
  if (!parsed || Math.abs(currentTimeSeconds - parsed.timestamp) > toleranceSeconds) return false;

  const expected = createHmac("sha256", secret)
    .update(`${parsed.timestamp}.`, "utf8")
    .update(rawBody)
    .digest();

  return parsed.signatures.some((signature) => {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
    const actual = Buffer.from(signature, "hex");
    return actual.length === expected.length && timingSafeEqual(expected, actual);
  });
}

function parseV2(value: string): { timestamp: number; signatures: string[] } | null {
  const parts = value.split(",").map((part) => part.trim().split("=", 2));
  const timestamps = parts.filter(([key]) => key === "t").map(([, item]) => item);
  const signatures = parts.filter(([key]) => key === "v1").map(([, item]) => item);
  if (timestamps.length !== 1 || !timestamps[0] || !/^\d+$/.test(timestamps[0]) || !signatures.length) return null;
  const timestamp = Number(timestamps[0]);
  return Number.isSafeInteger(timestamp) ? { timestamp, signatures } : null;
}

function parseLegacy(signature?: string | null, timestampHeader?: string | null) {
  if (!signature || !timestampHeader || !/^\d+$/.test(timestampHeader)) return null;
  const timestamp = Number(timestampHeader);
  if (!Number.isSafeInteger(timestamp) || !/^[a-f0-9]{64}$/i.test(signature)) return null;
  return { timestamp, signatures: [signature] };
}
