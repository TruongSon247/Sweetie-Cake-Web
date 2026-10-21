import { AIProvider } from "./types";
import { GeminiAIProvider } from "./gemini-provider";
import { FallbackAIProvider } from "./fallback-provider";

// In-memory rate limiter: maximum 20 calls per minute per IP/Session
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit: number = 20, windowMs: number = 60000): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(key);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count += 1;
  return true;
}

export class RobustAIProviderWrapper implements AIProvider {
  name: string;
  private primaryProvider: AIProvider;
  private fallbackProvider: AIProvider;

  constructor(primaryProvider: AIProvider) {
    this.name = primaryProvider.name;
    this.primaryProvider = primaryProvider;
    this.fallbackProvider = new FallbackAIProvider();
  }

  private async withRetry<T>(fn: () => Promise<T>, attempts: number = 2): Promise<T> {
    let lastError: any;
    for (let i = 0; i < attempts; i++) {
      try {
        return await fn();
      } catch (err: any) {
        lastError = err;
        // Exponential backoff 300ms, 600ms
        await new Promise((resolve) => setTimeout(resolve, (i + 1) * 300));
      }
    }
    throw lastError;
  }

  async chat(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.chat(options));
    } catch (err) {
      console.warn("Primary AIProvider failed, falling back to local FallbackAIProvider:", err);
      return this.fallbackProvider.chat(options);
    }
  }

  async analyzeCustomCake(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.analyzeCustomCake(options));
    } catch (err) {
      console.warn("Primary AI Vision failed, falling back to local logic:", err);
      return this.fallbackProvider.analyzeCustomCake(options);
    }
  }

  async generateDescription(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.generateDescription(options));
    } catch (err) {
      console.warn("Primary AI description failed, falling back to local logic:", err);
      return this.fallbackProvider.generateDescription(options);
    }
  }

  async summarizeRevenue(options: any) {
    try {
      return await this.withRetry(() => this.primaryProvider.summarizeRevenue(options));
    } catch (err) {
      console.warn("Primary AI revenue summary failed, falling back to local logic:", err);
      return this.fallbackProvider.summarizeRevenue(options);
    }
  }
}

export class AIProviderFactory {
  private static instance: AIProvider | null = null;

  public static getProvider(): AIProvider {
    if (this.instance) return this.instance;

    const geminiKey = process.env.GEMINI_API_KEY;
    const defaultChoice = process.env.AI_PROVIDER_DEFAULT || "auto";

    if (geminiKey && geminiKey.trim() && defaultChoice !== "fallback") {
      const gemini = new GeminiAIProvider(geminiKey.trim());
      this.instance = new RobustAIProviderWrapper(gemini);
    } else {
      // Default to intelligent fallback provider
      this.instance = new FallbackAIProvider();
    }

    return this.instance;
  }
}
