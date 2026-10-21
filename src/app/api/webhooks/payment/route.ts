import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyHmacSignature } from "@/lib/payment/signature";
import { canTransitionOrder } from "@/lib/payment/state-machine";
import { sendOrderConfirmationEmail } from "@/lib/email/invoice-email";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    success: true,
    message: "Sweetie Cake Payment Webhook Endpoint is active.",
    supportedGateways: ["VIETQR", "MOMO", "VNPAY", "MANUAL"],
  });
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    let body: any = {};
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { success: false, message: "Payload JSON không hợp lệ." },
        { status: 400 }
      );
    }

    // 1. Signature Verification
    const signatureHeader =
      req.headers.get("x-signature") ||
      req.headers.get("x-sweetie-signature") ||
      body.signature;

    // Check for developer test bypass only in non-production environments
    const isTestBypass =
      process.env.NODE_ENV !== "production" &&
      req.headers.get("x-bypass-signature") === "true";

    if (!isTestBypass) {
      if (!signatureHeader) {
        return NextResponse.json(
          {
            success: false,
            message: "Thiếu chữ ký xác thực Webhook (x-signature header hoặc body signature).",
          },
          { status: 401 }
        );
      }

      const isValidSignature = verifyHmacSignature(body, signatureHeader);
      if (!isValidSignature) {
        return NextResponse.json(
          {
            success: false,
            message: "Chữ ký số HMAC-SHA256 không hợp lệ hoặc đã bị can thiệp.",
          },
          { status: 401 }
        );
      }
    }

    const {
      transactionId,
      orderId,
      amount,
      gateway = "VIETQR",
      status = "SUCCESS",
      currency = "VND",
    } = body;

    if (!transactionId || !orderId || typeof amount !== "number") {
      return NextResponse.json(
        {
          success: false,
          message: "Dữ liệu thiếu transactionId, orderId hoặc amount.",
        },
        { status: 400 }
      );
    }

    const cleanOrderId = orderId.trim().toUpperCase();
    const cleanTxId = transactionId.trim();

    // 2. Idempotency Check: Prevent duplicate payment processing & double spend
    const existingTx = await prisma.paymentTransaction.findUnique({
      where: { transactionId: cleanTxId },
    });

    if (existingTx) {
      return NextResponse.json(
        {
          success: true,
          isDuplicate: true,
          message: "Giao dịch đã được hệ thống ghi nhận trước đó (Idempotent OK).",
          data: {
            transactionId: existingTx.transactionId,
            orderId: existingTx.orderId,
            status: existingTx.status,
            createdAt: existingTx.createdAt,
          },
        },
        { status: 200 }
      );
    }

    // 3. Order Verification
    const order = await prisma.order.findUnique({
      where: { id: cleanOrderId },
    });

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          message: `Không tìm thấy đơn hàng #${cleanOrderId} trên hệ thống.`,
        },
        { status: 404 }
      );
    }

    // Verify payment amount
    if (amount < order.totalAmount) {
      // Record failed / insufficient amount transaction
      await prisma.paymentTransaction.create({
        data: {
          orderId: order.id,
          gateway: gateway.toUpperCase(),
          transactionId: cleanTxId,
          amount,
          currency,
          status: "FAILED",
          signature: signatureHeader || null,
          rawPayload: rawBody,
        },
      });

      return NextResponse.json(
        {
          success: false,
          message: `Số tiền thanh toán (${amount} VND) không đủ tổng đơn hàng (${order.totalAmount} VND).`,
        },
        { status: 400 }
      );
    }

    // 4. Process Payment in Atomic Transaction
    const result = await prisma.$transaction(async (tx: any) => {
      // Create transaction record
      const paymentRecord = await tx.paymentTransaction.create({
        data: {
          orderId: order.id,
          gateway: gateway.toUpperCase(),
          transactionId: cleanTxId,
          amount,
          currency,
          status: status.toUpperCase(),
          signature: signatureHeader || null,
          rawPayload: rawBody,
        },
      });

      if (status.toUpperCase() === "SUCCESS") {
        let history: any[] = [];
        try {
          history = JSON.parse(order.statusHistory);
        } catch {
          history = [];
        }

        const isAdvanceStatus =
          order.status === "PENDING" && canTransitionOrder("PENDING", "CONFIRMED").allowed;

        const nextStatus = isAdvanceStatus ? "CONFIRMED" : order.status;

        history.push({
          status: nextStatus,
          timestamp: new Date().toISOString(),
          note: `Khớp lệnh thanh toán thành công qua cổng ${gateway} (Mã GD: ${cleanTxId})`,
          changedBy: "PAYMENT_WEBHOOK",
        });

        const updatedOrder = await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: "PAID",
            status: nextStatus,
            statusHistory: JSON.stringify(history),
          },
        });

        return { paymentRecord, updatedOrder };
      }

      return { paymentRecord, updatedOrder: order };
    });

    console.log(
      `✓ Payment Webhook Processed: Order #${cleanOrderId}, Tx #${cleanTxId}, Amount: ${amount} VND`
    );

    // Asynchronously send invoice email notification
    if (order.customerEmail) {
      sendOrderConfirmationEmail({
        orderId: cleanOrderId,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        deliveryDate: order.deliveryDate,
        deliveryTimeSlot: order.deliveryTimeSlot,
        address: `${order.address}, ${order.ward}, ${order.district}, ${order.city}`,
        items: [],
        totalAmount: order.totalAmount,
        paymentMethod: gateway,
        paymentStatus: "PAID",
      }).catch((err: any) => console.error("Webhook invoice email error:", err));
    }

    return NextResponse.json({
      success: true,
      message: "Thanh toán đơn hàng đã được ghi nhận thành công!",
      data: {
        orderId: cleanOrderId,
        transactionId: cleanTxId,
        paymentStatus: result.updatedOrder.paymentStatus,
        status: result.updatedOrder.status,
      },
    });
  } catch (error) {
    console.error("POST /api/webhooks/payment error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi nội bộ khi xử lý Webhook thanh toán." },
      { status: 500 }
    );
  }
}
