import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UpdateOrderStatusSchema } from "@/lib/validations/order";
import { z } from "zod";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    // Strict Server-side RBAC: Only ADMIN can change order status
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Quyền truy cập bị từ chối. Thao tác này yêu cầu quyền Quản trị viên (ADMIN).",
        },
        { status: 403 }
      );
    }

    const orderId = params.id.trim().toUpperCase();
    const body = await req.json();
    const validated = UpdateOrderStatusSchema.parse(body);

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!existingOrder) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy đơn hàng." },
        { status: 404 }
      );
    }

    // Append to status history
    let history: any[] = [];
    try {
      history = JSON.parse(existingOrder.statusHistory);
    } catch {}

    history.push({
      status: validated.status,
      timestamp: new Date().toISOString(),
      note: validated.note || `Trạng thái cập nhật bởi Admin (${session.user.name || "Admin"})`,
    });

    const updateData: any = {
      status: validated.status,
      statusHistory: JSON.stringify(history),
    };

    if (validated.paymentStatus) {
      updateData.paymentStatus = validated.paymentStatus;
    } else if (
      validated.status === "DELIVERED" &&
      existingOrder.paymentMethod === "COD"
    ) {
      updateData.paymentStatus = "PAID";
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: updateData,
      include: { items: true },
    });

    return NextResponse.json({
      success: true,
      message: "Cập nhật trạng thái đơn hàng thành công!",
      data: updated,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: error.issues[0]?.message || "Dữ liệu trạng thái không hợp lệ.",
        },
        { status: 400 }
      );
    }
    console.error("PATCH /api/orders/[id]/status error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi cập nhật trạng thái đơn hàng." },
      { status: 500 }
    );
  }
}
