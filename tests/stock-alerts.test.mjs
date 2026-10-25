import test from "node:test";
import assert from "node:assert/strict";
import {
  LOW_STOCK_THRESHOLD,
  getLowStockProducts,
} from "../src/lib/stock-alerts.ts";

test("Low Stock Alerts - Threshold constant is 5", () => {
  assert.strictEqual(LOW_STOCK_THRESHOLD, 5);
});

test("Low Stock Alerts - Boundary conditions 0, 1, 5, 6", () => {
  const products = [
    {
      id: "p0",
      name: "Bánh Hết Hàng",
      slug: "banh-het-hang",
      stock: 0,
      basePrice: 100000,
      isActive: true,
      images: ["/img0.jpg"],
    },
    {
      id: "p1",
      name: "Bánh Còn 1",
      slug: "banh-con-1",
      stock: 1,
      basePrice: 150000,
      isActive: true,
      images: ["/img1.jpg"],
    },
    {
      id: "p5",
      name: "Bánh Đúng Ngưỡng 5",
      slug: "banh-dung-nguong-5",
      stock: 5,
      basePrice: 200000,
      isActive: true,
      images: ["/img5.jpg"],
    },
    {
      id: "p6",
      name: "Bánh Vượt Ngưỡng 6",
      slug: "banh-vuot-nguong-6",
      stock: 6,
      basePrice: 250000,
      isActive: true,
      images: ["/img6.jpg"],
    },
  ];

  const results = getLowStockProducts(products);

  // Must include p0, p1, p5 and EXCLUDE p6
  assert.strictEqual(results.length, 3);
  assert.ok(results.some((r) => r.id === "p0"));
  assert.ok(results.some((r) => r.id === "p1"));
  assert.ok(results.some((r) => r.id === "p5"));
  assert.ok(!results.some((r) => r.id === "p6"), "Product with stock=6 must be excluded");

  // Verify labels
  const item0 = results.find((r) => r.id === "p0");
  assert.strictEqual(item0.statusLabel, "Hết hàng");
  assert.strictEqual(item0.isOutOfStock, true);

  const item1 = results.find((r) => r.id === "p1");
  assert.strictEqual(item1.statusLabel, "Sắp hết");
  assert.strictEqual(item1.isOutOfStock, false);

  const item5 = results.find((r) => r.id === "p5");
  assert.strictEqual(item5.statusLabel, "Sắp hết");
  assert.strictEqual(item5.isOutOfStock, false);
});

test("Low Stock Alerts - Inactive and archived products are strictly excluded", () => {
  const products = [
    {
      id: "p-inactive-0",
      name: "Bánh Đã Ngừng Bán (Stock 0)",
      slug: "banh-ngung-ban-0",
      stock: 0,
      isActive: false, // inactive
    },
    {
      id: "p-inactive-2",
      name: "Bánh Đã Ngừng Bán (Stock 2)",
      slug: "banh-ngung-ban-2",
      stock: 2,
      isActive: false, // inactive
    },
    {
      id: "p-active-2",
      name: "Bánh Đang Bán (Stock 2)",
      slug: "banh-dang-ban-2",
      stock: 2,
      isActive: true,
    },
    {
      id: "p-default-active-3",
      name: "Bánh Mặc Định Active (Stock 3)",
      slug: "banh-mac-dinh-3",
      stock: 3,
      // isActive undefined defaults to active
    },
  ];

  const results = getLowStockProducts(products);

  assert.strictEqual(results.length, 2);
  assert.ok(!results.some((r) => r.id === "p-inactive-0"));
  assert.ok(!results.some((r) => r.id === "p-inactive-2"));
  assert.ok(results.some((r) => r.id === "p-active-2"));
  assert.ok(results.some((r) => r.id === "p-default-active-3"));
});

test("Low Stock Alerts - Results are sorted in ascending order of stock (0 first)", () => {
  const products = [
    { id: "p4", name: "Bánh 4", stock: 4, isActive: true },
    { id: "p0", name: "Bánh 0", stock: 0, isActive: true },
    { id: "p5", name: "Bánh 5", stock: 5, isActive: true },
    { id: "p1", name: "Bánh 1", stock: 1, isActive: true },
    { id: "p2", name: "Bánh 2", stock: 2, isActive: true },
  ];

  const results = getLowStockProducts(products);

  assert.strictEqual(results.length, 5);
  const stockOrder = results.map((r) => r.stock);
  assert.deepStrictEqual(stockOrder, [0, 1, 2, 4, 5]);
});

test("Low Stock Alerts - Custom threshold support", () => {
  const products = [
    { id: "p1", name: "Bánh 1", stock: 1, isActive: true },
    { id: "p3", name: "Bánh 3", stock: 3, isActive: true },
    { id: "p5", name: "Bánh 5", stock: 5, isActive: true },
  ];

  // With custom threshold = 2, only p1 (stock <= 2) should be included
  const results = getLowStockProducts(products, 2);
  assert.strictEqual(results.length, 1);
  assert.strictEqual(results[0].id, "p1");
});

test("Low Stock Alerts - Handles empty and abnormal inputs gracefully", () => {
  assert.deepStrictEqual(getLowStockProducts([]), []);
  assert.deepStrictEqual(getLowStockProducts(null), []);
  assert.deepStrictEqual(getLowStockProducts(undefined), []);
});
