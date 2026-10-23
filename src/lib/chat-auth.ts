import crypto from "crypto";

function getChatSecret(): string {
  const secret = process.env.CHAT_SESSION_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Missing CHAT_SESSION_SECRET or NEXTAUTH_SECRET environment variable in production!");
    }
    throw new Error("Missing required CHAT_SESSION_SECRET or NEXTAUTH_SECRET environment variable!");
  }
  return secret;
}

/**
 * Generate a cryptographically secure token proving possession of a chat session.
 */
export function generateChatToken(sessionId: string): string {
  if (!sessionId) return "";
  const secret = getChatSecret();
  return crypto
    .createHmac("sha256", secret)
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
