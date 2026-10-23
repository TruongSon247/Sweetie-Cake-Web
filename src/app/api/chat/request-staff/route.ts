import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyChatToken } from "@/lib/chat-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sessionId, token } = body;
    const headerToken = req.headers.get("x-chat-token");
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : null;
    const activeToken = headerToken || bearerToken || token;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: "Thiếu mã phiên chat (sessionId)." },
        { status: 400 }
      );
    }

    let sessionAuth: any = null;
    try {
      sessionAuth = await getServerSession(authOptions);
    } catch {
      sessionAuth = null;
    }
    const isAdmin = sessionAuth?.user?.role === "ADMIN";

    if (!isAdmin && !verifyChatToken(sessionId, activeToken)) {
      return NextResponse.json(
        {
          success: false,
          message: "Quyền truy cập bị từ chối. Token phiên chat không hợp lệ.",
        },
        { status: 403 }
      );
    }

    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy phiên chat." },
        { status: 404 }
      );
    }

    const handoverText =
      "Dạ em đã kết nối phiên chat đến Quản lý tiệm Sweetie Cake. Quản lý sẽ vào phòng chat hỗ trợ anh/chị ngay nhé ạ! 👨‍🍳❤️";

    const aiMessage = await prisma.chatMessage.create({
      data: {
        sessionId,
        sender: "AI",
        senderName: "Trợ lý AI Bếp Bánh",
        content: handoverText,
      },
    });

    const updated = await prisma.chatSession.update({
      where: { id: sessionId },
      data: {
        status: "WAITING_STAFF",
        lastMessage: "Khách hàng yêu cầu gặp Quản lý",
        unreadAdminCount: { increment: 1 },
      },
    });

    return NextResponse.json({
      success: true,
      message: "Đã gửi yêu cầu kết nối Quản lý thành công!",
      data: {
        session: updated,
        aiMessage,
      },
    });
  } catch (error) {
    console.error("POST /api/chat/request-staff error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi gửi yêu cầu gặp quản lý." },
      { status: 500 }
    );
  }
}
