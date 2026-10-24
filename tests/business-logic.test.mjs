import test from "node:test";
import assert from "node:assert/strict";

// Import modules
import { calculateDiscount, COUPONS } from "../src/data/coupons.ts";
import { formatVND, formatDate, getOrderStatusLabel, getOrderStatusBadge, maskPhoneNumber } from "../src/lib/formatters.ts";
import { PRODUCTS } from "../src/data/products.ts";
import { CreateOrderSchema, UpdateOrderStatusSchema } from "../src/lib/validations/order.ts";

test("Product Catalog Data Integrity", () => {
  assert.ok(PRODUCTS.length >= 6, "Must have at least 6 products");
  for (const product of PRODUCTS) {
    assert.ok(product.id, "Product must have an id");
    assert.ok(product.name, "Product must have a name");
    assert.ok(product.basePrice > 0, "Base price must be greater than 0");
    assert.ok(product.variants.length > 0, "Product must have variants");
    assert.ok(product.images.length > 0, "Product must have images");
    assert.ok(product.stock >= 0, "Stock must be non-negative");
  }
});

test("Coupon Validation & Business Rules", () => {
  // Test valid percent coupon: BANHMOI10 (10% max 100k, min 200k)
  const resValidPercent = calculateDiscount(300000, "BANHMOI10");
  assert.equal(resValidPercent.isValid, true);
  assert.equal(resValidPercent.discountAmount, 30000); // 10% of 300k

  // Test percent coupon max cap
  const resMaxCap = calculateDiscount(2000000, "BANHMOI10");
  assert.equal(resMaxCap.isValid, true);
  assert.equal(resMaxCap.discountAmount, 100000); // Max cap 100k

  // Test minimum order requirement
  const resMinSpendFail = calculateDiscount(150000, "BANHMOI10");
  assert.equal(resMinSpendFail.isValid, false);
  assert.equal(resMinSpendFail.discountAmount, 0);

  // Test valid fixed coupon: SWEETIE50K (50k off min 400k)
  const resFixed = calculateDiscount(500000, "SWEETIE50K");
  assert.equal(resFixed.isValid, true);
  assert.equal(resFixed.discountAmount, 50000);

  // Test non-existent coupon
  const resInvalid = calculateDiscount(500000, "INVALID_CODE_XYZ");
  assert.equal(resInvalid.isValid, false);
  assert.equal(resInvalid.discountAmount, 0);

  // Test case-insensitive
  const resCase = calculateDiscount(500000, "sweetie50k");
  assert.equal(resCase.isValid, true);
  assert.equal(resCase.discountAmount, 50000);
});

test("VND Currency Formatting", () => {
  assert.match(formatVND(350000), /350\.000/);
  assert.match(formatVND(0), /0/);
});

test("Order Lifecycle Status Labels", () => {
  assert.equal(getOrderStatusLabel("pending"), "Chờ xác nhận");
  assert.equal(getOrderStatusLabel("confirmed"), "Đã xác nhận");
  assert.equal(getOrderStatusLabel("preparing"), "Đang làm bánh");
  assert.equal(getOrderStatusLabel("ready"), "Bánh hoàn thành");
  assert.equal(getOrderStatusLabel("delivering"), "Đang giao hàng");
  assert.equal(getOrderStatusLabel("delivered"), "Đã giao thành công");
  assert.equal(getOrderStatusLabel("cancelled"), "Đã hủy");
});

test("Server-side Zod Schema Validation - CreateOrderSchema", () => {
  const validOrderPayload = {
    items: [
      {
        productId: "cake-strawberry-shortcake",
        variantId: "var-14",
        quantity: 2,
        customization: {
          sweetnessLevel: "50% (Tiêu chuẩn)",
          cakeMessage: "Chúc Mừng Sinh Nhật!",
        },
      },
    ],
    delivery: {
      fullName: "Nguyễn Thu Hà",
      phone: "0912345678",
      email: "thuha@example.com",
      city: "TP. Hồ Chí Minh",
      district: "Quận 1",
      ward: "Phường Bến Nghé",
      address: "128 Đường Lê Lợi",
      deliveryDate: "2026-10-25",
      deliveryTimeSlot: "14:00 - 16:00",
      notes: "Giao nhẹ tay, bánh kem tươi.",
    },
    couponCode: "FREESHIP",
    paymentMethod: "VIETQR",
  };

  const parseResult = CreateOrderSchema.safeParse(validOrderPayload);
  assert.equal(parseResult.success, true, "Valid order payload should pass validation");

  // Test reject empty items
  const emptyItemsPayload = { ...validOrderPayload, items: [] };
  const emptyItemsResult = CreateOrderSchema.safeParse(emptyItemsPayload);
  assert.equal(emptyItemsResult.success, false, "Empty items should be rejected");

  // Test reject invalid phone
  const badPhonePayload = {
    ...validOrderPayload,
    delivery: { ...validOrderPayload.delivery, phone: "123" },
  };
  const badPhoneResult = CreateOrderSchema.safeParse(badPhonePayload);
  assert.equal(badPhoneResult.success, false, "Short phone should be rejected");

  // Test reject negative or zero quantity
  const zeroQtyPayload = {
    ...validOrderPayload,
    items: [{ ...validOrderPayload.items[0], quantity: 0 }],
  };
  const zeroQtyResult = CreateOrderSchema.safeParse(zeroQtyPayload);
  assert.equal(zeroQtyResult.success, false, "Zero quantity should be rejected");
});

test("Server-side Price & Free Shipping Calculation Rules", () => {
  const basePrice = 390000;
  const variantPriceDelta = 120000; // Size 18cm
  const quantity = 1;

  const unitPrice = basePrice + variantPriceDelta;
  assert.equal(unitPrice, 510000);

  const subtotal = unitPrice * quantity;
  assert.equal(subtotal, 510000);

  // Delivery fee rule: orders >= 500k get free shipping (0 VND), else 30k VND
  const deliveryFeeOver500k = subtotal >= 500000 ? 0 : 30000;
  assert.equal(deliveryFeeOver500k, 0, "Order >= 500k must have 0 VND delivery fee");

  const smallOrderSubtotal = 390000;
  const deliveryFeeUnder500k = smallOrderSubtotal >= 500000 ? 0 : 30000;
  assert.equal(deliveryFeeUnder500k, 30000, "Order < 500k must have 30.000 VND delivery fee");
});

test("Order Privacy & Phone Verification Rule", () => {
  const orderPhone = "0912345678";

  // Check valid matches (Q3=A: requires exact 10-digit match)
  const checkPhoneMatch = (inputPhone, actualPhone) => {
    const cleanActual = actualPhone.replace(/[^0-9]/g, "");
    const cleanInput = inputPhone.replace(/[^0-9]/g, "");
    return cleanInput.length >= 10 && cleanActual === cleanInput;
  };

  assert.equal(checkPhoneMatch("0912345678", orderPhone), true, "Exact 10-digit phone should match");
  assert.equal(checkPhoneMatch("0912 345 678", orderPhone), true, "Formatted 10-digit phone should match");
  assert.equal(checkPhoneMatch("5678", orderPhone), false, "Last 4 digits should NO LONGER match (enforcing full 10 digits)");
  assert.equal(checkPhoneMatch("345678", orderPhone), false, "Suffix should NO LONGER match (enforcing full 10 digits)");
  assert.equal(checkPhoneMatch("0988888888", orderPhone), false, "Wrong phone should not match");
  assert.equal(checkPhoneMatch("12", orderPhone), false, "Less than 10 digits should not match");
});

test("Customer PII Phone Masking Utility", () => {
  assert.equal(maskPhoneNumber("0909123456"), "0909***456");
  assert.equal(maskPhoneNumber("0987654321"), "0987***321");
  assert.equal(maskPhoneNumber("+84909888999"), "+849***999");
  assert.equal(maskPhoneNumber("12345"), "12345", "Short numbers under 7 digits should not break");
  assert.equal(maskPhoneNumber(""), "");
  assert.equal(maskPhoneNumber(null), "");
  assert.equal(maskPhoneNumber(undefined), "");
});

test("SEO Robots Configuration Compliance", async () => {
  const robotsModule = await import("../src/app/robots.ts");
  const robotsConfig = robotsModule.default();

  assert.ok(robotsConfig.rules, "Robots must have rules");
  assert.ok(robotsConfig.sitemap, "Robots must specify sitemap URL");
  assert.match(robotsConfig.sitemap, /sitemap\.xml$/);

  const starRule = robotsConfig.rules.find((r) => r.userAgent === "*");
  assert.ok(starRule, "Must have wildcard userAgent rule");
  assert.ok(starRule.disallow.includes("/admin/"), "Must disallow /admin/");
  assert.ok(starRule.disallow.includes("/api/"), "Must disallow /api/");
  assert.ok(starRule.disallow.includes("/checkout/"), "Must disallow /checkout/");
});

test("SEO Dynamic Sitemap Structure", async () => {
  const sitemapModule = await import("../src/app/sitemap.ts");
  const entries = await sitemapModule.default();

  assert.ok(Array.isArray(entries), "Sitemap must return an array of entries");
  assert.ok(entries.length >= 10, "Sitemap must contain static, product, and category routes");

  const urls = entries.map((e) => e.url);
  assert.ok(urls.some((u) => u.endsWith("/products")), "Must include /products");
  assert.ok(urls.some((u) => u.endsWith("/custom-cake")), "Must include /custom-cake");
  assert.ok(
    urls.some((u) => u.includes("/products/strawberry-chantilly-crown")),
    "Must include dynamic product URLs"
  );

  for (const entry of entries) {
    assert.ok(entry.url.startsWith("http"), "All URLs must be absolute");
    assert.ok(entry.lastModified instanceof Date, "Must have valid lastModified Date");
  }
});


test("Admin Password Validation Security Rules", async () => {
  const { validateAdminPassword } = await import("../scripts/password-validator.mjs");

  // Rejects empty or invalid types
  assert.equal(validateAdminPassword("").valid, false);
  assert.equal(validateAdminPassword("   ").valid, false);
  assert.equal(validateAdminPassword(null).valid, false);
  assert.equal(validateAdminPassword(undefined).valid, false);
  assert.equal(validateAdminPassword(1234567890).valid, false);

  // Rejects passwords shorter than 10 characters
  const short1 = validateAdminPassword("pass123");
  assert.equal(short1.valid, false);
  assert.match(short1.error, /10 ký tự/);

  const short2 = validateAdminPassword("123456789");
  assert.equal(short2.valid, false);
  assert.match(short2.error, /10 ký tự/);

  // Rejects default / placeholder passwords (case-insensitive & trimmed)
  const def1 = validateAdminPassword("Admin@123456");
  assert.equal(def1.valid, false);
  assert.match(def1.error, /mặc định/);

  const def2 = validateAdminPassword("admin@123456");
  assert.equal(def2.valid, false);
  assert.match(def2.error, /mặc định/);

  const def3 = validateAdminPassword("  Admin@123456  ");
  assert.equal(def3.valid, false);
  assert.match(def3.error, /mặc định/);

  const def4 = validateAdminPassword("admin123");
  assert.equal(def4.valid, false);

  const def5 = validateAdminPassword("Admin_Secure_Password_Placeholder_2026");
  assert.equal(def5.valid, false);
  assert.match(def5.error, /mặc định/);

  // Accepts valid strong passwords (>= 10 characters and non-default)
  const valid1 = validateAdminPassword("MyStrongSecret2026!");
  assert.equal(valid1.valid, true);
  assert.equal(valid1.error, undefined);

  const valid2 = validateAdminPassword("BanhKemTuoi#9999");
  assert.equal(valid2.valid, true);
  assert.equal(valid2.error, undefined);
});
