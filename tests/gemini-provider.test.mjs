import test from "node:test";
import assert from "node:assert/strict";

// AI modules under test
import {
  sanitizeUserText,
  sanitizeMessages,
  extractOrderCredentials,
} from "../src/lib/ai/sanitizer.ts";
import {
  AIProviderFactory,
  RobustAIProviderWrapper,
  checkRateLimit,
  resetRateLimitForTesting,
} from "../src/lib/ai/provider.ts";
import { GeminiAIProvider } from "../src/lib/ai/gemini-provider.ts";
import { FallbackAIProvider } from "../src/lib/ai/fallback-provider.ts";
import { executeTool, toGeminiToolDeclarations } from "../src/lib/ai/tools.ts";
import { resetRateLimiterForTesting } from "../src/lib/rate-limiter.ts";
import { prisma } from "../src/lib/prisma.ts";

test("TC-GEMINI-01: PII Sanitizer redacts phone numbers and emails", () => {
  const rawInput =
    "Chào tiệm, sđt của tôi là 0909123456 và email banhngot@example.com, hãy tư vấn giúp.";
  const sanitized = sanitizeUserText(rawInput);

  assert.ok(!sanitized.includes("0909123456"), "Phone number must be scrubbed");
  assert.ok(!sanitized.includes("banhngot@example.com"), "Email address must be scrubbed");
  assert.ok(sanitized.includes("[SĐT_ĐÃ_ẨN]"), "Must replace with phone placeholder");
  assert.ok(sanitized.includes("[EMAIL_ĐÃ_ẨN]"), "Must replace with email placeholder");

  const messages = [
    { role: "user", content: "Tôi cần giao đến 0912345678" },
    { role: "assistant", content: "Dạ tiệm xin ghi nhận." },
  ];
  const sanitizedMsgs = sanitizeMessages(messages);
  assert.equal(sanitizedMsgs[0].content, "Tôi cần giao đến [SĐT_ĐÃ_ẨN]");
  assert.equal(sanitizedMsgs[1].content, "Dạ tiệm xin ghi nhận.");

  // Order credential extractor helper
  const creds = extractOrderCredentials("Tra cứu đơn SW-849201 số điện thoại 0909888999");
  assert.equal(creds.orderId, "SW-849201");
  assert.equal(creds.phone, "0909888999");
});

test("TC-GEMINI-02: AIProviderFactory switches provider based on GEMINI_API_KEY", () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalChoice = process.env.AI_PROVIDER_DEFAULT;

  try {
    // 1. Without GEMINI_API_KEY -> Defaults to FallbackAIProvider
    delete process.env.GEMINI_API_KEY;
    delete process.env.AI_PROVIDER_DEFAULT;
    AIProviderFactory.resetForTesting();
    const fallbackProvider = AIProviderFactory.getProvider();
    assert.equal(fallbackProvider.name, "Sweetie Intelligent Fallback Provider");

    // 2. With GEMINI_API_KEY -> Wraps Gemini in RobustAIProviderWrapper
    process.env.GEMINI_API_KEY = "dummy_mock_gemini_key_for_testing";
    AIProviderFactory.resetForTesting();
    const robustProvider = AIProviderFactory.getProvider();
    assert.equal(robustProvider.name, "Google Gemini Provider");
    assert.ok(robustProvider instanceof RobustAIProviderWrapper);
  } finally {
    process.env.GEMINI_API_KEY = originalKey;
    process.env.AI_PROVIDER_DEFAULT = originalChoice;
    AIProviderFactory.resetForTesting();
  }
});

test("TC-GEMINI-03: Gemini Chat with mocked successful response", async () => {
  const originalFetch = globalThis.fetch;
  let interceptedPayload = null;

  globalThis.fetch = async (url, options) => {
    interceptedPayload = JSON.parse(options.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: "Dạ Sweetie Cake xin chào! Tiệm có bánh kem dâu tây tươi hữu cơ rất ngon ạ! 🍓",
                },
              ],
            },
          },
        ],
      }),
    };
  };

  try {
    const provider = new GeminiAIProvider("mock_test_key_123", "gemini-3.5-flash-lite");
    const res = await provider.chat({
      messages: [{ role: "user", content: "Tôi cần bánh sinh nhật dâu sđt 0909111222" }],
    });

    assert.equal(res.finishReason, "stop");
    assert.ok(res.message.content.includes("dâu tây tươi"));

    // Verify PII was redacted in the intercepted payload sent to Gemini
    assert.ok(interceptedPayload !== null);
    const sentUserText = interceptedPayload.contents[0].parts[0].text;
    assert.ok(!sentUserText.includes("0909111222"), "Sent text must NOT contain real phone");
    assert.ok(sentUserText.includes("[SĐT_ĐÃ_ẨN]"), "Sent text must contain redacted placeholder");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("TC-GEMINI-04: Gemini Tool Calling loop against Prisma SQLite DB", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCallCount = 0;

  globalThis.fetch = async (url, options) => {
    fetchCallCount += 1;
    const body = JSON.parse(options.body);

    if (fetchCallCount === 1) {
      // First turn: Gemini returns a function call for checkStock
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    functionCall: {
                      name: "checkStock",
                      args: { productName: "Strawberry Chantilly" },
                    },
                  },
                ],
              },
            },
          ],
        }),
      };
    } else {
      // Second turn: Gemini synthesizes the final message based on function response
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: "Dạ bánh Strawberry Chantilly trong bếp hiện còn sẵn và có 3 kích thước: 14cm, 18cm, 22cm ạ! 🍓",
                  },
                ],
              },
            },
          ],
        }),
      };
    }
  };

  try {
    const provider = new GeminiAIProvider("mock_test_key_123", "gemini-3.5-flash-lite");
    const res = await provider.chat({
      messages: [{ role: "user", content: "Bánh Strawberry Chantilly còn không tiệm?" }],
    });

    assert.equal(fetchCallCount, 2, "Must execute 2-turn function calling flow");
    assert.ok(res.message.content.includes("Strawberry Chantilly"));
    assert.ok(res.message.products && res.message.products.length > 0, "Must attach rich product cards");
    assert.ok(res.message.products[0].name.includes("Strawberry Chantilly"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("TC-GEMINI-05: Robust Wrapper falls back to local FallbackAIProvider on 429 quota exhaustion or network timeout", async () => {
  const originalFetch = globalThis.fetch;

  // Mock Gemini failing with 429 Too Many Requests (Rate limit / Quota exceeded)
  globalThis.fetch = async () => {
    return {
      ok: false,
      status: 429,
      statusText: "Too Many Requests",
      text: async () => "RESOURCE_EXHAUSTED: Gemini API free quota reached",
    };
  };

  try {
    const mockGemini = new GeminiAIProvider("mock_test_key_123");
    const wrapper = new RobustAIProviderWrapper(mockGemini);

    // Call chat when Gemini is failing
    const res = await wrapper.chat({
      messages: [{ role: "user", content: "Bánh Strawberry Chantilly giá bao nhiêu vậy tiệm?" }],
    });

    // Wrapper should seamlessly fallback to FallbackAIProvider without crashing
    assert.ok(res.message.content.includes("Strawberry Chantilly") || res.message.content.includes("380.000"));
    assert.equal(res.finishReason, "stop");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("TC-GEMINI-06: Tool Calling DB Integrity - checkStock and validateCoupon match real SQLite DB", async () => {
  // 1. checkStock matches real DB product
  const stockResult = await executeTool("checkStock", { productName: "Strawberry Chantilly" });
  assert.equal(stockResult.found, true);
  assert.ok(stockResult.stock >= 0);
  assert.ok(stockResult.variants.length >= 2);
  assert.equal(stockResult.preparationHours, 2);

  // 2. validateCoupon matches real DB coupon BANHMOI10
  const couponResult = await executeTool("validateCoupon", { code: "BANHMOI10", orderTotal: 300000 });
  assert.equal(couponResult.valid, true);
  assert.equal(couponResult.code, "BANHMOI10");
  assert.equal(couponResult.meetsMinSpend, true);
});

test("TC-GEMINI-07: AI Tool trackOrder enforces phone failure counter and 15-minute lockout (429)", async () => {
  const testOrderId = "SW-AI-LOCKOUT-99";
  await prisma.order.upsert({
    where: { id: testOrderId },
    update: {
      status: "PENDING",
      customerPhone: "0909777888",
    },
    create: {
      id: testOrderId,
      customerName: "Khách Tra Cứu AI",
      customerPhone: "0909777888",
      customerEmail: "khachai@sweetiecake.vn",
      address: "123 Hai Bà Trưng",
      ward: "Phường 6",
      district: "Quận 3",
      city: "Hồ Chí Minh",
      deliveryDate: "2026-10-28",
      deliveryTimeSlot: "10:00 - 12:00",
      subtotal: 380000,
      totalAmount: 380000,
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      status: "PENDING",
      statusHistory: "[]",
    },
  });

  resetRateLimiterForTesting();

  // 1. Request with missing phone -> returns requiresPhone prompt
  const missingPhoneRes = await executeTool("trackOrder", { orderId: testOrderId });
  assert.equal(missingPhoneRes.requiresPhone, true);
  assert.ok(missingPhoneRes.message.includes("Số điện thoại đặt hàng"));

  // 2. Request with wrong phone -> returns failure with attempts left
  const wrong1 = await executeTool("trackOrder", { orderId: testOrderId, phone: "0900000001" });
  assert.equal(wrong1.success, false);
  assert.ok(wrong1.message.includes("còn 4 lần thử"));

  // 3. 4 more wrong attempts -> triggers lockout on 5th attempt
  for (let i = 2; i <= 4; i++) {
    await executeTool("trackOrder", { orderId: testOrderId, phone: `090000000${i}` });
  }

  const fifthFail = await executeTool("trackOrder", { orderId: testOrderId, phone: "0900000005" });
  assert.equal(fifthFail.success, false);
  assert.equal(fifthFail.isLocked, true);
  assert.ok(fifthFail.message.includes("tạm khóa"));

  // 4. While locked, querying with ANY phone (even correct) is rejected
  const whileLocked = await executeTool("trackOrder", { orderId: testOrderId, phone: "0909777888" });
  assert.equal(whileLocked.isLocked, true);

  // 5. Reset and query with correct phone -> returns order tracking without PII leakage
  resetRateLimiterForTesting();
  const correctRes = await executeTool("trackOrder", { orderId: testOrderId, phone: "0909777888" });
  assert.equal(correctRes.success, true);
  assert.equal(correctRes.orderId, testOrderId);
  assert.equal(correctRes.status, "PENDING");
  // Ensure private customer phone and address are not exposed in returned data
  assert.equal(correctRes.customerPhone, undefined);
  assert.equal(correctRes.address, undefined);
});

test("TC-GEMINI-08: In-memory chat rate limiter enforces limits per IP", () => {
  resetRateLimitForTesting();
  const testIp = "192.168.10.50";

  // Calls 1 to 10 are allowed
  for (let i = 1; i <= 10; i++) {
    const check = checkRateLimit(testIp, 10, 60000);
    assert.equal(check.allowed, true);
  }

  // 11th call is rate limited
  const blocked = checkRateLimit(testIp, 10, 60000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);
});

test("TC-GEMINI-09: Robust Wrapper does NOT retry on timeout/abort (calls fetch exactly 1 time)", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;

  globalThis.fetch = async () => {
    fetchCount += 1;
    const abortErr = new Error("This operation was aborted");
    abortErr.name = "AbortError";
    throw abortErr;
  };

  try {
    const mockGemini = new GeminiAIProvider("mock_test_key_123", "gemini-3.8-flash");
    const wrapper = new RobustAIProviderWrapper(mockGemini);

    const res = await wrapper.chat({
      messages: [{ role: "user", content: "Bánh sinh nhật socola" }],
    });

    // Must NOT retry timeout/abort: exactly 1 fetch attempt
    assert.equal(fetchCount, 1, "Must NOT retry on timeout/abort");
    assert.ok(res.message.content.length > 0, "Seamlessly falls back to local provider");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("TC-GEMINI-10: Robust Wrapper does NOT retry on HTTP 4xx client errors (400, 401, 403)", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;

  globalThis.fetch = async () => {
    fetchCount += 1;
    return {
      ok: false,
      status: 400,
      statusText: "Bad Request",
      text: async () => JSON.stringify({ error: { message: "Invalid argument: model not supported" } }),
    };
  };

  try {
    const mockGemini = new GeminiAIProvider("mock_test_key_123", "gemini-3.8-flash");
    const wrapper = new RobustAIProviderWrapper(mockGemini);

    const res = await wrapper.chat({
      messages: [{ role: "user", content: "Tư vấn bánh ít ngọt 400k" }],
    });

    // Prompt contains "400" but status is 400: must NOT retry
    assert.equal(fetchCount, 1, "Must NOT retry on HTTP 400 client error");
    assert.ok(res.message.content.length > 0, "Falls back to local provider");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("TC-GEMINI-11: Robust Wrapper retries at most 1 time on transient errors (503 / 429) and succeeds on retry", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;

  globalThis.fetch = async () => {
    fetchCount += 1;
    if (fetchCount === 1) {
      // First attempt fails with transient 503 UNAVAILABLE
      return {
        ok: false,
        status: 503,
        statusText: "Service Unavailable",
        text: async () => JSON.stringify({ error: { message: "High demand spike" } }),
      };
    }
    // Second attempt (retry) succeeds with 200
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: "Dạ tiệm có bánh bắp phô mai rất thơm ngon ạ! 🌽" }],
            },
          },
        ],
      }),
    };
  };

  try {
    const mockGemini = new GeminiAIProvider("mock_test_key_123", "gemini-3.8-flash");
    const wrapper = new RobustAIProviderWrapper(mockGemini);

    const res = await wrapper.chat({
      messages: [{ role: "user", content: "Có bánh bắp không?" }],
    });

    // Exactly 2 fetch attempts (1 initial + 1 retry)
    assert.equal(fetchCount, 2, "Must retry exactly 1 time on transient 503");
    assert.ok(res.message.content.includes("bánh bắp phô mai"), "Returns Gemini response on retry success");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("TC-GEMINI-12: Server logs format verification (single line, no API key, source=gemini/fallback)", async () => {
  const originalFetch = globalThis.fetch;
  const originalLog = console.log;
  const originalWarn = console.warn;
  const logMessages = [];

  console.log = (...args) => {
    logMessages.push(args.join(" "));
    originalLog(...args);
  };
  console.warn = (...args) => {
    logMessages.push(args.join(" "));
    originalWarn(...args);
  };

  try {
    // 1. Success call
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: "Chào bạn!" }] } }],
      }),
    });

    const mockGemini = new GeminiAIProvider("SECRET_API_KEY_NEVER_LOG", "gemini-3.8-flash");
    const wrapper = new RobustAIProviderWrapper(mockGemini);

    await wrapper.chat({ messages: [{ role: "user", content: "Xin chào" }] });

    const successLog = logMessages.find((msg) => msg.includes("[AI Chat] source=gemini"));
    assert.ok(successLog, "Must log source=gemini on success");
    assert.ok(successLog.includes("model=gemini-3.8-flash"));
    assert.ok(successLog.includes("status=200"));
    assert.ok(!successLog.includes("SECRET_API_KEY_NEVER_LOG"), "Never leak API key");

    // 2. Fallback call
    globalThis.fetch = async () => {
      const abortErr = new Error("This operation was aborted");
      abortErr.name = "AbortError";
      throw abortErr;
    };

    await wrapper.chat({ messages: [{ role: "user", content: "Bánh dâu" }] });

    const fallbackLog = logMessages.find((msg) => msg.includes("[AI Chat] source=fallback"));
    assert.ok(fallbackLog, "Must log source=fallback on failure");
    assert.ok(fallbackLog.includes("model=gemini-3.8-flash"));
    assert.ok(fallbackLog.includes("error=timeout"));
    assert.ok(!fallbackLog.includes("SECRET_API_KEY_NEVER_LOG"), "Never leak API key in fallback log");
  } finally {
    globalThis.fetch = originalFetch;
    console.log = originalLog;
    console.warn = originalWarn;
  }
});
