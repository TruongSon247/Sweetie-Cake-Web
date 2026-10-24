import { AIProvider, AIChatOptions, AIChatResponse } from "./types";
import { GeminiAIProvider, GeminiHttpError, getErrorKind } from "./gemini-provider";
import { FallbackAIProvider } from "./fallback-provider";

export { GeminiHttpError, getErrorKind };

/**
 * Determine if an error is transient and eligible for retry.
 * Only HTTP 429 (Rate Limit) or 5xx (Server Errors), or transient network errors are retried.
 * Timeouts (AbortError) and 4xx client errors (400, 401, 403, 404) are NEVER retried.
 */
export function isTransientError(err: any): boolean {
  if (err?.name === "AbortError" || err?.code === "ABORT_ERR") {
    return false;
  }
  if (err instanceof GeminiHttpError || typeof err?.status === "number") {
    const s = err.status;
    return s === 429 || s >= 500;
  }
  if (
    err instanceof TypeError ||
    String(err?.message || "").includes("fetch failed") ||
    err?.code === "ECONNRESET" ||
    err?.code === "ETIMEDOUT"
  ) {
    return true;
  }
  return false;
}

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

  private async withRetry<T>(fn: () => Promise<T>, maxRetries: number = 1): Promise<T> {
    let lastError: any;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (err: any) {
        lastError = err;
        if (attempt >= maxRetries) {
          break;
        }
        if (!isTransientError(err)) {
          break;
        }
        // Exponential backoff 300ms
        await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 300));
      }
    }
    throw lastError;
  }

  async chat(options: AIChatOptions): Promise<AIChatResponse> {
    const startTime = Date.now();
    const model =
      (this.primaryProvider as any)?.model ||
      process.env.GEMINI_MODEL ||
      "gemini-3.5-flash-lite";

    try {
      const response = await this.withRetry(() => this.primaryProvider.chat(options));
      const duration = Date.now() - startTime;
      console.log(
        `[AI Chat] source=gemini model=${model} duration=${duration}ms status=200`
      );
      return response;
    } catch (err: any) {
      const errorKind = getErrorKind(err);
      const response = await this.fallbackProvider.chat(options);
      const totalDuration = Date.now() - startTime;
      console.warn(
        `[AI Chat] source=fallback model=${model} duration=${totalDuration}ms error=${errorKind}`
      );
      return response;
    }
  }

  async analyzeCustomCake(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.analyzeCustomCake(options));
    } catch (err: any) {
      const errorKind = getErrorKind(err);
      console.warn(
        `[AI Fallback] Primary Vision unavailable (error=${errorKind}). Falling back to local logic.`
      );
      return this.fallbackProvider.analyzeCustomCake(options);
    }
  }

  async generateDescription(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.generateDescription(options));
    } catch (err: any) {
      const errorKind = getErrorKind(err);
      console.warn(
        `[AI Fallback] Primary description unavailable (error=${errorKind}). Falling back to local logic.`
      );
      return this.fallbackProvider.generateDescription(options);
    }
  }

  async summarizeRevenue(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.summarizeRevenue(options));
    } catch (err: any) {
      const errorKind = getErrorKind(err);
      console.warn(
        `[AI Fallback] Primary revenue summary unavailable (error=${errorKind}). Falling back to local logic.`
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
    const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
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
