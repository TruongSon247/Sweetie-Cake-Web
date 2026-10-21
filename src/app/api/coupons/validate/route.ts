import { NextRequest, NextResponse } from "next/server";
import { calculateDiscount } from "@/data/coupons";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { subtotal, couponCode } = body;

    if (typeof subtotal !== "number" || !couponCode) {
      return NextResponse.json(
        { success: false, message: "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const result = calculateDiscount(subtotal, couponCode);
    return NextResponse.json({
      success: result.isValid,
      ...result,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Lỗi xử lý yêu cầu" },
      { status: 500 }
    );
  }
}
