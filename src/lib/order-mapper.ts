import { Order } from "@/lib/types";

/**
 * Maps a Prisma Order model (with items) to the frontend Order interface
 */
export function mapDbOrderToClient(raw: any): Order {
  if (!raw) return {} as Order;

  let statusHistory = [];
  try {
    statusHistory =
      typeof raw.statusHistory === "string"
        ? JSON.parse(raw.statusHistory)
        : raw.statusHistory || [];
  } catch {}

  const mappedItems = (raw.items || []).map((it: any) => {
    let cust = {};
    try {
      cust =
        typeof it.customization === "string"
          ? JSON.parse(it.customization)
          : it.customization || {};
    } catch {}

    return {
      productId: it.productId,
      productName: it.productName,
      productImage: it.productImage || "/images/cakes/hero-cake.jpg",
      variantName: it.variantName,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      totalPrice: it.totalPrice,
      customization: cust,
    };
  });

  return {
    id: raw.id,
    createdAt:
      typeof raw.createdAt === "string"
        ? raw.createdAt
        : raw.createdAt
        ? new Date(raw.createdAt).toISOString()
        : new Date().toISOString(),
    customer: {
      fullName: raw.customerName || "Khách vãng lai",
      phone: raw.customerPhone || "",
      email: raw.customerEmail || "",
    },
    delivery: {
      fullName: raw.customerName || "",
      phone: raw.customerPhone || "",
      email: raw.customerEmail || "",
      address: raw.address || "",
      ward: raw.ward || "",
      district: raw.district || "",
      city: raw.city || "",
      deliveryDate: raw.deliveryDate || "",
      deliveryTimeSlot: raw.deliveryTimeSlot || "",
      notes: raw.notes || undefined,
    },
    items: mappedItems,
    subtotal: raw.subtotal || 0,
    discountAmount: raw.discountAmount || 0,
    couponCode: raw.couponCode || undefined,
    deliveryFee: raw.deliveryFee || 0,
    totalAmount: raw.totalAmount || 0,
    paymentMethod: (raw.paymentMethod?.toLowerCase() || "vietqr") as any,
    paymentStatus: (raw.paymentStatus?.toLowerCase() || "unpaid") as any,
    status: (raw.status?.toLowerCase() || "pending") as any,
    statusHistory: Array.isArray(statusHistory)
      ? statusHistory.map((h: any) => ({
          status: (h.status?.toLowerCase() || "pending") as any,
          timestamp: h.timestamp || new Date().toISOString(),
          note: h.note || "",
        }))
      : [],
  };
}
