import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateDiscount } from "@/data/coupons";
import { formatVND } from "@/lib/formatters";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { subtotal, couponCode } = body;

    if (typeof subtotal !== "number" || !couponCode || typeof couponCode !== "string") {
      return NextResponse.json(
        { success: false, isValid: false, message: "Dữ liệu kiểm tra mã ưu đãi không hợp lệ." },
        { status: 400 }
      );
    }

    const cleanCode = couponCode.trim().toUpperCase();

    // 1. Check in Prisma SQLite database first
    const dbCoupon = await prisma.coupon.findUnique({
      where: { code: cleanCode },
    });

    if (dbCoupon) {
      if (!dbCoupon.isActive) {
        return NextResponse.json({
          success: false,
          isValid: false,
          discountAmount: 0,
          message: "Mã ưu đãi này hiện đã bị tạm ngưng hoặc không còn hiệu lực.",
        });
      }

      if (dbCoupon.expiresAt && new Date(dbCoupon.expiresAt) < new Date()) {
        return NextResponse.json({
          success: false,
          isValid: false,
          discountAmount: 0,
          message: "Mã ưu đãi đã hết hạn sử dụng.",
        });
      }

      if (subtotal < dbCoupon.minSpend) {
        return NextResponse.json({
          success: false,
          isValid: false,
          discountAmount: 0,
          message: `Đơn hàng cần đạt tối thiểu ${formatVND(dbCoupon.minSpend)} để áp dụng mã này.`,
        });
      }

      let discount = 0;
      if (dbCoupon.discountType === "PERCENT") {
        discount = Math.round((subtotal * dbCoupon.discountValue) / 100);
        if (dbCoupon.maxDiscount && discount > dbCoupon.maxDiscount) {
          discount = dbCoupon.maxDiscount;
        }
      } else {
        discount = dbCoupon.discountValue;
      }

      const discountAmount = Math.min(discount, subtotal);

      return NextResponse.json({
        success: true,
        isValid: true,
        code: dbCoupon.code,
        discountAmount,
        message: `Áp dụng thành công mã giảm giá ${dbCoupon.code}!`,
        coupon: {
          code: dbCoupon.code,
          discountType: dbCoupon.discountType,
          discountValue: dbCoupon.discountValue,
          minSpend: dbCoupon.minSpend,
          maxDiscount: dbCoupon.maxDiscount,
        },
      });
    }

    // 2. Fallback check in static data/coupons.ts
    const result = calculateDiscount(subtotal, cleanCode);
    return NextResponse.json({
      success: result.isValid,
      ...result,
    });
  } catch (error) {
    console.error("POST /api/coupons/validate error:", error);
    return NextResponse.json(
      { success: false, isValid: false, message: "Lỗi hệ thống khi xác thực mã giảm giá." },
      { status: 500 }
    );
  }
}
