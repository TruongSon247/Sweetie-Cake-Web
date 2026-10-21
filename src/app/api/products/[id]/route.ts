import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên." },
        { status: 403 }
      );
    }

    const productId = params.id;

    // Check if product has existing orders
    const orderItemsCount = await prisma.orderItem.count({
      where: { productId },
    });

    if (orderItemsCount > 0) {
      // Instead of hard deleting, set stock to 0 to preserve order history
      await prisma.product.update({
        where: { id: productId },
        data: { stock: 0 },
      });
      return NextResponse.json({
        success: true,
        message: "Sản phẩm đã có lịch sử đơn hàng. Hệ thống đã cập nhật tồn kho về 0 (ngừng bán).",
      });
    }

    // Delete variants first
    await prisma.cakeVariant.deleteMany({
      where: { productId },
    });

    await prisma.product.delete({
      where: { id: productId },
    });

    return NextResponse.json({
      success: true,
      message: "Đã xoá sản phẩm bánh thành công!",
    });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi xoá sản phẩm." },
      { status: 500 }
    );
  }
}
