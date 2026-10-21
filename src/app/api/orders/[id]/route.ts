import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const orderId = params.id.trim().toUpperCase();
    const searchParams = req.nextUrl.searchParams;
    const phoneVerify = searchParams.get("phone")?.trim();

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy đơn hàng." },
        { status: 404 }
      );
    }

    // Check authorization & verification
    const isAdmin = session?.user?.role === "ADMIN";
    const isOwner =
      session?.user?.id &&
      (order.userId === session.user.id ||
        order.customerEmail === session.user.email);

    // Phone verification: normalized comparison
    const cleanOrderPhone = order.customerPhone.replace(/[^0-9]/g, "");
    const cleanInputPhone = phoneVerify ? phoneVerify.replace(/[^0-9]/g, "") : "";
    const isPhoneVerified =
      cleanInputPhone.length >= 4 &&
      (cleanOrderPhone === cleanInputPhone ||
        cleanOrderPhone.endsWith(cleanInputPhone));

    if (isAdmin || isOwner || isPhoneVerified) {
      // Full details allowed
      return NextResponse.json({
        success: true,
        isVerified: true,
        data: order,
      });
    }

    // Masked details for privacy protection
    const maskedPhone =
      order.customerPhone.slice(0, 4) +
      "***" +
      order.customerPhone.slice(-3);
    const maskedAddress = "Đã ẩn để bảo mật (Vui lòng nhập SĐT để mở khoá)";
    const maskedName =
      order.customerName.split(" ")[0] +
      " " +
      "*".repeat(Math.max(3, order.customerName.length - 4));

    return NextResponse.json({
      success: true,
      isVerified: false,
      requiresPhoneVerification: true,
      data: {
        ...order,
        customerName: maskedName,
        customerPhone: maskedPhone,
        address: maskedAddress,
        notes: null,
      },
    });
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải đơn hàng." },
      { status: 500 }
    );
  }
}
