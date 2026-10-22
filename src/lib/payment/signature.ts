import crypto from "crypto";

function getWebhookSecret(customSecret?: string): string {
  if (customSecret) return customSecret;
  const secret = process.env.WEBHOOK_SECRET || process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Missing WEBHOOK_SECRET environment variable in production!");
    }
    throw new Error("Missing required WEBHOOK_SECRET environment variable!");
  }
  return secret;
}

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
  secret?: string
): string {
  const content = canonicalizePayload(payload);
  const activeSecret = getWebhookSecret(secret);
  return crypto.createHmac("sha256", activeSecret).update(content).digest("hex");
}

/**
 * Verify incoming webhook HMAC-SHA256 signature with constant-time comparison
 */
export function verifyHmacSignature(
  payload: string | Record<string, any>,
  signature: string,
  secret?: string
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
