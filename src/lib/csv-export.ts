/**
 * Sweetie Cake - CSV Export Utility for Admin Orders
 * 
 * Security & Data Invariants:
 * 1. UTF-8 with BOM (\uFEFF) for native Excel support with Vietnamese diacritics.
 * 2. Formula Injection Defense: Kiểm tra ký tự bắt đầu bằng '=', '+', '-', hoặc '@'
 *    SAU KHI đã bỏ qua khoảng trắng, ký tự điều khiển (tab, CR, LF) và khoảng trắng Unicode
 *    ở đầu ô. Khi phát hiện ký tự nguy hiểm, tiền tố dấu nháy đơn (') được gắn trực tiếp vào
 *    giá trị gốc để ứng dụng bảng tính (Excel/Calc) xử lý chuỗi dưới dạng văn bản thuần.
 * 3. Privacy / PII Defense: không chứa SĐT, email, địa chỉ, ghi chú; có cột tên khách
 *    (order.customer?.fullName || "Khách vãng lai").
 * 4. RFC 4180 Compliance: Double quotes are escaped with double quotes (""), and
 *    fields containing commas, newlines, or quotes are wrapped in double quotes.
 * 5. Strictly exports the currently active filtered set of orders.
 */

import { Order } from "./types";
import {
  getOrderStatusLabel,
  getPaymentStatusLabel,
  getPaymentMethodLabel,
  formatDateTime,
} from "./formatters";

/**
 * Sanitize a single CSV cell value:
 * - Neutralizes formula injection (=, +, -, @)
 * - Escapes double quotes
 * - Wraps in double quotes if it contains commas, quotes, or newlines
 */
export function sanitizeCsvCell(raw: unknown): string {
  if (raw === null || raw === undefined) {
    return "";
  }

  let str = String(raw);

  // Formula injection defense:
  // Skip leading whitespace, control characters, and Unicode spaces (tab, CR, LF, space, NBSP, etc.)
  // then check if the first meaningful character is '=', '+', '-', or '@'.
  // If dangerous, prepend a single quote (') to the ORIGINAL value.
  const hasDangerousFormulaPrefix = /^[\s\x00-\x1f\x7f-\x9f\u00a0\u1680\u2000-\u200b\u2028\u2029\u202f\u205f\u3000\ufeff]*[=+\-@]/.test(str);
  if (hasDangerousFormulaPrefix) {
    str = `'${str}`;
  }

  // RFC 4180 escaping: check if wrapping is needed
  const needsWrapping = /[",\r\n]/.test(str);
  if (needsWrapping) {
    // Replace " with ""
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  }

  return str;
}

/**
 * Convert a list of Orders into a secure UTF-8 BOM CSV string
 */
export function generateOrdersCsv(orders: Order[]): string {
  const BOM = "\uFEFF";

  const headers = [
    "Mã Đơn Hàng",
    "Ngày Đặt",
    "Khách Hàng",
    "Số Món",
    "Tổng Tiền (VND)",
    "Phương Thức Thanh Toán",
    "Trạng Thái Thanh Toán",
    "Trạng Thái Đơn Hàng",
  ];

  const headerRow = headers.map(sanitizeCsvCell).join(",");

  const rows = orders.map((order) => {
    const totalItems = (order.items || []).reduce((sum, item) => sum + (item.quantity || 1), 0);
    const dateFormatted = formatDateTime(order.createdAt);
    const pMethod = getPaymentMethodLabel(order.paymentMethod);
    const pStatus = getPaymentStatusLabel(order.paymentStatus);
    const oStatus = getOrderStatusLabel(order.status);

    const cells = [
      order.id,
      dateFormatted,
      order.customer?.fullName || "Khách vãng lai",
      totalItems,
      order.totalAmount || 0,
      pMethod,
      pStatus,
      oStatus,
    ];

    return cells.map(sanitizeCsvCell).join(",");
  });

  return BOM + [headerRow, ...rows].join("\r\n");
}

/**
 * Triggers a browser download of the generated CSV file
 */
export function downloadOrdersCsv(orders: Order[], customFilename?: string): boolean {
  if (typeof window === "undefined") return false;

  const csvContent = generateOrdersCsv(orders);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const timestamp = new Date()
    .toISOString()
    .replace(/[:T]/g, "-")
    .replace(/\..+/, "");
  const filename = customFilename || `sweetie-orders-${timestamp}.csv`;

  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return true;
}
