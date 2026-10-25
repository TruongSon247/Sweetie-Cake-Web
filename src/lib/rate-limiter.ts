import { isIP } from "node:net";

/**
 * In-memory Rate Limiter & Phone Verification Lockout Tracker
 * Protects against brute-force phone enumeration, lookup abuse, and cancellation spam.
 */

interface RateBucket {
  count: number;
  resetAt: number;
}

interface PhoneFailureRecord {
  failures: number;
  lockedUntil: number;
  lastAttemptAt: number;
}

const ipBuckets = new Map<string, RateBucket>();
const phoneFailureRecords = new Map<string, PhoneFailureRecord>();

const MAX_PHONE_ATTEMPTS = 5;
const PHONE_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_RATE_WINDOW_MS = 60 * 1000; // 1 minute
const DEFAULT_MAX_REQUESTS = 40; // 40 requests per minute per IP

/**
 * Extract client IP from NextRequest headers safely.
 *
 * IP Resolution Priority:
 * 1. cf-connecting-ip: Đáng tin cậy nhất khi đứng sau Cloudflare Tunnel (Cloudflare xác thực và gán IP kết nối thực tế).
 * 2. x-forwarded-for: Lấy phần tử CUỐI CÙNG (bên phải nhất). Reverse proxy hợp lệ sẽ nối IP của hop gần nhất vào cuối chuỗi,
 *    giúp chống lại việc client tự ý giả mạo tiền tố X-Forwarded-For ban đầu.
 * 3. x-real-ip: Header đơn do một số reverse proxy / load balancer thiết lập.
 * 4. Fallback "127.0.0.1" khi không có header (môi trường phát triển cục bộ / direct access).
 *
 * Lưu ý an ninh:
 * - cf-connecting-ip chỉ thực sự đáng tin cậy khi hệ thống đứng sau Cloudflare (Tunnel/WAF).
 * - Khi chạy trực tiếp không có proxy/WAF phía trước, các header này có thể tự đặt từ client,
 *   tuy nhiên ở chế độ đó chỉ người dùng trong mạng nội bộ/cục bộ mới truy cập được.
 */
export function getClientIp(req: { headers: { get: (name: string) => string | null } }): string {
  // 1. Cloudflare connecting IP (trusted behind Cloudflare tunnel)
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp && isIP(cfIp)) {
    return cfIp;
  }

  // 2. Rightmost element of X-Forwarded-For (appended by closest upstream proxy)
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    const rightmost = parts.length > 0 ? parts[parts.length - 1] : "";
    if (rightmost && isIP(rightmost)) {
      return rightmost;
    }
  }

  // 3. X-Real-IP fallback
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) {
    return realIp;
  }

  // 4. Default for direct/local access
  return "127.0.0.1";
}

/**
 * Check if the order has been locked due to excessive failed phone verifications
 */
export function checkOrderPhoneLockout(orderId: string): {
  isLocked: boolean;
  retryAfterSeconds: number;
  attemptsLeft: number;
} {
  const key = orderId.trim().toUpperCase();
  const record = phoneFailureRecords.get(key);
  const now = Date.now();

  if (!record) {
    return { isLocked: false, retryAfterSeconds: 0, attemptsLeft: MAX_PHONE_ATTEMPTS };
  }

  // If locked, check whether lockout period expired
  if (record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      isLocked: true,
      retryAfterSeconds,
      attemptsLeft: 0,
    };
  }

  // If lockout expired, reset
  if (record.lockedUntil > 0 && record.lockedUntil <= now) {
    phoneFailureRecords.delete(key);
    return { isLocked: false, retryAfterSeconds: 0, attemptsLeft: MAX_PHONE_ATTEMPTS };
  }

  const attemptsLeft = Math.max(0, MAX_PHONE_ATTEMPTS - record.failures);
  return {
    isLocked: false,
    retryAfterSeconds: 0,
    attemptsLeft,
  };
}

/**
 * Record a failed phone verification attempt for an order ID
 */
export function recordPhoneVerificationFailure(orderId: string): {
  isLocked: boolean;
  attemptsLeft: number;
  retryAfterSeconds: number;
} {
  const key = orderId.trim().toUpperCase();
  const now = Date.now();
  const record = phoneFailureRecords.get(key) || {
    failures: 0,
    lockedUntil: 0,
    lastAttemptAt: now,
  };

  record.failures += 1;
  record.lastAttemptAt = now;

  if (record.failures >= MAX_PHONE_ATTEMPTS) {
    record.lockedUntil = now + PHONE_LOCKOUT_MS;
    phoneFailureRecords.set(key, record);
    return {
      isLocked: true,
      attemptsLeft: 0,
      retryAfterSeconds: Math.ceil(PHONE_LOCKOUT_MS / 1000),
    };
  }

  phoneFailureRecords.set(key, record);
  return {
    isLocked: false,
    attemptsLeft: MAX_PHONE_ATTEMPTS - record.failures,
    retryAfterSeconds: 0,
  };
}

/**
 * Reset failed attempts on successful phone verification
 */
export function recordPhoneVerificationSuccess(orderId: string): void {
  const key = orderId.trim().toUpperCase();
  phoneFailureRecords.delete(key);
}

/**
 * IP-level sliding window rate limiter
 */
export function checkIpRateLimit(
  ip: string,
  actionKey: string = "general",
  maxRequests: number = DEFAULT_MAX_REQUESTS,
  windowMs: number = DEFAULT_RATE_WINDOW_MS
): {
  allowed: boolean;
  retryAfterSeconds: number;
  currentCount: number;
} {
  const key = `${actionKey}:${ip}`;
  const now = Date.now();
  const bucket = ipBuckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    ipBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0, currentCount: 1 };
  }

  if (bucket.count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return { allowed: false, retryAfterSeconds, currentCount: bucket.count };
  }

  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0, currentCount: bucket.count };
}

/**
 * Helper to reset in-memory state during automated tests
 */
export function resetRateLimiterForTesting(): void {
  ipBuckets.clear();
  phoneFailureRecords.clear();
}
