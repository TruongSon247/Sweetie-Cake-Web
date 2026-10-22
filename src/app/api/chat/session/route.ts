import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateChatToken, verifyChatToken, maskPhone } from "@/lib/chat-auth";

const INITIAL_GREETING =
  "Dạ Sweetie Cake xin chào anh/chị! 🎂✨ Em là Trợ Lý Bếp Bánh AI của tiệm. Em có thể giúp anh/chị chọn mẫu bánh ngon, kiểm tra tồn kho, kiểm tra voucher hoặc kết nối với Quản lý tiệm khi cần. Anh/chị cần em hỗ trợ gì hôm nay ạ? ❤️";

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const sessionId = searchParams.get("sessionId");
    const headerToken = req.headers.get("x-chat-token");
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : null;
    const queryToken = searchParams.get("token");

    // Strictly prioritized: 1. x-chat-token -> 2. Authorization: Bearer -> 3. query param fallback
    const token = headerToken || bearerToken || queryToken;

    let session: any = null;
    try {
      session = await getServerSession(authOptions);
    } catch {
      session = null;
    }
    const isAdmin = session?.user?.role === "ADMIN";

    if (sessionId) {
      const chatSession = await prisma.chatSession.findUnique({
        where: { id: sessionId },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
          },
        },
      });

      if (chatSession) {
        // Enforce possession token for non-admin callers
        const isAuthorized = isAdmin || verifyChatToken(sessionId, token);
        if (!isAuthorized) {
          return NextResponse.json(
            {
              success: false,
              message: "Quyền truy cập bị từ chối. Token phiên chat không hợp lệ hoặc thiếu xác thực.",
            },
            { status: 403 }
          );
        }

        const safeSession = {
          ...chatSession,
          customerPhone: isAdmin ? chatSession.customerPhone : maskPhone(chatSession.customerPhone),
        };

        return NextResponse.json({
          success: true,
          data: {
            session: safeSession,
            token: generateChatToken(chatSession.id),
            messages: chatSession.messages.map((m: (typeof chatSession.messages)[number]) => ({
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

    const tokenGenerated = generateChatToken(newSession.id);

    return NextResponse.json({
      success: true,
      data: {
        session: {
          ...newSession,
          customerPhone: maskPhone(newSession.customerPhone),
        },
        token: tokenGenerated,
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

    const token = generateChatToken(newSession.id);

    return NextResponse.json({
      success: true,
      data: {
        session: {
          ...newSession,
          customerPhone: maskPhone(newSession.customerPhone),
        },
        token,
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
