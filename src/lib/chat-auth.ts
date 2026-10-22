import crypto from "crypto";

const CHAT_SECRET =
  process.env.NEXTAUTH_SECRET ||
  process.env.WEBHOOK_SECRET ||
  "sweetie_cake_chat_guest_token_secret_key_2026";

/**
 * Generate a cryptographically secure token proving possession of a chat session.
 */
export function generateChatToken(sessionId: string): string {
  if (!sessionId) return "";
  return crypto
    .createHmac("sha256", CHAT_SECRET)
    .update(`chat_session:${sessionId}`)
    .digest("hex");
}

/**
 * Verify if the provided token matches the session ID using constant-time comparison.
 */
export function verifyChatToken(sessionId: string, token: string | null | undefined): boolean {
  if (!sessionId || !token || typeof token !== "string") {
    return false;
  }

  try {
    const expected = generateChatToken(sessionId);
    const expectedBuf = Buffer.from(expected, "hex");
    const tokenBuf = Buffer.from(token.trim().toLowerCase(), "hex");

    if (expectedBuf.length !== tokenBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuf, tokenBuf);
  } catch {
    return false;
  }
}

/**
 * Mask customer phone number for privacy (PII protection)
 */
export function maskPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const clean = phone.replace(/[^0-9]/g, "");
  if (clean.length < 7) return "***";
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}
