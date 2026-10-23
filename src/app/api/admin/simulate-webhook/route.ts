import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createHmacSignature } from "@/lib/payment/signature";

export async function POST(req: NextRequest) {
  try {
    let session: any = null;
    try {
      session = await getServerSession(authOptions);
    } catch {
      session = null;
    }

    // Only administrators can simulate payment webhooks
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        {
          success: false,
          message: "Quyền truy cập bị từ chối. Thao tác này yêu cầu quyền Quản trị viên (ADMIN).",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { orderId, gateway = "VIETQR", scenario = "SUCCESS" } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, message: "Thiếu mã đơn hàng (orderId)." },
        { status: 400 }
      );
    }

    const cleanOrderId = orderId.trim().toUpperCase();
    const order = await prisma.order.findUnique({
      where: { id: cleanOrderId },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, message: `Không tìm thấy đơn hàng #${cleanOrderId} trong hệ thống.` },
        { status: 404 }
      );
    }

    // Determine simulation payload parameters
    let txId = `SIM_${gateway}_${Date.now()}`;
    let amount = order.totalAmount;
    let status = "SUCCESS";

    if (scenario === "DUPLICATE") {
      txId = `DUP_TXN_${order.id}`;
    } else if (scenario === "UNDERPAID") {
      amount = Math.max(10000, order.totalAmount - 50000);
    } else if (scenario === "FAIL_GATEWAY") {
      status = "FAILED";
    }

    const payload = {
      gateway,
      transactionId: txId,
      orderId: order.id,
      amount,
      currency: "VND",
      status,
    };

    // Sign HMAC on the server using secret from env
    const signature =
      scenario === "INVALID_SIG"
        ? "deadbeef_invalid_signature_123456"
        : createHmacSignature(payload, process.env.WEBHOOK_SECRET);

    // Call payment webhook endpoint internally with valid HMAC signature
    const webhookUrl = new URL("/api/webhooks/payment", req.url).toString();
    const webhookRes = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-signature": signature,
      },
      body: JSON.stringify(payload),
    });

    const webhookData = await webhookRes.json();

    return NextResponse.json({
      success: webhookRes.ok && webhookData.success !== false,
      statusCode: webhookRes.status,
      payload,
      response: webhookData,
      signatureMasked: `${signature.slice(0, 10)}...${signature.slice(-6)}`,
    });
  } catch (error) {
    console.error("POST /api/admin/simulate-webhook error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi giả lập Webhook thanh toán." },
      { status: 500 }
    );
  }
}
