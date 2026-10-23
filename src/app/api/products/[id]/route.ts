import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PRODUCTS } from "@/data/products";
import { slugifyVietnamese } from "@/lib/formatters";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const rawId = params.id;
    const decodedId = decodeURIComponent(rawId).trim();
    const slugified = slugifyVietnamese(decodedId);

    // Find product by id, slug or decoded/slugified match
    const existing = await prisma.product.findFirst({
      where: {
        OR: [
          { id: rawId },
          { id: decodedId },
          { slug: rawId },
          { slug: decodedId },
          ...(slugified ? [{ slug: slugified }] : []),
        ],
      },
    });

    if (!existing) {
      return NextResponse.json({
        success: true,
        message: "Sản phẩm không tồn tại hoặc đã được xoá.",
      });
    }

    const productId = existing.id;

    // Check if any customer order items reference this product
    const orderItemsCount = await prisma.orderItem.count({
      where: { productId },
    });

    // Soft-delete / Archive product to protect customer order history and catalog integrity
    await prisma.product.update({
      where: { id: productId },
      data: {
        isActive: false,
        stock: 0,
        badge: "Đã ngừng bán",
      },
    });

    return NextResponse.json({
      success: true,
      archived: true,
      message: "Đã lưu trữ và chuyển sản phẩm sang trạng thái Ngừng kinh doanh.",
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
    if (typeof body.name === "string" && body.name.trim()) {
      updateData.name = body.name.trim();
      updateData.slug = slugifyVietnamese(body.name.trim()) || existing.slug;
    }
    if (typeof body.categoryId === "string" && body.categoryId.trim()) updateData.categoryId = body.categoryId.trim();
    if (typeof body.basePrice === "number") updateData.basePrice = Math.round(body.basePrice);
    if (typeof body.stock === "number") updateData.stock = Math.max(0, Math.round(body.stock));
    if (typeof body.description === "string") updateData.description = body.description.trim();
    if (typeof body.shortDescription === "string") updateData.shortDescription = body.shortDescription.trim();
    if (body.badge !== undefined) updateData.badge = typeof body.badge === "string" ? body.badge.trim() || null : null;
    if (body.badgePosition === "left" || body.badgePosition === "right") updateData.badgePosition = body.badgePosition;
    if (typeof body.isActive === "boolean") {
      updateData.isActive = body.isActive;
      if (body.isActive && existing.badge === "Đã ngừng bán" && body.badge === undefined) {
        updateData.badge = null;
      }
    }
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

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const rawId = params.id;
    const decodedId = decodeURIComponent(rawId).trim();
    const slugified = slugifyVietnamese(decodedId);

    let isAdmin = false;
    try {
      const session = await getServerSession(authOptions);
      if (session?.user?.role === "ADMIN") {
        isAdmin = true;
      }
    } catch {
      isAdmin = false;
    }

    // Look up by ID, exact slug, or slugified match
    const dbProduct = await prisma.product.findFirst({
      where: {
        OR: [
          { id: decodedId },
          { slug: decodedId },
          { slug: rawId },
          ...(slugified ? [{ slug: slugified }] : []),
        ],
      },
      include: {
        category: true,
        variants: true,
      },
    });

    if (dbProduct) {
      if (!dbProduct.isActive && !isAdmin) {
        return NextResponse.json(
          { success: false, message: "Sản phẩm không tồn tại hoặc đã ngừng kinh doanh." },
          { status: 404 }
        );
      }

      let images: string[] = [];
      let ingredients: string[] = [];
      let allergens: string[] = [];
      try {
        images = JSON.parse(dbProduct.images);
      } catch {
        images = [dbProduct.images];
      }
      try {
        ingredients = JSON.parse(dbProduct.ingredients);
      } catch {}
      try {
        allergens = JSON.parse(dbProduct.allergens);
      } catch {}

      return NextResponse.json({
        success: true,
        data: {
          id: dbProduct.id,
          name: dbProduct.name,
          slug: dbProduct.slug,
          categoryId: dbProduct.categoryId,
          basePrice: dbProduct.basePrice,
          originalPrice: dbProduct.originalPrice || undefined,
          images,
          badge: dbProduct.badge || undefined,
          badgePosition: (dbProduct.badgePosition as "left" | "right") || "left",
          shortDescription: dbProduct.shortDescription,
          description: dbProduct.description,
          ingredients,
          allergens,
          storageInstructions: dbProduct.storageInstructions,
          preparationHours: dbProduct.preparationHours,
          isBestSeller: dbProduct.isBestSeller,
          isNewArrival: dbProduct.isNewArrival,
          isFeatured: dbProduct.isFeatured,
          rating: dbProduct.rating,
          reviewCount: dbProduct.reviewCount,
          stock: dbProduct.stock,
          isActive: dbProduct.isActive,
          variants: dbProduct.variants.map((v: (typeof dbProduct.variants)[number]) => ({
            id: v.id,
            name: v.name,
            sizeCm: v.sizeCm,
            servings: v.servings,
            priceDelta: v.priceDelta,
          })),
        },
      });
    }

    // Fallback to static PRODUCTS
    const staticProduct = PRODUCTS.find(
      (p) =>
        p.slug === decodedId ||
        p.id === decodedId ||
        p.slug === rawId ||
        (slugified && p.slug === slugified)
    );
    if (staticProduct) {
      return NextResponse.json({ success: true, data: staticProduct });
    }

    return NextResponse.json(
      { success: false, message: "Không tìm thấy sản phẩm." },
      { status: 404 }
    );
  } catch (error) {
    console.error("GET /api/products/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tìm sản phẩm." },
      { status: 500 }
    );
  }
}
