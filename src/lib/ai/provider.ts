import { AIProvider } from "./types";
import { GeminiAIProvider } from "./gemini-provider";
import { FallbackAIProvider } from "./fallback-provider";

// In-memory rate limiter: maximum calls per minute per IP/Session
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit: number = 10,
  windowMs: number = 60000
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const record = rateLimitMap.get(key);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (record.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  record.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimitForTesting(): void {
  rateLimitMap.clear();
}

/**
 * Robust AI Provider Wrapper:
 * Automatically falls back to local heuristic FallbackAIProvider if Gemini API
 * encounters quota limit (429), timeout, network outage, or invalid credentials.
 */
export class RobustAIProviderWrapper implements AIProvider {
  name: string;
  private primaryProvider: AIProvider;
  private fallbackProvider: AIProvider;

  constructor(primaryProvider: AIProvider, fallbackProvider?: AIProvider) {
    this.name = primaryProvider.name;
    this.primaryProvider = primaryProvider;
    this.fallbackProvider = fallbackProvider || new FallbackAIProvider();
  }

  getPrimary(): AIProvider {
    return this.primaryProvider;
  }

  getFallback(): AIProvider {
    return this.fallbackProvider;
  }

  private async withRetry<T>(fn: () => Promise<T>, attempts: number = 2): Promise<T> {
    let lastError: any;
    for (let i = 0; i < attempts; i++) {
      try {
        return await fn();
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || "");
        // Do not retry 400 (bad user request) or 401 (invalid api key)
        if (msg.includes("400") || msg.includes("401") || msg.includes("403")) {
          break;
        }
        // Exponential backoff 300ms, 600ms
        await new Promise((resolve) => setTimeout(resolve, (i + 1) * 300));
      }
    }
    throw lastError;
  }

  async chat(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.chat(options));
    } catch (err: any) {
      console.warn(
        `[AI Fallback] Primary provider unavailable (${err?.message?.slice(0, 80) || "error"}). Seamlessly using local FallbackAIProvider.`
      );
      return this.fallbackProvider.chat(options);
    }
  }

  async analyzeCustomCake(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.analyzeCustomCake(options));
    } catch (err: any) {
      console.warn(
        `[AI Fallback] Primary Vision unavailable (${err?.message?.slice(0, 80) || "error"}). Falling back to local logic.`
      );
      return this.fallbackProvider.analyzeCustomCake(options);
    }
  }

  async generateDescription(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.generateDescription(options));
    } catch (err: any) {
      console.warn(
        `[AI Fallback] Primary description unavailable (${err?.message?.slice(0, 80) || "error"}). Falling back to local logic.`
      );
      return this.fallbackProvider.generateDescription(options);
    }
  }

  async summarizeRevenue(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.summarizeRevenue(options));
    } catch (err: any) {
      console.warn(
        `[AI Fallback] Primary revenue summary unavailable (${err?.message?.slice(0, 80) || "error"}). Falling back to local logic.`
      );
      return this.fallbackProvider.summarizeRevenue(options);
    }
  }
}

export class AIProviderFactory {
  private static instance: AIProvider | null = null;

  public static getProvider(): AIProvider {
    if (this.instance) return this.instance;

    const geminiKey = process.env.GEMINI_API_KEY;
    const geminiModel = process.env.GEMINI_MODEL || "gemini-1.5-flash";
    const defaultChoice = process.env.AI_PROVIDER_DEFAULT || "auto";

    if (geminiKey && geminiKey.trim() && defaultChoice !== "fallback") {
      const gemini = new GeminiAIProvider(geminiKey.trim(), geminiModel);
      this.instance = new RobustAIProviderWrapper(gemini);
    } else {
      // Default to intelligent fallback provider
      this.instance = new FallbackAIProvider();
    }

    return this.instance;
  }

  public static resetForTesting(): void {
    this.instance = null;
  }
}

export function getAIProvider(): AIProvider {
  return AIProviderFactory.getProvider();
}
