/**
 * Sweetie Cake - Admin Analytics & Revenue Metrics Engine
 * 
 * Invariants:
 * 1. Revenue ONLY counts orders with paymentStatus === "PAID" (or "paid").
 * 2. Orders with status === "CANCELLED" or paymentStatus === "REFUNDED" are strictly excluded from revenue.
 * 3. UNPAID orders (even if confirmed or preparing) do NOT count towards revenue.
 * 4. Timezone boundaries are calculated in "Asia/Ho_Chi_Minh" (UTC+7).
 * 5. Top selling pastries are calculated from OrderItem snapshots in non-cancelled orders.
 */

export interface MetricOrder {
  id: string;
  createdAt: string | Date;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  items?: Array<{
    productId?: string;
    productName: string;
    quantity: number;
    unitPrice?: number;
    totalPrice?: number;
  }>;
}

export interface DailyRevenuePoint {
  dateKey: string;      // "YYYY-MM-DD"
  displayDate: string;  // "DD/MM"
  revenue: number;
  orderCount: number;
}

export interface RevenueComparison {
  currentRevenue: number;
  previousRevenue: number;
  percentageChange: number | null;
  label: string;
  isPositive: boolean;
}

export interface TopProductMetric {
  productName: string;
  quantity: number;
  totalRevenue: number;
}

/**
 * Format a Date or ISO string into YYYY-MM-DD in Asia/Ho_Chi_Minh timezone
 */
export function getVietnamDateKey(dateInput: string | Date): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(d.getTime())) return "";

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(d); // Returns "YYYY-MM-DD"
}

/**
 * Format date for chart axis label (e.g. "25/10") in Asia/Ho_Chi_Minh
 */
export function formatDisplayDate(dateKey: string): string {
  const parts = dateKey.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`;
  }
  return dateKey;
}

/**
 * Check if an order is valid for revenue calculation:
 * - paymentStatus must be strictly "PAID" (not "UNPAID", not "REFUNDED")
 * - status must not be "CANCELLED"
 */
export function isOrderPaidForRevenue(order: MetricOrder): boolean {
  const pStatus = (order.paymentStatus || "").toUpperCase();
  const oStatus = (order.status || "").toUpperCase();

  if (pStatus !== "PAID") return false;
  if (oStatus === "CANCELLED") return false;

  return true;
}

/**
 * Calculate total all-time revenue strictly from PAID and non-cancelled orders
 */
export function calculateTotalRevenue(orders: MetricOrder[]): number {
  if (!Array.isArray(orders) || orders.length === 0) return 0;

  return orders.reduce((sum, order) => {
    if (isOrderPaidForRevenue(order)) {
      const amount = Number(order.totalAmount);
      return sum + (isNaN(amount) ? 0 : amount);
    }
    return sum;
  }, 0);
}

/**
 * Generate daily revenue series for the last N days ending at referenceDate
 */
export function calculateDailyRevenueSeries(
  orders: MetricOrder[],
  periodDays: number = 7,
  referenceDateInput: Date | string = new Date()
): DailyRevenuePoint[] {
  const refDate =
    typeof referenceDateInput === "string"
      ? new Date(referenceDateInput)
      : referenceDateInput;

  // Build the list of target date keys in Vietnam timezone
  const points: DailyRevenuePoint[] = [];
  const buckets: Record<string, { revenue: number; orderCount: number }> = {};

  // For the last `periodDays` days
  for (let i = periodDays - 1; i >= 0; i--) {
    const d = new Date(refDate);
    d.setDate(d.getDate() - i);
    const dateKey = getVietnamDateKey(d);
    if (!buckets[dateKey]) {
      buckets[dateKey] = { revenue: 0, orderCount: 0 };
    }
  }

  // Populate data
  if (Array.isArray(orders)) {
    for (const order of orders) {
      const oDateKey = getVietnamDateKey(order.createdAt);
      if (buckets[oDateKey]) {
        // Track non-cancelled orders count
        const oStatus = (order.status || "").toUpperCase();
        if (oStatus !== "CANCELLED") {
          buckets[oDateKey].orderCount += 1;
        }

        // Track revenue if paid
        if (isOrderPaidForRevenue(order)) {
          const amount = Number(order.totalAmount);
          buckets[oDateKey].revenue += isNaN(amount) ? 0 : amount;
        }
      }
    }
  }

  // Convert to sorted array
  const sortedKeys = Object.keys(buckets).sort();
  for (const k of sortedKeys) {
    points.push({
      dateKey: k,
      displayDate: formatDisplayDate(k),
      revenue: buckets[k].revenue,
      orderCount: buckets[k].orderCount,
    });
  }

  return points;
}

/**
 * Compare revenue between current period and previous period
 * e.g. last 7 days vs the 7 days prior
 */
export function calculateRevenueComparison(
  orders: MetricOrder[],
  periodDays: number = 7,
  referenceDateInput: Date | string = new Date()
): RevenueComparison {
  if (!Array.isArray(orders) || orders.length === 0) {
    return {
      currentRevenue: 0,
      previousRevenue: 0,
      percentageChange: 0,
      label: "Chưa có dữ liệu kỳ trước",
      isPositive: true,
    };
  }

  const refDate =
    typeof referenceDateInput === "string"
      ? new Date(referenceDateInput)
      : referenceDateInput;

  // Date range keys
  const currentKeys = new Set<string>();
  const previousKeys = new Set<string>();

  for (let i = 0; i < periodDays; i++) {
    const dCurr = new Date(refDate);
    dCurr.setDate(dCurr.getDate() - i);
    currentKeys.add(getVietnamDateKey(dCurr));

    const dPrev = new Date(refDate);
    dPrev.setDate(dPrev.getDate() - (i + periodDays));
    previousKeys.add(getVietnamDateKey(dPrev));
  }

  let currentRev = 0;
  let previousRev = 0;

  for (const o of orders) {
    if (!isOrderPaidForRevenue(o)) continue;
    const amount = Number(o.totalAmount) || 0;
    const k = getVietnamDateKey(o.createdAt);
    if (currentKeys.has(k)) {
      currentRev += amount;
    } else if (previousKeys.has(k)) {
      previousRev += amount;
    }
  }

  if (previousRev === 0) {
    if (currentRev > 0) {
      return {
        currentRevenue: currentRev,
        previousRevenue: 0,
        percentageChange: 100,
        label: "+100% so với kỳ trước",
        isPositive: true,
      };
    }
    return {
      currentRevenue: 0,
      previousRevenue: 0,
      percentageChange: 0,
      label: "Chưa có phát sinh doanh thu",
      isPositive: true,
    };
  }

  const diff = currentRev - previousRev;
  const pct = Math.round((diff / previousRev) * 1000) / 10; // e.g. 15.5
  const isPos = pct >= 0;
  const sign = isPos ? "+" : "";

  return {
    currentRevenue: currentRev,
    previousRevenue: previousRev,
    percentageChange: pct,
    label: `${sign}${pct}% so với ${periodDays} ngày trước`,
    isPositive: isPos,
  };
}

/**
 * Breakdown of orders count by status
 */
export function calculateOrderStatusCounts(
  orders: MetricOrder[]
): Record<string, number> {
  const counts: Record<string, number> = {
    pending: 0,
    confirmed: 0,
    preparing: 0,
    ready: 0,
    delivering: 0,
    delivered: 0,
    cancelled: 0,
  };

  if (!Array.isArray(orders)) return counts;

  for (const o of orders) {
    const st = (o.status || "").toLowerCase();
    if (typeof counts[st] === "number") {
      counts[st] += 1;
    } else {
      counts[st] = 1;
    }
  }

  return counts;
}

/**
 * Extract Top N best-selling products from OrderItem snapshots in non-cancelled orders
 */
export function calculateTopSellingProducts(
  orders: MetricOrder[],
  limit: number = 5
): TopProductMetric[] {
  if (!Array.isArray(orders) || orders.length === 0) return [];

  const map: Record<string, { quantity: number; revenue: number }> = {};

  for (const order of orders) {
    const oStatus = (order.status || "").toUpperCase();
    if (oStatus === "CANCELLED") continue; // Exclude cancelled orders from pastry sales count

    if (Array.isArray(order.items)) {
      for (const item of order.items) {
        const name = (item.productName || "Bánh ngọt").trim();
        const qty = Number(item.quantity) || 0;
        const total = Number(item.totalPrice) || 0;

        if (!map[name]) {
          map[name] = { quantity: 0, revenue: 0 };
        }
        map[name].quantity += qty;
        map[name].revenue += total;
      }
    }
  }

  const results: TopProductMetric[] = Object.keys(map).map((name) => ({
    productName: name,
    quantity: map[name].quantity,
    totalRevenue: map[name].revenue,
  }));

  // Sort descending by quantity sold, tie-break by revenue
  results.sort((a, b) => {
    if (b.quantity !== a.quantity) {
      return b.quantity - a.quantity;
    }
    return b.totalRevenue - a.totalRevenue;
  });

  return results.slice(0, limit);
}
