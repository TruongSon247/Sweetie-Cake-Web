import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAIProvider, checkRateLimit } from "@/lib/ai/provider";
import { AIMessage } from "@/lib/ai/types";
import { verifyChatToken } from "@/lib/chat-auth";

const HUMAN_REQUEST_REGEX =
  /(gặp|nói chuyện|trao đổi|tư vấn trực tiếp|kết nối).*(quản lý|chủ tiệm|nhân viên|người thật|tư vấn viên|bếp trưởng)|(quản lý|nhân viên|người thật).*(hỗ trợ|tư vấn|nói chuyện|giúp)/i;

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rateLimit = checkRateLimit(ip);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Hệ thống ghi nhận quá nhiều tin nhắn. Vui lòng đợi ${rateLimit.retryAfterSeconds}s trước khi gửi tiếp.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        }
      );
    }

    const body = await req.json();
    const { sessionId, content, token } = body;
    const headerToken = req.headers.get("x-chat-token");
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : null;
    const activeToken = headerToken || bearerToken || token;

    if (!sessionId || typeof sessionId !== "string") {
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

    const text = typeof content === "string" ? content.trim() : "";
    if (!text) {
      return NextResponse.json(
        { success: false, message: "Nội dung tin nhắn không được để trống." },
        { status: 400 }
      );
    }

    // Max 500 chars limit per message
    const cleanText = text.slice(0, 500);

    const session = await prisma.chatSession.findUnique({
      where: { id: sessionId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy phiên chat tương ứng." },
        { status: 404 }
      );
    }

    // 1. Save customer's message
    const userMsg = await prisma.chatMessage.create({
      data: {
        sessionId,
        sender: "USER",
        senderName: session.customerName || "Khách hàng",
        content: cleanText,
      },
    });

    // 2. Check if customer wants to speak with human staff/manager
    const wantsHuman = HUMAN_REQUEST_REGEX.test(cleanText);

    if (wantsHuman && session.status !== "STAFF_ACTIVE") {
      const staffWaitingMsg =
        "Dạ Sweetie Cake xin ghi nhận yêu cầu ạ! Em đã gửi thông báo đến Quản lý tiệm. Quản lý sẽ vào phòng chat trực tiếp hỗ trợ anh/chị ngay nhé ạ! 👨‍🍳✨ Anh/chị vui lòng chờ giây lát trong khung chat này nha.";

      const aiNotice = await prisma.chatMessage.create({
        data: {
          sessionId,
          sender: "AI",
          senderName: "Trợ lý AI Bếp Bánh",
          content: staffWaitingMsg,
        },
      });

      await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          status: "WAITING_STAFF",
          lastMessage: cleanText,
          unreadAdminCount: { increment: 1 },
        },
      });

      return NextResponse.json({
        success: true,
        data: {
          userMessage: userMsg,
          aiMessage: aiNotice,
          sessionStatus: "WAITING_STAFF",
        },
      });
    }

    // 3. If session is already handled by staff or waiting for staff, don't trigger AI
    if (session.status === "WAITING_STAFF" || session.status === "STAFF_ACTIVE") {
      await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          lastMessage: cleanText,
          unreadAdminCount: { increment: 1 },
        },
      });

      return NextResponse.json({
        success: true,
        data: {
          userMessage: userMsg,
          aiMessage: null,
          sessionStatus: session.status,
          waitingForStaff: true,
        },
      });
    }

    // 4. Session is AI_ACTIVE: Call Gemini AI provider
    // Build context window from last 10 messages
    const contextMessages: AIMessage[] = session.messages.slice(-10).map((m: (typeof session.messages)[number]) => ({
      role: m.sender === "USER" ? "user" : "assistant",
      content: m.content,
    }));
    contextMessages.push({ role: "user", content: cleanText });

    const aiProvider = getAIProvider();
    const aiResponse = await aiProvider.chat({ messages: contextMessages });
    const replyMessage = aiResponse.message;

    // Save AI response to DB
    const aiMsg = await prisma.chatMessage.create({
      data: {
        sessionId,
        sender: "AI",
        senderName: "Trợ lý AI Bếp Bánh",
        content: replyMessage.content,
        products:
          replyMessage.products && replyMessage.products.length > 0
            ? JSON.stringify(replyMessage.products)
            : null,
      },
    });

    await prisma.chatSession.update({
      where: { id: sessionId },
      data: {
        lastMessage: replyMessage.content.slice(0, 100),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        userMessage: userMsg,
        aiMessage: {
          ...aiMsg,
          products: replyMessage.products,
        },
        sessionStatus: "AI_ACTIVE",
      },
    });
  } catch (error) {
    console.error("POST /api/chat/message error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi xử lý tin nhắn." },
      { status: 500 }
    );
  }
}
