import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const CreateCouponSchema = z.object({
  code: z.string().min(3, "Mã ưu đãi phải có ít nhất 3 ký tự"),
  discountType: z.enum(["PERCENT", "FIXED"]),
  discountValue: z.number().int().min(1, "Giá trị giảm phải lớn hơn 0"),
  minSpend: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().optional(),
  description: z.string().min(3, "Mô tả không được để trống"),
});

export async function GET() {
  try {
    const coupons = await prisma.coupon.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: coupons });
  } catch (error) {
    console.error("GET /api/coupons error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải danh sách voucher." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    let session: any = null;
    try {
      session = await getServerSession(authOptions);
    } catch {
      session = null;
    }

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const validated = CreateCouponSchema.parse(body);

    const cleanCode = validated.code.trim().toUpperCase();

    const existing = await prisma.coupon.findUnique({
      where: { code: cleanCode },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, message: "Mã ưu đãi này đã tồn tại." },
        { status: 400 }
      );
    }

    const newCoupon = await prisma.coupon.create({
      data: {
        code: cleanCode,
        discountType: validated.discountType,
        discountValue: validated.discountValue,
        minSpend: validated.minSpend,
        maxDiscount: validated.maxDiscount || null,
        description: validated.description.trim(),
        isActive: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Tạo mã ưu đãi thành công!",
      data: newCoupon,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: error.issues[0]?.message || "Dữ liệu mã ưu đãi không hợp lệ.",
        },
        { status: 400 }
      );
    }
    console.error("POST /api/coupons error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tạo mã ưu đãi." },
      { status: 500 }
    );
  }
}
