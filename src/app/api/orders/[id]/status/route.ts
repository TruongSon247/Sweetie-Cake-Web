import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UpdateOrderStatusSchema } from "@/lib/validations/order";
import { canTransitionOrder, isCancelableByCustomer } from "@/lib/payment/state-machine";
import { z } from "zod";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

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

    const isAdmin = session?.user?.role === "ADMIN";
    const isCustomerOwner =
      session?.user?.id &&
      (existingOrder.userId === session.user.id ||
        (session.user.email && existingOrder.customerEmail === session.user.email));

    // Permissions check: Only ADMIN can change arbitrary statuses; CUSTOMER can only CANCEL their own order
    if (!isAdmin) {
      if (validated.status !== "CANCELLED") {
        return NextResponse.json(
          {
            success: false,
            message: "Quyền truy cập bị từ chối. Thao tác này yêu cầu quyền Quản trị viên (ADMIN).",
          },
          { status: 403 }
        );
      }

      // Check phone verification if not logged in as the customer owner
      if (!isCustomerOwner) {
        const cleanOrderPhone = existingOrder.customerPhone.replace(/[^0-9]/g, "");
        const inputPhone = validated.phone?.trim() || req.nextUrl.searchParams.get("phone")?.trim() || "";
        const cleanInputPhone = inputPhone.replace(/[^0-9]/g, "");
        const isPhoneMatch =
          cleanInputPhone.length >= 4 &&
          (cleanOrderPhone === cleanInputPhone || cleanOrderPhone.endsWith(cleanInputPhone));

        if (!isPhoneMatch) {
          return NextResponse.json(
            {
              success: false,
              message: "Quyền truy cập bị từ chối. Vui lòng đăng nhập tài khoản đặt hàng hoặc cung cấp đúng số điện thoại nhận hàng để hủy đơn.",
            },
            { status: 403 }
          );
        }
      }

      // Check customer cancellation rule
      if (!isCancelableByCustomer(existingOrder.status)) {
        return NextResponse.json(
          {
            success: false,
            message: "Bếp đã tiến hành làm bánh tươi. Quý khách vui lòng liên hệ hotline 1900 8888 để được hỗ trợ hủy đơn đặc biệt.",
          },
          { status: 400 }
        );
      }
    }

    // State Machine validation
    const userRole = isAdmin ? "ADMIN" : "CUSTOMER";
    const transitionCheck = canTransitionOrder(existingOrder.status, validated.status, userRole);
    if (!transitionCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: transitionCheck.reason || "Chuyển đổi trạng thái đơn hàng không hợp lệ.",
        },
        { status: 400 }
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
      note: validated.note || (isAdmin ? `Trạng thái cập nhật bởi Admin (${session?.user?.name || "Admin"})` : "Khách hàng cập nhật đơn hàng"),
      changedBy: isAdmin ? "ADMIN" : "CUSTOMER",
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
