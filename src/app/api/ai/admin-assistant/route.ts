import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { AIProviderFactory } from "@/lib/ai/provider";
import { prisma } from "@/lib/prisma";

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
        { success: false, message: "Quyền truy cập bị từ chối. Thao tác yêu cầu quyền Admin." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { action } = body;
    const provider = AIProviderFactory.getProvider();

    if (action === "generate-description") {
      const { productName, category, ingredients } = body;
      if (!productName) {
        return NextResponse.json(
          { success: false, message: "Tên bánh không được để trống." },
          { status: 400 }
        );
      }

      const generated = await provider.generateDescription({
        productName,
        category: category || "Bánh sinh nhật",
        ingredients,
      });

      return NextResponse.json({
        success: true,
        data: generated,
      });
    }

    if (action === "summarize-revenue") {
      const orders = await prisma.order.findMany({
        where: {
          status: { not: "CANCELLED" },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      });

      const totalRevenue = orders.reduce(
        (sum: number, o: (typeof orders)[number]) => sum + o.totalAmount,
        0
      );

      const summary = await provider.summarizeRevenue({
        orders,
        totalRevenue,
      });

      return NextResponse.json({
        success: true,
        data: {
          ...summary,
          orderCount: orders.length,
          totalRevenue,
        },
      });
    }

    return NextResponse.json(
      { success: false, message: "Hành động (action) không được hỗ trợ." },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/ai/admin-assistant error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi chạy trợ lý Admin." },
      { status: 500 }
    );
  }
}
