import crypto from "crypto";

const DEFAULT_SECRET = process.env.WEBHOOK_SECRET || "sweetie_webhook_secret_2026";

/**
 * Canonicalize payload into a deterministic string for signature hashing.
 * If payload is already a string, returns as-is.
 * If object, sorts keys alphabetically to ensure reproducible signatures.
 */
export function canonicalizePayload(payload: string | Record<string, any>): string {
  if (typeof payload === "string") {
    return payload.trim();
  }

  const sortedKeys = Object.keys(payload).sort();
  const sortedObj: Record<string, any> = {};
  for (const key of sortedKeys) {
    if (key !== "signature" && key !== "x-signature") {
      sortedObj[key] = payload[key];
    }
  }
  return JSON.stringify(sortedObj);
}

/**
 * Generate HMAC-SHA256 signature for a payment webhook payload
 */
export function createHmacSignature(
  payload: string | Record<string, any>,
  secret: string = DEFAULT_SECRET
): string {
  const content = canonicalizePayload(payload);
  return crypto.createHmac("sha256", secret).update(content).digest("hex");
}

/**
 * Verify incoming webhook HMAC-SHA256 signature with constant-time comparison
 */
export function verifyHmacSignature(
  payload: string | Record<string, any>,
  signature: string,
  secret: string = DEFAULT_SECRET
): boolean {
  if (!signature || typeof signature !== "string") {
    return false;
  }

  try {
    const expected = createHmacSignature(payload, secret);
    const signatureBuffer = Buffer.from(signature.trim().toLowerCase(), "hex");
    const expectedBuffer = Buffer.from(expected.toLowerCase(), "hex");

    if (signatureBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
  } catch {
    return false;
  }
}
