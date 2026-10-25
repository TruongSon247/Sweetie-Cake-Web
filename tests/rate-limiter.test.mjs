import test from "node:test";
import assert from "node:assert/strict";
import { getClientIp, checkIpRateLimit } from "../src/lib/rate-limiter.ts";

function createMockReq(headers = {}) {
  const headerMap = new Map();
  for (const [k, v] of Object.entries(headers)) {
    headerMap.set(k.toLowerCase(), v);
  }
  return {
    headers: {
      get: (name) => headerMap.get(name.toLowerCase()) ?? null,
    },
  };
}

test("Rate Limiter - getClientIp extracts rightmost IP from multi-hop X-Forwarded-For (neutralizing spoofed client prefix)", () => {
  // Client attempts to spoof IP by sending "1.1.1.1", but reverse proxy appends real client IP "203.0.113.195"
  const req = createMockReq({
    "x-forwarded-for": "1.1.1.1, 10.0.0.1, 203.0.113.195",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "203.0.113.195", "Must extract rightmost IP added by closest upstream proxy");
});

test("Rate Limiter - getClientIp prioritizes CF-Connecting-IP when behind Cloudflare tunnel", () => {
  const req = createMockReq({
    "cf-connecting-ip": "198.51.100.5",
    "x-forwarded-for": "1.1.1.1, 9.9.9.9",
    "x-real-ip": "10.0.0.5",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "198.51.100.5", "CF-Connecting-IP must take top priority behind Cloudflare tunnel");
});

test("Rate Limiter - getClientIp handles single X-Forwarded-For header correctly", () => {
  const req = createMockReq({
    "x-forwarded-for": "203.0.113.50",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "203.0.113.50");
});

test("Rate Limiter - getClientIp falls back to X-Real-IP when X-Forwarded-For is missing", () => {
  const req = createMockReq({
    "x-real-ip": "198.51.100.77",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "198.51.100.77");
});

test("Rate Limiter - getClientIp falls back to 127.0.0.1 when no proxy headers are present", () => {
  const req = createMockReq({});
  const ip = getClientIp(req);
  assert.equal(ip, "127.0.0.1", "Must fallback to 127.0.0.1 for direct/local access");
});


test("Rate Limiter - getClientIp falls back to 127.0.0.1 on empty header", () => {
  const req = createMockReq({
    "cf-connecting-ip": "",
    "x-forwarded-for": "",
    "x-real-ip": "",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "127.0.0.1");
});

test("Rate Limiter - getClientIp falls back to 127.0.0.1 on whitespace-only header", () => {
  const req = createMockReq({
    "cf-connecting-ip": "   ",
    "x-forwarded-for": "     ",
    "x-real-ip": " \t ",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "127.0.0.1");
});

test("Rate Limiter - getClientIp falls back to 127.0.0.1 on comma-only XFF", () => {
  const req = createMockReq({
    "x-forwarded-for": ",,,",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "127.0.0.1");
});

test("Rate Limiter - getClientIp falls back to 127.0.0.1 on garbage string", () => {
  const req = createMockReq({
    "cf-connecting-ip": "abc",
    "x-forwarded-for": "invalid-ip, not-an-ip",
    "x-real-ip": "xyz123",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "127.0.0.1");
});

test("Rate Limiter - getClientIp accepts valid IPv6 address", () => {
  const req = createMockReq({
    "x-forwarded-for": "2001:db8::1",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "2001:db8::1");
});

test("Rate Limiter - getClientIp accepts IPv4-mapped IPv6 address", () => {
  const req = createMockReq({
    "cf-connecting-ip": "::ffff:203.0.113.5",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "::ffff:203.0.113.5");
});

test("Rate Limiter - getClientIp falls back to x-real-ip when rightmost X-Forwarded-For is invalid", () => {
  const req = createMockReq({
    "x-forwarded-for": "103.21.244.2, invalid-rightmost",
    "x-real-ip": "198.51.100.88",
  });
  const ip = getClientIp(req);
  assert.equal(ip, "198.51.100.88");
});
