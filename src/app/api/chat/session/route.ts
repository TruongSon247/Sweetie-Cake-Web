import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const INITIAL_GREETING =
  "Dạ Sweetie Cake xin chào anh/chị! 🎂✨ Em là Trợ Lý Bếp Bánh AI của tiệm. Em có thể giúp anh/chị chọn mẫu bánh ngon, kiểm tra tồn kho, kiểm tra voucher hoặc kết nối với Quản lý tiệm khi cần. Anh/chị cần em hỗ trợ gì hôm nay ạ? ❤️";

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const sessionId = searchParams.get("sessionId");

    if (sessionId) {
      const session = await prisma.chatSession.findUnique({
        where: { id: sessionId },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
          },
        },
      });

      if (session) {
        return NextResponse.json({
          success: true,
          data: {
            session,
            messages: session.messages.map((m: (typeof session.messages)[number]) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              content: m.content,
              products: m.products ? JSON.parse(m.products) : undefined,
              createdAt: m.createdAt,
            })),
          },
        });
      }
    }

    // Create a new session if not found or not provided
    const newSession = await prisma.chatSession.create({
      data: {
        customerName: "Khách hàng",
        status: "AI_ACTIVE",
        lastMessage: INITIAL_GREETING,
        messages: {
          create: {
            sender: "AI",
            senderName: "Trợ lý AI Bếp Bánh",
            content: INITIAL_GREETING,
          },
        },
      },
      include: {
        messages: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        session: newSession,
        messages: newSession.messages.map((m: (typeof newSession.messages)[number]) => ({
          id: m.id,
          sender: m.sender,
          senderName: m.senderName,
          content: m.content,
          products: undefined,
          createdAt: m.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("GET /api/chat/session error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải phiên chat." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { customerName, customerPhone } = body;

    const newSession = await prisma.chatSession.create({
      data: {
        customerName: customerName?.trim() || "Khách hàng",
        customerPhone: customerPhone?.trim() || null,
        status: "AI_ACTIVE",
        lastMessage: INITIAL_GREETING,
        messages: {
          create: {
            sender: "AI",
            senderName: "Trợ lý AI Bếp Bánh",
            content: INITIAL_GREETING,
          },
        },
      },
      include: {
        messages: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        session: newSession,
        messages: newSession.messages,
      },
    });
  } catch (error) {
    console.error("POST /api/chat/session error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tạo phiên chat mới." },
      { status: 500 }
    );
  }
}
