import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugifyVietnamese } from "@/lib/formatters";
import { z } from "zod";

const CreateProductSchema = z.object({
  name: z.string().min(2, "Tên bánh không được để trống"),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục bánh"),
  basePrice: z.number().int().min(10000, "Giá bán tối thiểu 10.000 ₫"),
  originalPrice: z.number().int().optional(),
  images: z.array(z.string()).min(1, "Cần ít nhất 1 ảnh sản phẩm"),
  badge: z.string().optional().nullable(),
  badgePosition: z.enum(["left", "right"]).optional().default("left"),
  shortDescription: z.string().min(5, "Mô tả ngắn không được để trống"),
  description: z.string().min(10, "Mô tả chi tiết không được để trống"),
  ingredients: z.array(z.string()).default([]),
  allergens: z.array(z.string()).default([]),
  storageInstructions: z.string().default("Bảo quản ngăn mát tủ lạnh 2°C - 6°C."),
  preparationHours: z.number().int().default(2),
  stock: z.number().int().min(0).default(20),
  variants: z
    .array(
      z.object({
        name: z.string(),
        sizeCm: z.number().int(),
        servings: z.string(),
        priceDelta: z.number().int().default(0),
      })
    )
    .min(1, "Cần ít nhất 1 biến thể kích thước"),
});

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const includeArchivedParam = searchParams.get("includeArchived") === "true";

    let isAdmin = false;
    try {
      const session = await getServerSession(authOptions);
      if (session?.user?.role === "ADMIN") {
        isAdmin = true;
      }
    } catch {
      isAdmin = false;
    }

    const where: any = {};
    // Only Admin with explicit includeArchived=true can see soft-deleted / archived products
    if (!isAdmin || !includeArchivedParam) {
      where.isActive = true;
    }

    if (category && category !== "all") {
      where.categoryId = category;
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { shortDescription: { contains: search } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        variants: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Parse stringified JSON fields for client convenience
    const formatted = products.map((p: (typeof products)[number]) => {
      let images: string[] = [];
      let ingredients: string[] = [];
      let allergens: string[] = [];
      try {
        images = JSON.parse(p.images);
      } catch {
        images = [p.images];
      }
      try {
        ingredients = JSON.parse(p.ingredients);
      } catch {}
      try {
        allergens = JSON.parse(p.allergens);
      } catch {}

      return {
        ...p,
        images,
        ingredients,
        allergens,
      };
    });

    return NextResponse.json({ success: true, data: formatted });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải danh sách bánh." },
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
    const validated = CreateProductSchema.parse(body);

    const slug = slugifyVietnamese(validated.name) || `cake-${Date.now()}`;

    const newProduct = await prisma.product.create({
      data: {
        id: `cake-${Date.now()}`,
        name: validated.name.trim(),
        slug: slug,
        categoryId: validated.categoryId,
        basePrice: validated.basePrice,
        originalPrice: validated.originalPrice || null,
        images: JSON.stringify(validated.images),
        badge: validated.badge?.trim() || null,
        badgePosition: validated.badgePosition || "left",
        shortDescription: validated.shortDescription.trim(),
        description: validated.description.trim(),
        ingredients: JSON.stringify(validated.ingredients),
        allergens: JSON.stringify(validated.allergens),
        storageInstructions: validated.storageInstructions,
        preparationHours: validated.preparationHours,
        stock: validated.stock,
        isActive: true,
        rating: 5.0,
        reviewCount: 0,
        variants: {
          create: validated.variants.map((v, idx) => ({
            id: `var-${Date.now()}-${idx}`,
            name: v.name,
            sizeCm: v.sizeCm,
            servings: v.servings,
            priceDelta: v.priceDelta,
          })),
        },
      },
      include: { variants: true },
    });

    return NextResponse.json({
      success: true,
      message: "Thêm sản phẩm bánh mới thành công!",
      data: newProduct,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: error.issues[0]?.message || "Dữ liệu sản phẩm không hợp lệ.",
        },
        { status: 400 }
      );
    }
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi thêm sản phẩm bánh." },
      { status: 500 }
    );
  }
}
