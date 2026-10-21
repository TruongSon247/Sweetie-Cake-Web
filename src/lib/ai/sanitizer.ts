import { AIMessage } from "./types";

/**
 * PII Sanitizer for AI Prompt Safety
 * Ensures customer phone numbers, emails, and personal identifiers
 * are redacted before sending to external Gemini API servers.
 */

// Matches Vietnamese mobile & landline numbers (10-11 digits)
const PHONE_REGEX = /(?:\+84|0)(?:[0-9][\s.-]?){8,10}[0-9]\b/g;

// Matches email addresses
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

/**
 * Redact sensitive PII from plain text
 */
export function sanitizeUserText(text: string): string {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(PHONE_REGEX, "[SĐT_ĐÃ_ẨN]")
    .replace(EMAIL_REGEX, "[EMAIL_ĐÃ_ẨN]");
}

/**
 * Redact user messages in conversation history
 */
export function sanitizeMessages(messages: AIMessage[]): AIMessage[] {
  return messages.map((m) => {
    if (m.role === "user") {
      return {
        ...m,
        content: sanitizeUserText(m.content),
      };
    }
    return m;
  });
}

/**
 * Extract order ID and phone number locally before redaction
 * so local tool execution can query DB directly without exposing PII to external LLMs.
 */
export function extractOrderCredentials(text: string): {
  orderId?: string;
  phone?: string;
} {
  if (!text) return {};
  const orderMatch = text.match(/\b(SW-?[0-9]{5,8})\b/i);
  const phoneMatch = text.match(PHONE_REGEX);

  return {
    orderId: orderMatch ? orderMatch[1].toUpperCase() : undefined,
    phone: phoneMatch ? phoneMatch[0].replace(/[^0-9]/g, "") : undefined,
  };
}
