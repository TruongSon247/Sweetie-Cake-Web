import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateReorderItem,
  buildReorderPlan,
} from "../src/lib/reorder-helper.ts";

// Mock catalog of products
const mockCatalog = [
  {
    id: "prod-strawberry",
    name: "Strawberry Chantilly Crown",
    slug: "strawberry-chantilly-crown",
    basePrice: 390000,
    stock: 10,
    isActive: true,
    variants: [
      { id: "var-16cm", name: "Size 16cm (4-6 người)", priceDelta: 0 },
      { id: "var-20cm", name: "Size 20cm (8-10 người)", priceDelta: 120000 },
    ],
  },
  {
    id: "prod-matcha-inactive",
    name: "Kyoto Uji Matcha Zen",
    slug: "kyoto-uji-matcha-zen",
    basePrice: 420000,
    stock: 15,
    isActive: false, // Inactive product!
    variants: [
      { id: "var-matcha-16", name: "Size 16cm", priceDelta: 0 },
    ],
  },
  {
    id: "prod-wedding-out-of-stock",
    name: "Royal Ivory Floral Celebration",
    slug: "royal-ivory-floral-celebration",
    basePrice: 1850000,
    stock: 0, // Out of stock!
    isActive: true,
    variants: [
      { id: "var-wedding-2t", name: "2 Tầng Cao Cấp", priceDelta: 0 },
    ],
  },
  {
    id: "prod-truffle-low-stock",
    name: "Valrhona Noir Truffle",
    slug: "valrhona-noir-truffle",
    basePrice: 450000,
    stock: 2, // Only 2 in stock
    isActive: true,
    variants: [
      { id: "var-truffle-std", name: "Size Tiêu Chuẩn", priceDelta: 0 },
    ],
  },
];

test("Reorder - Inactive product is strictly skipped with INACTIVE reason", () => {
  const item = {
    productId: "prod-matcha-inactive",
    productName: "Kyoto Uji Matcha Zen",
    variantName: "Size 16cm",
    quantity: 1,
    unitPrice: 420000,
  };

  const res = evaluateReorderItem(item, mockCatalog);
  assert.strictEqual(res.canReorder, false);
  assert.strictEqual(res.skipped?.reason, "INACTIVE");
  assert.ok(res.skipped?.reasonMessage.includes("tạm ngừng kinh doanh"));
});

test("Reorder - Out of stock product is skipped with OUT_OF_STOCK reason", () => {
  // Case A: stock === 0
  const itemZero = {
    productId: "prod-wedding-out-of-stock",
    productName: "Royal Ivory Floral Celebration",
    variantName: "2 Tầng Cao Cấp",
    quantity: 1,
  };
  const resZero = evaluateReorderItem(itemZero, mockCatalog);
  assert.strictEqual(resZero.canReorder, false);
  assert.strictEqual(resZero.skipped?.reason, "OUT_OF_STOCK");
  assert.ok(resZero.skipped?.reasonMessage.includes("hết hàng"));

  // Case B: stock < requested quantity (stock=2, requested=5)
  const itemExcess = {
    productId: "prod-truffle-low-stock",
    productName: "Valrhona Noir Truffle",
    variantName: "Size Tiêu Chuẩn",
    quantity: 5,
  };
  const resExcess = evaluateReorderItem(itemExcess, mockCatalog);
  assert.strictEqual(resExcess.canReorder, false);
  assert.strictEqual(resExcess.skipped?.reason, "OUT_OF_STOCK");
  assert.ok(resExcess.skipped?.reasonMessage.includes("chỉ còn 2 cái"));
});

test("Reorder - Missing or discontinued variant is skipped with VARIANT_NOT_FOUND", () => {
  const itemOldVariant = {
    productId: "prod-strawberry",
    productName: "Strawberry Chantilly Crown",
    variantName: "Size Khổng Lồ 32cm (Đã Bỏ)",
    quantity: 1,
  };

  const res = evaluateReorderItem(itemOldVariant, mockCatalog);
  assert.strictEqual(res.canReorder, false);
  assert.strictEqual(res.skipped?.reason, "VARIANT_NOT_FOUND");
  assert.ok(res.skipped?.reasonMessage.includes("không còn phục vụ"));
});

test("Reorder - Single remaining variant with different name/ID is strictly skipped (no silent fallback)", () => {
  // Product has exactly 1 variant named "Size 24cm (Gia đình)"
  const catalogWithSingleVariant = [
    {
      id: "prod-single-size",
      name: "Chiffon Hoàng Gia",
      slug: "chiffon-hoang-gia",
      basePrice: 300000,
      stock: 5,
      isActive: true,
      variants: [
        { id: "var-24cm-only", name: "Size 24cm (Gia đình)", priceDelta: 50000 },
      ],
    },
  ];

  // Old order requested "Size 16cm (Cá nhân)" -> Must NOT silently select the 24cm variant!
  const itemOldDiffVariant = {
    productId: "prod-single-size",
    productName: "Chiffon Hoàng Gia",
    variantName: "Size 16cm (Cá nhân)",
    quantity: 1,
    customization: {
      selectedVariantId: "var-old-16cm",
    },
  };

  const resDiff = evaluateReorderItem(itemOldDiffVariant, catalogWithSingleVariant);
  assert.strictEqual(resDiff.canReorder, false, "Must skip item when old variant does not match the single variant");
  assert.strictEqual(resDiff.skipped?.reason, "VARIANT_NOT_FOUND");
  assert.ok(resDiff.skipped?.reasonMessage.includes("không còn phục vụ"));

  // Same product, but matching by variant name -> Should succeed
  const itemMatchingByName = {
    productId: "prod-single-size",
    productName: "Chiffon Hoàng Gia",
    variantName: "Size 24cm (Gia đình)",
    quantity: 1,
  };
  const resMatchingByName = evaluateReorderItem(itemMatchingByName, catalogWithSingleVariant);
  assert.strictEqual(resMatchingByName.canReorder, true);
  assert.strictEqual(resMatchingByName.plan?.variant.id, "var-24cm-only");

  // Same product, matching by variant ID -> Should succeed
  const itemMatchingById = {
    productId: "prod-single-size",
    productName: "Chiffon Hoàng Gia",
    quantity: 1,
    customization: {
      selectedVariantId: "var-24cm-only",
    },
  };
  const resMatchingById = evaluateReorderItem(itemMatchingById, catalogWithSingleVariant);
  assert.strictEqual(resMatchingById.canReorder, true);
  assert.strictEqual(resMatchingById.plan?.variant.name, "Size 24cm (Gia đình)");
});

test("Reorder - Recalculates price fresh from current catalog (ignores old snapshot price)", () => {
  const oldSnapshotPrice = 250000; // Old discounted / past price
  const item = {
    productId: "prod-strawberry",
    productName: "Strawberry Chantilly Crown",
    variantName: "Size 20cm (8-10 người)", // delta is +120000, base is 390000 -> 510000
    quantity: 2,
    unitPrice: oldSnapshotPrice,
    customization: {
      selectedVariantId: "var-20cm",
      sweetnessLevel: "30% (Ít ngọt)",
      cakeMessage: "Chúc Mừng Sinh Nhật Mẹ",
    },
  };

  const res = evaluateReorderItem(item, mockCatalog);
  assert.strictEqual(res.canReorder, true);
  assert.ok(res.plan);
  // Current price must be 390000 + 120000 = 510000 VND, NOT 250000!
  assert.strictEqual(res.plan.unitPrice, 510000);
  assert.notStrictEqual(res.plan.unitPrice, oldSnapshotPrice);
  assert.strictEqual(res.plan.customization.sweetnessLevel, "30% (Ít ngọt)");
  assert.strictEqual(res.plan.customization.cakeMessage, "Chúc Mừng Sinh Nhật Mẹ");
});

test("Reorder - buildReorderPlan handles full success, partial success, and full failure", () => {
  // 1. Full success
  const fullOrder = [
    {
      productId: "prod-strawberry",
      productName: "Strawberry Chantilly Crown",
      variantName: "Size 16cm (4-6 người)",
      quantity: 1,
    },
  ];
  const fullRes = buildReorderPlan(fullOrder, mockCatalog);
  assert.strictEqual(fullRes.success, true);
  assert.strictEqual(fullRes.itemsToReorder.length, 1);
  assert.strictEqual(fullRes.skippedItems.length, 0);

  // 2. Partial success (1 valid + 1 inactive)
  const partialOrder = [
    {
      productId: "prod-strawberry",
      productName: "Strawberry Chantilly Crown",
      variantName: "Size 16cm (4-6 người)",
      quantity: 1,
    },
    {
      productId: "prod-matcha-inactive",
      productName: "Kyoto Uji Matcha Zen",
      variantName: "Size 16cm",
      quantity: 1,
    },
  ];
  const partialRes = buildReorderPlan(partialOrder, mockCatalog);
  assert.strictEqual(partialRes.success, true);
  assert.strictEqual(partialRes.itemsToReorder.length, 1);
  assert.strictEqual(partialRes.skippedItems.length, 1);
  assert.ok(partialRes.summaryMessage.includes("1/2 món vào giỏ hàng"));

  // 3. Full failure (all items unavailable)
  const failedOrder = [
    {
      productId: "prod-matcha-inactive",
      productName: "Kyoto Uji Matcha Zen",
      variantName: "Size 16cm",
      quantity: 1,
    },
    {
      productId: "prod-wedding-out-of-stock",
      productName: "Royal Ivory Floral Celebration",
      variantName: "2 Tầng Cao Cấp",
      quantity: 1,
    },
  ];
  const failedRes = buildReorderPlan(failedOrder, mockCatalog);
  assert.strictEqual(failedRes.success, false);
  assert.strictEqual(failedRes.itemsToReorder.length, 0);
  assert.strictEqual(failedRes.skippedItems.length, 2);
  assert.ok(failedRes.summaryMessage.includes("Không thể mua lại"));
});
