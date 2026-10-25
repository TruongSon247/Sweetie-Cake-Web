import type { Prisma } from "@prisma/client";

export type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

export interface UnverifiedOrderItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  variantName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  customization: string;
}

export interface UnverifiedOrderPreview {
  id: string;
  createdAt: Date | string;
  status: string;
  statusHistory: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  deliveryFee: number;
  totalAmount: number;
  deliveryDate: string;
  deliveryTimeSlot: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string; // Trả chuỗi rỗng "" để bảo toàn kiểu dữ liệu client mà không lộ email
  address: string;
  ward: string;
  district: string;
  city: string;
  notes: null;
  items: UnverifiedOrderItem[];
}

/**
 * Mask customer full name (e.g., "Nguyễn Văn A" -> "Nguyễn ***")
 */
export function maskCustomerName(name: string): string {
  if (!name || typeof name !== "string") return "***";
  const trimmed = name.trim();
  const firstSpaceIdx = trimmed.indexOf(" ");
  if (firstSpaceIdx === -1) {
    return trimmed.slice(0, 1) + "***";
  }
  const firstName = trimmed.slice(0, firstSpaceIdx);
  const remainingLength = trimmed.length - firstName.length - 1;
  return firstName + " " + "*".repeat(Math.max(3, remainingLength));
}

/**
 * Mask customer phone number (e.g., "0987654321" -> "0987***321")
 */
export function maskCustomerPhone(phone: string): string {
  if (!phone || typeof phone !== "string") return "***";
  const clean = phone.trim();
  if (clean.length < 7) return "***";
  return clean.slice(0, 4) + "***" + clean.slice(-3);
}

/**
 * Strict Allowlist Transformation for Unverified Order Previews.
 *
 * Guarantees:
 * 1. Only explicitly whitelisted UI fields are returned.
 * 2. `userId` is strictly omitted (no internal account leakage).
 * 3. `customerEmail` is strictly empty string "" (zero PII leakage).
 * 4. `address` is a static placeholder, and administrative fields (ward/district/city) are empty strings.
 * 5. `notes` is strictly null.
 * 6. New fields added to the Prisma Order model in the future will NEVER be leaked automatically.
 */
export function toUnverifiedOrderPreview(order: OrderWithItems): UnverifiedOrderPreview {
  return {
    id: order.id,
    createdAt: order.createdAt,
    status: order.status,
    statusHistory: order.statusHistory,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    subtotal: order.subtotal,
    discountAmount: order.discountAmount ?? 0,
    couponCode: order.couponCode ?? null,
    deliveryFee: order.deliveryFee ?? 0,
    totalAmount: order.totalAmount,
    deliveryDate: order.deliveryDate,
    deliveryTimeSlot: order.deliveryTimeSlot,
    customerName: maskCustomerName(order.customerName),
    customerPhone: maskCustomerPhone(order.customerPhone),
    customerEmail: "",
    address: "Đã ẩn để bảo mật (Vui lòng nhập SĐT để mở khoá)",
    ward: "",
    district: "",
    city: "",
    notes: null,
    items: (order.items || []).map((it) => ({
      id: it.id,
      productId: it.productId,
      productName: it.productName,
      productImage: it.productImage,
      variantName: it.variantName,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      totalPrice: it.totalPrice,
      customization: it.customization,
    })),
  };
}
