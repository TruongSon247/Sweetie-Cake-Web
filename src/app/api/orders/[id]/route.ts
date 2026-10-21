import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getClientIp,
  checkIpRateLimit,
  checkOrderPhoneLockout,
  recordPhoneVerificationFailure,
  recordPhoneVerificationSuccess,
} from "@/lib/rate-limiter";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkIpRateLimit(ip, "order_lookup", 60, 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Quá nhiều lượt tra cứu từ IP của bạn. Vui lòng thử lại sau ${ipLimit.retryAfterSeconds} giây.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        }
      );
    }

    let session: any = null;
    try {
      session = await getServerSession(authOptions);
    } catch {
      session = null;
    }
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

    // Check if the order is temporarily locked due to brute-force phone guesses
    const lockout = checkOrderPhoneLockout(orderId);
    if (lockout.isLocked) {
      return NextResponse.json(
        {
          success: false,
          isLocked: true,
          message: `Đơn hàng này đang bị tạm khóa tra cứu bảo mật do nhập sai số điện thoại quá nhiều lần. Vui lòng thử lại sau ${lockout.retryAfterSeconds} giây hoặc liên hệ hotline 1900 8888.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(lockout.retryAfterSeconds) },
        }
      );
    }

    // Check authorization & verification
    const isAdmin = session?.user?.role === "ADMIN";
    const isOwner =
      session?.user?.id &&
      (order.userId === session.user.id ||
        order.customerEmail === session.user.email);

    if (isAdmin || isOwner) {
      recordPhoneVerificationSuccess(orderId);
      return NextResponse.json({
        success: true,
        isVerified: true,
        data: order,
      });
    }

    // Phone verification check for guest viewers
    if (phoneVerify) {
      const cleanOrderPhone = order.customerPhone.replace(/[^0-9]/g, "");
      const cleanInputPhone = phoneVerify.replace(/[^0-9]/g, "");
      const isPhoneVerified =
        cleanInputPhone.length >= 4 &&
        (cleanOrderPhone === cleanInputPhone ||
          cleanOrderPhone.endsWith(cleanInputPhone));

      if (isPhoneVerified) {
        recordPhoneVerificationSuccess(orderId);
        return NextResponse.json({
          success: true,
          isVerified: true,
          data: order,
        });
      }

      // Record failed attempt
      const fail = recordPhoneVerificationFailure(orderId);
      if (fail.isLocked) {
        return NextResponse.json(
          {
            success: false,
            isLocked: true,
            message: `Bạn đã nhập sai số điện thoại quá 5 lần. Đơn hàng #${orderId} bị tạm khóa bảo mật trong ${fail.retryAfterSeconds} giây.`,
          },
          {
            status: 429,
            headers: { "Retry-After": String(fail.retryAfterSeconds) },
          }
        );
      }

      return NextResponse.json(
        {
          success: false,
          isVerified: false,
          message: `Số điện thoại xác thực không chính xác. Bạn còn ${fail.attemptsLeft} lần thử trước khi đơn hàng bị tạm khóa.`,
        },
        { status: 403 }
      );
    }

    // Masked details for guest preview without phone verification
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
