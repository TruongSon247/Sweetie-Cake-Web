import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    let session: any = null;
    try {
      session = await getServerSession(authOptions);
    } catch {
      session = null;
    }

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên (ADMIN)." },
        { status: 403 }
      );
    }

    const chatSessions = await prisma.chatSession.findMany({
      include: {
        _count: {
          select: { messages: true },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    });

    return NextResponse.json({
      success: true,
      data: chatSessions,
    });
  } catch (error) {
    console.error("GET /api/admin/chats error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải danh sách hội thoại." },
      { status: 500 }
    );
  }
}
