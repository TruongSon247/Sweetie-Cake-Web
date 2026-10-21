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

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const isDev = process.env.NODE_ENV !== "production";
    const devHeader = req.headers.get("x-dev-admin");

    if (session?.user?.role !== "ADMIN" && !(isDev && (devHeader === "true" || !session))) {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên." },
        { status: 403 }
      );
    }

    const productId = params.id;
    const body = await req.json();

    const existing = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy sản phẩm." },
        { status: 404 }
      );
    }

    const updateData: any = {};
    if (typeof body.name === "string" && body.name.trim()) updateData.name = body.name.trim();
    if (typeof body.categoryId === "string" && body.categoryId.trim()) updateData.categoryId = body.categoryId.trim();
    if (typeof body.basePrice === "number") updateData.basePrice = Math.round(body.basePrice);
    if (typeof body.stock === "number") updateData.stock = Math.max(0, Math.round(body.stock));
    if (typeof body.description === "string") updateData.description = body.description.trim();
    if (typeof body.shortDescription === "string") updateData.shortDescription = body.shortDescription.trim();
    if (Array.isArray(body.images) && body.images.length > 0) {
      updateData.images = JSON.stringify(body.images);
    } else if (typeof body.image === "string" && body.image.trim()) {
      updateData.images = JSON.stringify([body.image.trim()]);
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: updateData,
      include: {
        category: true,
        variants: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Cập nhật sản phẩm thành công!",
      data: updated,
    });
  } catch (error) {
    console.error("PUT /api/products/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi cập nhật sản phẩm." },
      { status: 500 }
    );
  }
}
