import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateTotalRevenue,
  calculateDailyRevenueSeries,
  calculateMonthlyRevenueSeries,
  getAvailableRevenueYears,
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

  test("TC-METRICS-06: Monthly revenue series returns 12 months (T1..T12), respects UTC+7 month/year boundaries, and filters invalid/other-year orders", () => {
    // Empty list returns 12 months with 0 revenue and 0 orderCount
    const emptySeries = calculateMonthlyRevenueSeries([], 2026);
    assert.equal(emptySeries.length, 12, "Empty orders must still return 12 months");
    for (let i = 0; i < 12; i++) {
      assert.equal(emptySeries[i].month, i + 1);
      assert.equal(emptySeries[i].displayMonth, `T${i + 1}`);
      assert.equal(emptySeries[i].monthKey, `2026-${String(i + 1).padStart(2, "0")}`);
      assert.equal(emptySeries[i].revenue, 0);
      assert.equal(emptySeries[i].orderCount, 0);
    }

    const orders = [
      // 2026-01-31T18:00:00Z = 2026-02-01 01:00:00 (UTC+7) -> belongs to T2/2026
      {
        id: "ORD-JAN-UTC-FEB-VN",
        createdAt: "2026-01-31T18:00:00Z",
        status: "CONFIRMED",
        paymentStatus: "PAID",
        totalAmount: 450000,
      },
      // 2025-12-31T18:00:00Z = 2026-01-01 01:00:00 (UTC+7) -> belongs to T1/2026
      {
        id: "ORD-DEC2025-UTC-JAN2026-VN",
        createdAt: "2025-12-31T18:00:00Z",
        status: "DELIVERED",
        paymentStatus: "PAID",
        totalAmount: 300000,
      },
      // Same month T2/2026 but UNPAID -> excluded from revenue, counted in orderCount
      {
        id: "ORD-UNPAID",
        createdAt: "2026-02-10T10:00:00Z",
        status: "PENDING",
        paymentStatus: "UNPAID",
        totalAmount: 200000,
      },
      // Same month T2/2026 but CANCELLED & PAID -> excluded from both revenue and orderCount
      {
        id: "ORD-CANCELLED",
        createdAt: "2026-02-12T10:00:00Z",
        status: "CANCELLED",
        paymentStatus: "PAID",
        totalAmount: 500000,
      },
      // Same month T2/2026 but REFUNDED -> excluded from revenue, counted in orderCount (non-cancelled)
      {
        id: "ORD-REFUNDED",
        createdAt: "2026-02-15T10:00:00Z",
        status: "DELIVERED",
        paymentStatus: "REFUNDED",
        totalAmount: 600000,
      },
      // Order from 2025 (2025-06-15 in VN) -> must NOT be mixed into 2026
      {
        id: "ORD-2025",
        createdAt: "2025-06-15T10:00:00Z",
        status: "DELIVERED",
        paymentStatus: "PAID",
        totalAmount: 990000,
      },
      // 2026-12-31T18:00:00Z = 2027-01-01 01:00:00 (UTC+7) -> belongs to 2027, NOT 2026
      {
        id: "ORD-2027-VN",
        createdAt: "2026-12-31T18:00:00Z",
        status: "CONFIRMED",
        paymentStatus: "PAID",
        totalAmount: 770000,
      },
    ];

    const series2026 = calculateMonthlyRevenueSeries(orders, 2026);
    assert.equal(series2026.length, 12, "Must contain exactly 12 months (T1..T12)");

    // T1: 300,000 from 2025-12-31T18:00:00Z
    assert.equal(series2026[0].displayMonth, "T1");
    assert.equal(series2026[0].monthKey, "2026-01");
    assert.equal(series2026[0].revenue, 300000);
    assert.equal(series2026[0].orderCount, 1);

    // T2: 450,000 (UNPAID, CANCELLED, REFUNDED excluded from revenue); orderCount = 3 (PAID + UNPAID + REFUNDED, CANCELLED excluded)
    assert.equal(series2026[1].displayMonth, "T2");
    assert.equal(series2026[1].monthKey, "2026-02");
    assert.equal(series2026[1].revenue, 450000);
    assert.equal(series2026[1].orderCount, 3);

    // Remaining months T3..T12 must be 0
    for (let i = 2; i < 12; i++) {
      assert.equal(series2026[i].revenue, 0, `${series2026[i].displayMonth} revenue must be 0`);
      assert.equal(series2026[i].orderCount, 0, `${series2026[i].displayMonth} orderCount must be 0`);
    }
  });

  test("TC-METRICS-07: Available revenue years includes reference year and order years sorted newest first", () => {
    const refDate = new Date("2026-05-01T05:00:00Z");
    const orders = [
      {
        id: "ORD-2024",
        createdAt: "2024-03-10T10:00:00Z",
        status: "DELIVERED",
        paymentStatus: "PAID",
        totalAmount: 200000,
      },
      {
        id: "ORD-2025",
        createdAt: "2025-08-20T10:00:00Z",
        status: "DELIVERED",
        paymentStatus: "PAID",
        totalAmount: 300000,
      },
      {
        id: "ORD-2026-VN",
        createdAt: "2025-12-31T18:00:00Z", // 2026-01-01 in VN
        status: "CONFIRMED",
        paymentStatus: "PAID",
        totalAmount: 400000,
      },
    ];

    const years = getAvailableRevenueYears(orders, refDate);
    assert.deepEqual(years, [2026, 2025, 2024]);
    assert.deepEqual(getAvailableRevenueYears([], refDate), [2026]);
  });
});
