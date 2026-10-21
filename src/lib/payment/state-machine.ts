export type OrderStatusUpper =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "DELIVERING"
  | "DELIVERED"
  | "CANCELLED";

export const ALLOWED_TRANSITIONS: Record<OrderStatusUpper, OrderStatusUpper[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"], // Cancel at preparing requires admin
  READY: ["DELIVERING"],
  DELIVERING: ["DELIVERED"],
  DELIVERED: [], // Terminal
  CANCELLED: [], // Terminal
};

/**
 * Validate order status transition
 */
export function canTransitionOrder(
  currentStatus: string,
  targetStatus: string,
  userRole: "CUSTOMER" | "ADMIN" | "SYSTEM" = "ADMIN"
): { allowed: boolean; reason?: string } {
  const from = currentStatus.toUpperCase().trim() as OrderStatusUpper;
  const to = targetStatus.toUpperCase().trim() as OrderStatusUpper;

  if (from === to) {
    return { allowed: true, reason: "Trạng thái không đổi" };
  }

  const allowedNext = ALLOWED_TRANSITIONS[from];
  if (!allowedNext || !allowedNext.includes(to)) {
    return {
      allowed: false,
      reason: `Không thể chuyển trạng thái từ "${from}" sang "${to}". Luồng nghiệp vụ không cho phép.`,
    };
  }

  // Customer cancellation rule: only allowed at PENDING or CONFIRMED
  if (to === "CANCELLED" && userRole === "CUSTOMER") {
    if (from !== "PENDING" && from !== "CONFIRMED") {
      return {
        allowed: false,
        reason: "Bếp đã tiến hành làm bánh tươi. Quý khách vui lòng liên hệ hotline 1900 8888 để được hỗ trợ đặc biệt.",
      };
    }
  }

  return { allowed: true };
}

/**
 * Check if an order can be cancelled by a customer
 */
export function isCancelableByCustomer(status: string): boolean {
  const s = status.toUpperCase().trim();
  return s === "PENDING" || s === "CONFIRMED";
}

/**
 * Get progress percentage (0 - 100) for order status
 */
export function getOrderStatusProgress(status: string): number {
  switch (status.toUpperCase().trim()) {
    case "PENDING":
      return 15;
    case "CONFIRMED":
      return 35;
    case "PREPARING":
      return 60;
    case "READY":
      return 80;
    case "DELIVERING":
      return 95;
    case "DELIVERED":
      return 100;
    case "CANCELLED":
      return 0;
    default:
      return 0;
  }
}
