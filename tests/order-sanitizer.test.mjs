import test from "node:test";
import assert from "node:assert/strict";
import {
  toUnverifiedOrderPreview,
  maskCustomerName,
  maskCustomerPhone,
} from "../src/lib/order-sanitizer.ts";

test("Order Sanitizer - maskCustomerName masks last part with asterisks", () => {
  assert.equal(maskCustomerName("Nguyễn Văn A"), "Nguyễn *****");
  assert.equal(maskCustomerName("Khách"), "K***");
  assert.equal(maskCustomerName(""), "***");
  assert.equal(maskCustomerName(null), "***");
});

test("Order Sanitizer - maskCustomerPhone masks center digits", () => {
  assert.equal(maskCustomerPhone("0987654321"), "0987***321");
  assert.equal(maskCustomerPhone("0901234567"), "0901***567");
  assert.equal(maskCustomerPhone("123"), "***");
  assert.equal(maskCustomerPhone(""), "***");
});

test("Order Sanitizer - toUnverifiedOrderPreview strictly limits keys to allowlist and strips userId", () => {
  const dummyOrder = {
    id: "SW-849201",
    createdAt: new Date("2026-10-25T10:00:00.000Z"),
    updatedAt: new Date("2026-10-25T10:05:00.000Z"),
    userId: "cuid-sensitive-user-id-999", // Internal account ID
    customerName: "Nguyễn Văn Nam",
    customerPhone: "0987654321",
    customerEmail: "nam.nguyen@example.com", // PII
    city: "TP. Hồ Chí Minh",
    district: "Quận 1",
    ward: "Phường Bến Nghé",
    address: "123 Đường Lê Lợi",
    deliveryDate: "2026-10-26",
    deliveryTimeSlot: "14:00 - 16:00",
    notes: "Xin nến số 25 và dao cắt", // Private notes
    subtotal: 450000,
    discountAmount: 50000,
    couponCode: "SWEETIE50",
    deliveryFee: 30000,
    totalAmount: 430000,
    paymentMethod: "VIETQR",
    paymentStatus: "PAID",
    status: "PREPARING",
    statusHistory: JSON.stringify([{ status: "PREPARING", timestamp: "2026-10-25T10:05:00.000Z" }]),
    // Extra dummy fields that could exist in DB/Prisma
    secretAdminNotes: "Khách VIP yêu cầu làm sớm",
    transactions: [{ id: "tx-1", gateway: "VIETQR", amount: 430000 }],
    items: [
      {
        id: "item-1",
        orderId: "SW-849201",
        productId: "prod-strawberry-chantilly",
        productName: "Bánh Kem Dâu Chantilly",
        productImage: "/images/cakes/strawberry.jpg",
        variantName: "Size Tiêu Chuẩn (16cm)",
        quantity: 1,
        unitPrice: 450000,
        totalPrice: 450000,
        customization: JSON.stringify({ sweetness: "70%" }),
        internalCost: 200000, // Should NOT be in unverified item
        secretChefNote: "làm gấp", // Extra garbage key
      },
    ],
  };

  const preview = toUnverifiedOrderPreview(dummyOrder);

  // 1. Verify exact 22 allowlisted keys
  const expectedKeys = [
    "address",
    "city",
    "couponCode",
    "createdAt",
    "customerEmail",
    "customerName",
    "customerPhone",
    "deliveryDate",
    "deliveryFee",
    "deliveryTimeSlot",
    "discountAmount",
    "district",
    "id",
    "items",
    "notes",
    "paymentMethod",
    "paymentStatus",
    "status",
    "statusHistory",
    "subtotal",
    "totalAmount",
    "ward",
  ].sort();

  const actualKeys = Object.keys(preview).sort();
  assert.deepStrictEqual(actualKeys, expectedKeys, "Preview object must strictly match 22 allowlisted keys");

  // 2. Strict omission of sensitive fields
  assert.strictEqual(preview.userId, undefined, "userId must be strictly undefined");
  assert.strictEqual(preview.updatedAt, undefined, "updatedAt must be strictly undefined");
  assert.strictEqual(preview.secretAdminNotes, undefined, "Injected fields must be stripped");
  assert.strictEqual(preview.transactions, undefined, "Transactions relation must be stripped");

  // 3. PII masking and emptying invariants
  assert.strictEqual(preview.customerEmail, "", "customerEmail must be empty string to prevent PII leak");
  assert.strictEqual(preview.notes, null, "notes must be null");
  assert.strictEqual(preview.address, "Đã ẩn để bảo mật (Vui lòng nhập SĐT để mở khoá)");
  assert.strictEqual(preview.ward, "");
  assert.strictEqual(preview.district, "");
  assert.strictEqual(preview.city, "");
  assert.equal(preview.customerName, "Nguyễn *******");
  assert.equal(preview.customerPhone, "0987***321");

  // 4. Items sanitization & exact allowlist keys
  assert.equal(preview.items.length, 1);
  const item = preview.items[0];

  const expectedItemKeys = [
    "customization",
    "id",
    "productId",
    "productImage",
    "productName",
    "quantity",
    "totalPrice",
    "unitPrice",
    "variantName",
  ].sort();
  assert.deepStrictEqual(Object.keys(item).sort(), expectedItemKeys, "Item keys must strictly match allowlist");
  assert.strictEqual(item.orderId, undefined, "orderId must be stripped from item");
  assert.strictEqual(item.internalCost, undefined, "internalCost must be stripped from item");
  assert.strictEqual(item.secretChefNote, undefined, "secretChefNote must be stripped from item");
  assert.strictEqual(item.productName, "Bánh Kem Dâu Chantilly");
  assert.strictEqual(item.quantity, 1);
  assert.strictEqual(item.totalPrice, 450000);
});
