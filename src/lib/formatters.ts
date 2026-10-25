import { OrderStatus, PaymentStatus } from "./types";

/**
 * Format a number to Vietnamese đồng currency string: e.g. "350.000 ₫"
 */
export function formatVND(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return "0 ₫";
  }
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  })
    .format(amount)
    .replace("VND", "₫");
}

/**
 * Format date string to Vietnamese localized date format
 */
export function formatDate(dateInput: string | Date): string {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTime(dateInput: string | Date): string {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Translate order status to Vietnamese human-readable text
 */
export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case "pending":
      return "Chờ xác nhận";
    case "confirmed":
      return "Đã xác nhận";
    case "preparing":
      return "Đang làm bánh";
    case "ready":
      return "Bánh hoàn thành";
    case "delivering":
      return "Đang giao hàng";
    case "delivered":
      return "Đã giao thành công";
    case "cancelled":
      return "Đã hủy";
    default:
      return status;
  }
}

/**
 * Get CSS badge classes for order status
 */
export function getOrderStatusBadge(status: OrderStatus): {
  bg: string;
  text: string;
  border: string;
} {
  switch (status) {
    case "pending":
      return {
        bg: "bg-amber-50",
        text: "text-amber-800",
        border: "border-amber-200",
      };
    case "confirmed":
      return {
        bg: "bg-blue-50",
        text: "text-blue-800",
        border: "border-blue-200",
      };
    case "preparing":
      return {
        bg: "bg-purple-50",
        text: "text-purple-800",
        border: "border-purple-200",
      };
    case "ready":
      return {
        bg: "bg-indigo-50",
        text: "text-indigo-800",
        border: "border-indigo-200",
      };
    case "delivering":
      return {
        bg: "bg-cyan-50",
        text: "text-cyan-800",
        border: "border-cyan-200",
      };
    case "delivered":
      return {
        bg: "bg-emerald-50",
        text: "text-emerald-800",
        border: "border-emerald-200",
      };
    case "cancelled":
      return {
        bg: "bg-rose-50",
        text: "text-rose-800",
        border: "border-rose-200",
      };
    default:
      return {
        bg: "bg-stone-50",
        text: "text-stone-800",
        border: "border-stone-200",
      };
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case "unpaid":
      return "Chưa thanh toán";
    case "paid":
      return "Đã thanh toán";
    case "refunded":
      return "Đã hoàn tiền";
    default:
      return status;
  }
}

export function getPaymentMethodLabel(method?: string | null): string {
  if (!method) return "Khác";
  const m = method.toLowerCase();
  switch (m) {
    case "vietqr":
      return "Chuyển khoản VietQR";
    case "cod":
      return "Tiền mặt (COD)";
    case "card":
    case "card_e_wallet":
      return "Thẻ ngân hàng";
    default:
      return method;
  }
}

/**
 * Mask phone number for customer privacy (e.g., "0909123456" -> "0909***456")
 */
export function maskPhoneNumber(phone?: string | null): string {
  if (!phone) return "";
  const cleaned = phone.trim();
  if (cleaned.length < 7) return cleaned;
  const start = cleaned.slice(0, 4);
  const end = cleaned.slice(-3);
  return `${start}***${end}`;
}

/**
 * Convert Vietnamese text with diacritics into a clean, SEO-friendly URL slug
 * e.g. "Bánh kem DVTS" -> "banh-kem-dvts"
 */
export function slugifyVietnamese(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

