import { Coupon } from "@/lib/types";

export const COUPONS: Coupon[] = [
  {
    code: "BANHMOI10",
    discountType: "percent",
    discountValue: 10,
    minSpend: 200000,
    maxDiscount: 100000,
    description: "Giảm 10% (tối đa 100.000 ₫) cho đơn hàng từ 200.000 ₫",
  },
  {
    code: "SWEETIE50K",
    discountType: "fixed",
    discountValue: 50000,
    minSpend: 400000,
    description: "Giảm ngay 50.000 ₫ cho đơn hàng từ 400.000 ₫",
  },
  {
    code: "FREESHIP",
    discountType: "fixed",
    discountValue: 30000,
    minSpend: 300000,
    description: "Miễn phí giao hàng (giảm 30.000 ₫ phí ship) từ 300.000 ₫",
  },
  {
    code: "VIPCAKE100K",
    discountType: "fixed",
    discountValue: 100000,
    minSpend: 1000000,
    description: "Giảm 100.000 ₫ cho đơn tiệc & bánh cưới từ 1.000.000 ₫",
  },
  {
    code: "SWEETIE100K",
    discountType: "fixed",
    discountValue: 100000,
    minSpend: 1000000,
    description: "Giảm 100.000 ₫ cho đơn tiệc & bánh cưới từ 1.000.000 ₫",
  },
];

/**
 * Server-side validated discount calculation
 */
export function calculateDiscount(
  subtotal: number,
  couponCode?: string
): { isValid: boolean; discountAmount: number; message: string } {
  if (!couponCode) {
    return { isValid: false, discountAmount: 0, message: "" };
  }

  const cleanCode = couponCode.trim().toUpperCase();
  const coupon = COUPONS.find((c) => c.code === cleanCode);

  if (!coupon) {
    return {
      isValid: false,
      discountAmount: 0,
      message: "Mã giảm giá không tồn tại hoặc đã hết hạn.",
    };
  }

  if (subtotal < coupon.minSpend) {
    return {
      isValid: false,
      discountAmount: 0,
      message: `Đơn hàng chưa đạt mức tối thiểu ${new Intl.NumberFormat(
        "vi-VN"
      ).format(coupon.minSpend)} ₫ để áp dụng mã này.`,
    };
  }

  let discount = 0;
  if (coupon.discountType === "percent") {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = coupon.discountValue;
  }

  // Discount cannot exceed subtotal
  discount = Math.min(discount, subtotal);

  return {
    isValid: true,
    discountAmount: discount,
    message: `Đã áp dụng mã ${coupon.code}: ${coupon.description}`,
  };
}
