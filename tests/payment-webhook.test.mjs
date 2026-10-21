import test from "node:test";
import assert from "node:assert/strict";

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

test("TC06: Webhook Idempotency & Duplicate Request Protection Contract", () => {
  // Simulate the idempotency check contract used in /api/webhooks/payment
  const mockProcessedTransactions = new Set(["TXN_EXISTING_12345"]);

  function simulateWebhookProcessing(txId, orderAmount, paidAmount) {
    // 1. Idempotency Check
    if (mockProcessedTransactions.has(txId)) {
      return {
        statusCode: 200,
        success: true,
        isDuplicate: true,
        message: "Giao dịch đã được xử lý trước đó (Idempotency).",
      };
    }

    // 2. Amount verification
    if (paidAmount < orderAmount) {
      return {
        statusCode: 400,
        success: false,
        message: `Số tiền thanh toán (${paidAmount}) không đủ giá trị đơn hàng (${orderAmount}).`,
      };
    }

    // 3. Mark processed
    mockProcessedTransactions.add(txId);
    return {
      statusCode: 200,
      success: true,
      isDuplicate: false,
      message: "Thanh toán thành công.",
    };
  }

  // 1st request with TXN_NEW_001 -> Success
  const firstCall = simulateWebhookProcessing("TXN_NEW_001", 350000, 350000);
  assert.equal(firstCall.statusCode, 200);
  assert.equal(firstCall.success, true);
  assert.equal(firstCall.isDuplicate, false);

  // 2nd request with SAME TXN_NEW_001 -> Recognized as duplicate, 200 OK without double crediting
  const secondCall = simulateWebhookProcessing("TXN_NEW_001", 350000, 350000);
  assert.equal(secondCall.statusCode, 200);
  assert.equal(secondCall.success, true);
  assert.equal(secondCall.isDuplicate, true);

  // Underpaid request -> 400 Bad Request
  const underpaidCall = simulateWebhookProcessing("TXN_NEW_002", 350000, 200000);
  assert.equal(underpaidCall.statusCode, 400);
  assert.equal(underpaidCall.success, false);
});

test("TC07: Customer Cancellation Verification Contract", () => {
  function verifyCancellationPermission({ isAdmin, isOwner, orderPhone, inputPhone }) {
    if (isAdmin || isOwner) {
      return { allowed: true };
    }
    const cleanOrderPhone = (orderPhone || "").replace(/[^0-9]/g, "");
    const cleanInputPhone = (inputPhone || "").replace(/[^0-9]/g, "");
    const isPhoneMatch =
      cleanInputPhone.length >= 4 &&
      (cleanOrderPhone === cleanInputPhone || cleanOrderPhone.endsWith(cleanInputPhone));

    if (!isPhoneMatch) {
      return {
        allowed: false,
        statusCode: 403,
        message: "Quyền truy cập bị từ chối. Vui lòng cung cấp số điện thoại nhận hàng.",
      };
    }
    return { allowed: true };
  }

  const orderPhone = "0909123456";

  // Admin allowed without phone
  assert.equal(verifyCancellationPermission({ isAdmin: true, orderPhone }).allowed, true);

  // Authenticated Owner allowed without phone
  assert.equal(verifyCancellationPermission({ isOwner: true, orderPhone }).allowed, true);

  // Guest with exact matching phone allowed
  assert.equal(
    verifyCancellationPermission({ isAdmin: false, isOwner: false, orderPhone, inputPhone: "0909123456" })
      .allowed,
    true
  );

  // Guest with matching last 4 digits allowed
  assert.equal(
    verifyCancellationPermission({ isAdmin: false, isOwner: false, orderPhone, inputPhone: "3456" })
      .allowed,
    true
  );

  // Guest with wrong phone rejected (403)
  const wrongPhoneRes = verifyCancellationPermission({
    isAdmin: false,
    isOwner: false,
    orderPhone,
    inputPhone: "0988888888",
  });
  assert.equal(wrongPhoneRes.allowed, false);
  assert.equal(wrongPhoneRes.statusCode, 403);

  // Guest with empty or missing phone rejected (403)
  const missingPhoneRes = verifyCancellationPermission({
    isAdmin: false,
    isOwner: false,
    orderPhone,
    inputPhone: "",
  });
  assert.equal(missingPhoneRes.allowed, false);
  assert.equal(missingPhoneRes.statusCode, 403);
});

