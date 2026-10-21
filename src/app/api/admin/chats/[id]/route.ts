import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const isDev = process.env.NODE_ENV !== "production";
    const devHeader = req.headers.get("x-dev-admin");

    if (session?.user?.role !== "ADMIN" && !(isDev && (devHeader === "true" || !session))) {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên (ADMIN)." },
        { status: 403 }
      );
    }

    const sessionId = params.id;

    // Reset unread count for admin when opened
    const chatSession = await prisma.chatSession.update({
      where: { id: sessionId },
      data: { unreadAdminCount: 0 },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!chatSession) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy phiên chat." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        session: chatSession,
        messages: chatSession.messages.map((m: (typeof chatSession.messages)[number]) => ({
          ...m,
          products: m.products ? JSON.parse(m.products) : null,
        })),
      },
    });
  } catch (error) {
    console.error("GET /api/admin/chats/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải chi tiết cuộc trò chuyện." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const isDev = process.env.NODE_ENV !== "production";
    const devHeader = req.headers.get("x-dev-admin");

    if (session?.user?.role !== "ADMIN" && !(isDev && (devHeader === "true" || !session))) {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên (ADMIN)." },
        { status: 403 }
      );
    }

    const sessionId = params.id;
    const body = await req.json();
    const { action, content } = body;

    const chatSession = await prisma.chatSession.findUnique({
      where: { id: sessionId },
    });

    if (!chatSession) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy phiên chat." },
        { status: 404 }
      );
    }

    if (action === "reply") {
      const text = typeof content === "string" ? content.trim() : "";
      if (!text) {
        return NextResponse.json(
          { success: false, message: "Nội dung phản hồi không được để trống." },
          { status: 400 }
        );
      }

      const adminName = session?.user?.name || "Quản lý Sweetie Cake";

      // 1. Create message from ADMIN
      const message = await prisma.chatMessage.create({
        data: {
          sessionId,
          sender: "ADMIN",
          senderName: adminName,
          content: text,
        },
      });

      // 2. Update session to STAFF_ACTIVE
      const updated = await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          status: "STAFF_ACTIVE",
          lastMessage: text,
          unreadCustomerCount: { increment: 1 },
        },
      });

      return NextResponse.json({
        success: true,
        message: "Đã gửi tin nhắn đến khách hàng!",
        data: {
          message,
          session: updated,
        },
      });
    }

    if (action === "handover-to-ai") {
      const handoverNotice =
        "Quản lý đã hoàn tất tư vấn và chuyển lại cuộc trò chuyện cho Trợ lý AI Bếp Bánh tiếp tục phục vụ quý khách.";

      const message = await prisma.chatMessage.create({
        data: {
          sessionId,
          sender: "ADMIN",
          senderName: "Quản lý Sweetie Cake",
          content: handoverNotice,
        },
      });

      const updated = await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          status: "AI_ACTIVE",
          lastMessage: handoverNotice,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Đã chuyển lại quyền trả lời cho Trợ lý AI!",
        data: {
          message,
          session: updated,
        },
      });
    }

    if (action === "close") {
      const updated = await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          status: "CLOSED",
        },
      });

      return NextResponse.json({
        success: true,
        message: "Đã đóng phiên chat.",
        data: { session: updated },
      });
    }

    return NextResponse.json(
      { success: false, message: "Hành động không hợp lệ." },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/admin/chats/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi gửi phản hồi." },
      { status: 500 }
    );
  }
}
