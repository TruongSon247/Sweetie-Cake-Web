import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateTotalRevenue,
  calculateDailyRevenueSeries,
  calculateRevenueComparison,
  calculateOrderStatusCounts,
  calculateTopSellingProducts,
  getVietnamDateKey,
  isOrderPaidForRevenue,
} from "../src/lib/admin-metrics.ts";

test.describe("Admin Metrics & Revenue Engine (B1)", () => {
  test("TC-METRICS-01: Total revenue strictly includes PAID orders and excludes UNPAID, CANCELLED, and REFUNDED", () => {
    const orders = [
      {
        id: "ORD-01",
        createdAt: "2026-10-25T10:00:00Z",
        status: "CONFIRMED",
        paymentStatus: "PAID",
        totalAmount: 500000,
      },
      {
        id: "ORD-02",
        createdAt: "2026-10-25T11:00:00Z",
        status: "PENDING",
        paymentStatus: "UNPAID", // Unpaid must be excluded!
        totalAmount: 350000,
      },
      {
        id: "ORD-03",
        createdAt: "2026-10-25T12:00:00Z",
        status: "CANCELLED", // Cancelled must be excluded even if marked paid!
        paymentStatus: "PAID",
        totalAmount: 420000,
      },
      {
        id: "ORD-04",
        createdAt: "2026-10-25T13:00:00Z",
        status: "DELIVERED",
        paymentStatus: "REFUNDED", // Refunded must be excluded!
        totalAmount: 600000,
      },
      {
        id: "ORD-05",
        createdAt: "2026-10-25T14:00:00Z",
        status: "delivered", // Lowercase test
        paymentStatus: "paid",
        totalAmount: 280000,
      },
    ];

    // Only ORD-01 (500,000) and ORD-05 (280,000) count = 780,000
    const total = calculateTotalRevenue(orders);
    assert.equal(total, 780000, "Revenue must be exactly 780,000 VND");

    // Empty list returns 0
    assert.equal(calculateTotalRevenue([]), 0, "Empty orders list must return 0");
  });

  test("TC-METRICS-02: Date boundary calculation respects Asia/Ho_Chi_Minh (UTC+7)", () => {
    // 2026-10-25T16:59:59.000Z in UTC is 23:59:59 on Oct 25 in VN
    const lateNightVN = "2026-10-25T16:59:59.000Z";
    assert.equal(getVietnamDateKey(lateNightVN), "2026-10-25");

    // 2026-10-25T17:00:01.000Z in UTC is 00:00:01 on Oct 26 in VN (+7h)
    const earlyMorningVN = "2026-10-25T17:00:01.000Z";
    assert.equal(getVietnamDateKey(earlyMorningVN), "2026-10-26");
  });

  test("TC-METRICS-03: Daily revenue series generates contiguous days with 0 fill for inactive days", () => {
    // Reference date: 2026-10-25 in Vietnam
    const refDate = new Date("2026-10-25T05:00:00Z");

    const orders = [
      {
        id: "ORD-TODAY",
        createdAt: "2026-10-25T02:00:00Z", // 2026-10-25 in VN
        status: "CONFIRMED",
        paymentStatus: "PAID",
        totalAmount: 390000,
      },
      {
        id: "ORD-YESTERDAY",
        createdAt: "2026-10-24T03:00:00Z", // 2026-10-24 in VN
        status: "DELIVERED",
        paymentStatus: "PAID",
        totalAmount: 510000,
      },
    ];

    const series7 = calculateDailyRevenueSeries(orders, 7, refDate);
    assert.equal(series7.length, 7, "Must contain exactly 7 points");

    // The last point must be 2026-10-25
    const lastPoint = series7[6];
    assert.equal(lastPoint.dateKey, "2026-10-25");
    assert.equal(lastPoint.revenue, 390000);
    assert.equal(lastPoint.orderCount, 1);

    // The second to last point must be 2026-10-24
    const prevPoint = series7[5];
    assert.equal(prevPoint.dateKey, "2026-10-24");
    assert.equal(prevPoint.revenue, 510000);
    assert.equal(prevPoint.orderCount, 1);

    // The 5 days before that must be 0
    for (let i = 0; i < 5; i++) {
      assert.equal(series7[i].revenue, 0, `Day ${series7[i].dateKey} revenue must be 0`);
      assert.equal(series7[i].orderCount, 0, `Day ${series7[i].dateKey} count must be 0`);
    }
  });

  test("TC-METRICS-04: Revenue comparison produces genuine percentage change without hardcoding", () => {
    const refDate = new Date("2026-10-25T05:00:00Z");

    const orders = [
      // Current 7 days: 2026-10-25
      {
        id: "ORD-C1",
        createdAt: "2026-10-25T02:00:00Z",
        status: "CONFIRMED",
        paymentStatus: "PAID",
        totalAmount: 600000,
      },
      // Previous 7 days: 2026-10-15 (between 8 and 14 days ago)
      {
        id: "ORD-P1",
        createdAt: "2026-10-15T02:00:00Z",
        status: "DELIVERED",
        paymentStatus: "PAID",
        totalAmount: 400000,
      },
    ];

    // Current: 600,000, Prev: 400,000 -> Diff +200,000 (+50%)
    const comparison = calculateRevenueComparison(orders, 7, refDate);
    assert.equal(comparison.currentRevenue, 600000);
    assert.equal(comparison.previousRevenue, 400000);
    assert.equal(comparison.percentageChange, 50);
    assert.equal(comparison.isPositive, true);
    assert.match(comparison.label, /\+50%/);
    assert.doesNotMatch(comparison.label, /\+18\.4%/, "Must NOT be hardcoded +18.4%!");
  });

  test("TC-METRICS-05: Top 5 selling pastries aggregates OrderItems and excludes cancelled orders", () => {
    const orders = [
      {
        id: "ORD-01",
        createdAt: "2026-10-20T10:00:00Z",
        status: "DELIVERED",
        paymentStatus: "PAID",
        totalAmount: 1000000,
        items: [
          { productName: "Strawberry Chantilly Crown", quantity: 3, totalPrice: 1170000 },
          { productName: "Valrhona Chocolate Symphony", quantity: 1, totalPrice: 420000 },
        ],
      },
      {
        id: "ORD-02",
        createdAt: "2026-10-21T10:00:00Z",
        status: "CANCELLED", // Must NOT count!
        paymentStatus: "UNPAID",
        totalAmount: 500000,
        items: [
          { productName: "Uji Matcha Zen", quantity: 10, totalPrice: 3800000 },
        ],
      },
      {
        id: "ORD-03",
        createdAt: "2026-10-22T10:00:00Z",
        status: "PREPARING",
        paymentStatus: "PAID",
        totalAmount: 800000,
        items: [
          { productName: "Strawberry Chantilly Crown", quantity: 2, totalPrice: 780000 },
          { productName: "Uji Matcha Zen", quantity: 1, totalPrice: 380000 },
        ],
      },
    ];

    const top = calculateTopSellingProducts(orders, 5);
    // Strawberry Chantilly: 3 + 2 = 5
    // Valrhona: 1
    // Uji Matcha: 1 (cancelled 10 excluded)
    assert.equal(top.length, 3);
    assert.equal(top[0].productName, "Strawberry Chantilly Crown");
    assert.equal(top[0].quantity, 5);
    assert.equal(top[1].productName, "Valrhona Chocolate Symphony");
    assert.equal(top[1].quantity, 1);
    assert.equal(top[2].productName, "Uji Matcha Zen");
    assert.equal(top[2].quantity, 1);
  });
});
