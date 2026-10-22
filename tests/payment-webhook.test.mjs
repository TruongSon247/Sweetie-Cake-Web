import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

// Payment & State Machine modules under test
import {
  BAKERY_BANK_CONFIG,
  getVietQrImageUrl,
  generateVietQrEMVCo,
  extractOrderIdFromDescription,
} from "../src/lib/payment/vietqr.ts";
import {
  canonicalizePayload,
  createHmacSignature,
  verifyHmacSignature,
} from "../src/lib/payment/signature.ts";
import {
  canTransitionOrder,
  isCancelableByCustomer,
  getOrderStatusProgress,
} from "../src/lib/payment/state-machine.ts";
import { POST as webhookPost } from "../src/app/api/webhooks/payment/route.ts";
import { PATCH as statusPatch } from "../src/app/api/orders/[id]/status/route.ts";
import { GET as orderGet } from "../src/app/api/orders/[id]/route.ts";
import { resetRateLimiterForTesting } from "../src/lib/rate-limiter.ts";
import { prisma } from "../src/lib/prisma.ts";

test("TC01: VietQR Bank Configuration & EMVCo Payload Generation", () => {
  // 1. Verify MBBank account configuration
  assert.equal(BAKERY_BANK_CONFIG.bankBin, "970422", "MBBank BIN must be 970422");
  assert.equal(BAKERY_BANK_CONFIG.accountNumber, "0909888999", "Account must match Sweetie Cake MBBank");
  assert.equal(BAKERY_BANK_CONFIG.accountName, "SWEETIE CAKE BOUTIQUE");

  // 2. Verify Quick Link VietQR Image URL
  const qrUrl = getVietQrImageUrl("SW-123456", 350000);
  assert.ok(qrUrl.includes("https://img.vietqr.io/image/970422-0909888999-compact2.png"));
  assert.ok(qrUrl.includes("amount=350000"));
  assert.ok(qrUrl.includes("addInfo=SW-123456"));

  // 3. Verify NAPAS 247 EMVCo QR String
  const emvco = generateVietQrEMVCo("SW-123456", 350000);
  assert.ok(emvco.startsWith("000201010212"), "Must start with EMVCo indicator and dynamic QR tag");
  assert.ok(emvco.includes("A000000727"), "Must contain NAPAS Application ID AID");
  assert.ok(emvco.includes("970422"), "Must contain MBBank BIN");
  assert.ok(emvco.includes("0909888999"), "Must contain MBBank account number");
  assert.ok(emvco.includes("5303704"), "Currency code must be 704 (VND)");
  assert.ok(emvco.includes("5406350000"), "Amount must be properly TLV formatted (350000)");
  assert.ok(emvco.includes("5802VN"), "Country must be VN");
  assert.ok(emvco.includes("SW-123456"), "Must contain order reference in Tag 62");
  assert.match(emvco, /6304[0-9A-F]{4}$/, "Must end with Tag 63 (4-char CRC16 checksum)");
});

test("TC02: VietQR Transfer Description Order ID Extraction", () => {
  // Standard transfer note
  assert.equal(extractOrderIdFromDescription("CK DH SW-849201"), "SW-849201");
  // Lowercase & extra text
  assert.equal(
    extractOrderIdFromDescription("sweetie cake sw-192837 chuyen tien dat banh sinh nhat"),
    "SW-192837"
  );
  // Transfer note without valid order ID
  assert.equal(extractOrderIdFromDescription("Nguyen Van A chuyen tien mua hang"), null);
  // Empty or null string
  assert.equal(extractOrderIdFromDescription(""), null);
});

test("TC03: HMAC-SHA256 Signature Generation & Key Invariance", () => {
  const secret = "test_bakery_secret_key_123456";

  const payloadA = {
    gateway: "VIETQR",
    orderId: "SW-849201",
    amount: 450000,
    status: "SUCCESS",
  };

  // Same content with keys in reverse order
  const payloadB = {
    status: "SUCCESS",
    amount: 450000,
    orderId: "SW-849201",
    gateway: "VIETQR",
  };

  const sigA = createHmacSignature(payloadA, secret);
  const sigB = createHmacSignature(payloadB, secret);

  // Signatures must be identical due to canonical key sorting
  assert.equal(sigA, sigB, "Key order must not affect HMAC signature");

  // Verify correct signature
  const isValid = verifyHmacSignature(payloadA, sigA, secret);
  assert.equal(isValid, true, "Signature verification must succeed for legitimate payload");

  // Verify rejection on tampered amount (attacker tries to pay 10.000 instead of 450.000)
  const tamperedPayload = { ...payloadA, amount: 10000 };
  const isTamperValid = verifyHmacSignature(tamperedPayload, sigA, secret);
  assert.equal(isTamperValid, false, "Tampered payload amount must be rejected");

  // Verify rejection on wrong secret
  const isWrongSecretValid = verifyHmacSignature(payloadA, sigA, "wrong_attacker_secret");
  assert.equal(isWrongSecretValid, false, "Wrong secret must fail verification");

  // Verify rejection on malformed or empty signature
  assert.equal(verifyHmacSignature(payloadA, "", secret), false);
  assert.equal(verifyHmacSignature(payloadA, "not_a_valid_hex", secret), false);
});

test("TC04: Order State Machine Transitions", () => {
  // Happy Path (Admin)
  assert.equal(canTransitionOrder("pending", "confirmed", "ADMIN").allowed, true);
  assert.equal(canTransitionOrder("confirmed", "preparing", "ADMIN").allowed, true);
  assert.equal(canTransitionOrder("preparing", "ready", "ADMIN").allowed, true);
  assert.equal(canTransitionOrder("ready", "delivering", "ADMIN").allowed, true);
  assert.equal(canTransitionOrder("delivering", "delivered", "ADMIN").allowed, true);

  // Terminal state protections
  assert.equal(canTransitionOrder("delivered", "preparing", "ADMIN").allowed, false);
  assert.equal(canTransitionOrder("cancelled", "confirmed", "ADMIN").allowed, false);
  assert.equal(canTransitionOrder("delivered", "cancelled", "ADMIN").allowed, false);

  // Customer Cancellation Rules
  // Customer CAN cancel while pending or confirmed
  assert.equal(canTransitionOrder("pending", "cancelled", "CUSTOMER").allowed, true);
  assert.equal(canTransitionOrder("confirmed", "cancelled", "CUSTOMER").allowed, true);

  // Customer CANNOT cancel once kitchen is baking or cake is on delivery
  const preparingCancel = canTransitionOrder("preparing", "cancelled", "CUSTOMER");
  assert.equal(preparingCancel.allowed, false);
  assert.ok(preparingCancel.reason?.includes("làm bánh"), "Must explain kitchen is already preparing");

  const deliveringCancel = canTransitionOrder("delivering", "cancelled", "CUSTOMER");
  assert.equal(deliveringCancel.allowed, false);
  assert.ok(deliveringCancel.reason?.includes("Không thể chuyển trạng thái"), "Must reject invalid transition");

  // Admin however CAN cancel even if preparing (e.g. kitchen outage or emergency refund)
  assert.equal(canTransitionOrder("preparing", "cancelled", "ADMIN").allowed, true);
});

test("TC05: Customer Cancellation Check & Progress Helpers", () => {
  // isCancelableByCustomer
  assert.equal(isCancelableByCustomer("pending"), true);
  assert.equal(isCancelableByCustomer("confirmed"), true);
  assert.equal(isCancelableByCustomer("preparing"), false);
  assert.equal(isCancelableByCustomer("ready"), false);
  assert.equal(isCancelableByCustomer("delivering"), false);
  assert.equal(isCancelableByCustomer("delivered"), false);
  assert.equal(isCancelableByCustomer("cancelled"), false);

  // getOrderStatusProgress
  assert.equal(getOrderStatusProgress("pending"), 15);
  assert.equal(getOrderStatusProgress("confirmed"), 35);
  assert.equal(getOrderStatusProgress("preparing"), 60);
  assert.equal(getOrderStatusProgress("ready"), 80);
  assert.equal(getOrderStatusProgress("delivering"), 95);
  assert.equal(getOrderStatusProgress("delivered"), 100);
});

test("TC06: Real Webhook Route Handler - Signature Validation, Status Transition & Idempotency", async () => {
  const testOrderId = "SW-TEST-WEBHOOK-99";
  await prisma.order.upsert({
    where: { id: testOrderId },
    update: {
      status: "PENDING",
      paymentStatus: "UNPAID",
      totalAmount: 350000,
      customerPhone: "0909123456",
    },
    create: {
      id: testOrderId,
      customerName: "Nguyễn Văn Webhook",
      customerPhone: "0909123456",
      customerEmail: "webhook@sweetiecake.vn",
      address: "123 Pasteur",
      ward: "Bến Nghé",
      district: "Quận 1",
      city: "Hồ Chí Minh",
      deliveryDate: "2026-10-25",
      deliveryTimeSlot: "10:00 - 12:00",
      subtotal: 350000,
      totalAmount: 350000,
      paymentMethod: "VIETQR",
      paymentStatus: "UNPAID",
      status: "PENDING",
      statusHistory: "[]",
    },
  });

  // Clean up any previous test payment transactions
  await prisma.paymentTransaction.deleteMany({
    where: { orderId: testOrderId },
  });

  // 1. Unsigned request -> 401 Unauthorized
  const unsignedReq = new NextRequest("http://localhost:3000/api/webhooks/payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId: testOrderId,
      transactionId: "TXN_REAL_001",
      amount: 350000,
      gateway: "VIETQR",
    }),
  });
  const unsignedRes = await webhookPost(unsignedReq);
  assert.equal(unsignedRes.status, 401);
  const unsignedData = await unsignedRes.json();
  assert.ok(unsignedData.message.includes("Thiếu chữ ký xác thực"));

  // 2. Tampered / invalid signature -> 401 Unauthorized
  const invalidSigReq = new NextRequest("http://localhost:3000/api/webhooks/payment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-signature": "deadbeef1234567890invalid_signature_hex",
    },
    body: JSON.stringify({
      orderId: testOrderId,
      transactionId: "TXN_REAL_001",
      amount: 350000,
      gateway: "VIETQR",
    }),
  });
  const invalidSigRes = await webhookPost(invalidSigReq);
  assert.equal(invalidSigRes.status, 401);
  const invalidSigData = await invalidSigRes.json();
  assert.ok(invalidSigData.message.includes("không hợp lệ"));

  // Verify that on missing / invalid signature, NO payment transaction is created and order paymentStatus remains UNPAID
  const unauthTxCount = await prisma.paymentTransaction.count({
    where: { orderId: testOrderId },
  });
  assert.equal(unauthTxCount, 0, "No PaymentTransaction must be created when signature is missing or invalid");
  const orderUnauth = await prisma.order.findUnique({ where: { id: testOrderId } });
  assert.equal(orderUnauth.paymentStatus, "UNPAID", "Order paymentStatus must strictly remain UNPAID when signature is rejected");

  // 3. Underpaid amount with valid signature -> 400 Bad Request
  const underpaidPayload = {
    orderId: testOrderId,
    transactionId: "TXN_REAL_UNDERPAID",
    amount: 150000,
    gateway: "VIETQR",
    currency: "VND",
    status: "SUCCESS",
  };
  const underpaidSig = createHmacSignature(underpaidPayload);
  const underpaidReq = new NextRequest("http://localhost:3000/api/webhooks/payment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-signature": underpaidSig,
    },
    body: JSON.stringify(underpaidPayload),
  });
  const underpaidRes = await webhookPost(underpaidReq);
  assert.equal(underpaidRes.status, 400);

  // 4. Valid payment with HMAC signature -> 200 OK & Order updated to CONFIRMED / PAID
  const validPayload = {
    orderId: testOrderId,
    transactionId: "TXN_REAL_VALID_888",
    amount: 350000,
    gateway: "VIETQR",
    currency: "VND",
    status: "SUCCESS",
  };
  const validSig = createHmacSignature(validPayload);
  const validReq = new NextRequest("http://localhost:3000/api/webhooks/payment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-signature": validSig,
    },
    body: JSON.stringify(validPayload),
  });
  const validRes = await webhookPost(validReq);
  assert.equal(validRes.status, 200);
  const validData = await validRes.json();
  assert.equal(validData.success, true);

  const updatedOrder = await prisma.order.findUnique({ where: { id: testOrderId } });
  assert.equal(updatedOrder.paymentStatus, "PAID");
  assert.equal(updatedOrder.status, "CONFIRMED");

  // 5. Idempotent replay: send SAME transactionId again -> 200 OK with isDuplicate flag
  const dupReq = new NextRequest("http://localhost:3000/api/webhooks/payment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-signature": validSig,
    },
    body: JSON.stringify(validPayload),
  });
  const dupRes = await webhookPost(dupReq);
  assert.equal(dupRes.status, 200);
  const dupData = await dupRes.json();
  assert.equal(dupData.isDuplicate, true);
});

test("TC07: Real Order Route Handler - Phone Verification, Lockout (429) & Cancellation (200)", async () => {
  const cancelOrderId = "SW-TEST-CANCEL-77";
  await prisma.order.upsert({
    where: { id: cancelOrderId },
    update: {
      status: "PENDING",
      paymentStatus: "UNPAID",
      customerPhone: "0909555666",
    },
    create: {
      id: cancelOrderId,
      customerName: "Nguyễn Thị Hủy Đơn",
      customerPhone: "0909555666",
      customerEmail: "huydon@sweetiecake.vn",
      address: "88 Lê Lợi",
      ward: "Phường 4",
      district: "Quận 3",
      city: "Hồ Chí Minh",
      deliveryDate: "2026-10-26",
      deliveryTimeSlot: "14:00 - 16:00",
      subtotal: 450000,
      totalAmount: 450000,
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      status: "PENDING",
      statusHistory: "[]",
    },
  });

  resetRateLimiterForTesting();

  // 1. Wrong phone -> 403 Forbidden with attemptsLeft = 4
  const wrongPhoneReq = new NextRequest(
    `http://localhost:3000/api/orders/${cancelOrderId}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-real-ip": "192.168.1.101" },
      body: JSON.stringify({
        status: "CANCELLED",
        phone: "0912000111",
      }),
    }
  );
  const wrongRes = await statusPatch(wrongPhoneReq, { params: { id: cancelOrderId } });
  assert.equal(wrongRes.status, 403);
  const wrongData = await wrongRes.json();
  assert.ok(wrongData.message.includes("còn 4 lần thử"));

  // 2. Perform 3 more wrong attempts (failures = 4, attemptsLeft = 1)
  for (let attempt = 0; attempt < 3; attempt++) {
    const req = new NextRequest(
      `http://localhost:3000/api/orders/${cancelOrderId}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-real-ip": `192.168.1.${102 + attempt}` },
        body: JSON.stringify({
          status: "CANCELLED",
          phone: `090000000${attempt}`,
        }),
      }
    );
    const res = await statusPatch(req, { params: { id: cancelOrderId } });
    assert.equal(res.status, 403);
  }

  // 3. 5th consecutive failure -> triggers 429 Too Many Requests (Lockout)
  const fifthReq = new NextRequest(
    `http://localhost:3000/api/orders/${cancelOrderId}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-real-ip": "192.168.1.109" },
      body: JSON.stringify({
        status: "CANCELLED",
        phone: "0988777666",
      }),
    }
  );
  const fifthRes = await statusPatch(fifthReq, { params: { id: cancelOrderId } });
  assert.equal(fifthRes.status, 429);
  const fifthData = await fifthRes.json();
  assert.equal(fifthData.isLocked, true);
  assert.ok(fifthData.message.includes("tạm khóa"));

  // 4. 6th attempt while locked (even with correct phone) -> immediately rejected with 429
  const lockedReq = new NextRequest(
    `http://localhost:3000/api/orders/${cancelOrderId}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-real-ip": "192.168.1.110" },
      body: JSON.stringify({
        status: "CANCELLED",
        phone: "0909555666",
      }),
    }
  );
  const lockedRes = await statusPatch(lockedReq, { params: { id: cancelOrderId } });
  assert.equal(lockedRes.status, 429);

  // 5. Reset lockout and verify correct phone -> 200 OK & Status changed to CANCELLED in DB
  resetRateLimiterForTesting();
  const correctReq = new NextRequest(
    `http://localhost:3000/api/orders/${cancelOrderId}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-real-ip": "192.168.1.120" },
      body: JSON.stringify({
        status: "CANCELLED",
        phone: "0909555666", // match full 10 digits
      }),
    }
  );
  const correctRes = await statusPatch(correctReq, { params: { id: cancelOrderId } });
  assert.equal(correctRes.status, 200);
  const correctData = await correctRes.json();
  assert.equal(correctData.success, true);

  const finalCancelledOrder = await prisma.order.findUnique({ where: { id: cancelOrderId } });
  assert.equal(finalCancelledOrder.status, "CANCELLED");
});

