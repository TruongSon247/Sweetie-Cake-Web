import { z } from "zod";

export const CreateOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Mã sản phẩm không hợp lệ"),
        variantId: z.string().min(1, "Mã kích thước biến thể không hợp lệ"),
        quantity: z.number().int().min(1, "Số lượng tối thiểu là 1").max(99, "Số lượng tối đa là 99"),
        customization: z.object({
          sweetnessLevel: z.string().default("50% (Tiêu chuẩn)"),
          cakeMessage: z.string().max(100).optional(),
          candleOption: z.string().optional(),
          includeGiftCard: z.boolean().optional(),
          giftCardMessage: z.string().max(500).optional(),
        }),
      })
    )
    .min(1, "Giỏ hàng phải có ít nhất 1 sản phẩm bánh"),
  delivery: z.object({
    fullName: z.string().min(2, "Họ tên người nhận phải có ít nhất 2 ký tự"),
    phone: z.string().min(9, "Số điện thoại không hợp lệ"),
    email: z.string().email("Email không hợp lệ").optional().or(z.literal("")),
    city: z.string().min(1, "Tỉnh/Thành phố không được để trống"),
    district: z.string().min(1, "Quận/Huyện không được để trống"),
    ward: z.string().min(1, "Phường/Xã không được để trống"),
    address: z.string().min(3, "Địa chỉ chi tiết không được để trống"),
    deliveryDate: z.string().min(1, "Ngày giao không được để trống"),
    deliveryTimeSlot: z.string().min(1, "Khung giờ giao không được để trống"),
    notes: z.string().max(500).optional(),
  }),
  couponCode: z.string().optional(),
  paymentMethod: z.enum(["COD", "VIETQR", "CARD"]).default("VIETQR"),
});

export const UpdateOrderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PREPARING",
    "READY",
    "DELIVERING",
    "DELIVERED",
    "CANCELLED",
  ]),
  paymentStatus: z.enum(["UNPAID", "PAID", "REFUNDED"]).optional(),
  note: z.string().max(500).optional(),
  phone: z.string().optional(),
});
