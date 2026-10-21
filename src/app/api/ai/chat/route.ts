import { NextRequest, NextResponse } from "next/server";
import { AIProviderFactory, checkRateLimit } from "@/lib/ai/provider";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

    // 1. Rate limiting: 10 calls per minute per IP (conserves 15 RPM free tier quota)
    const rateCheck = checkRateLimit(ip, 10, 60000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Dạ hệ thống trợ lý đang nhận nhiều câu hỏi cùng lúc. Anh/chị vui lòng đợi ${rateCheck.retryAfterSeconds} giây rồi nhắn lại cho em nhé ạ! 🎂`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
        }
      );
    }

    const body = await req.json();
    const { messages = [] } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { success: false, message: "Danh sách tin nhắn không hợp lệ." },
        { status: 400 }
      );
    }

    // 2. Input length defense: prevent excessive token usage or giant prompt injection
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (lastUserMsg && typeof lastUserMsg.content === "string" && lastUserMsg.content.length > 500) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Dạ câu hỏi của anh/chị hơi dài (vượt quá 500 ký tự). Anh/chị vui lòng rút gọn lại để Bếp Trưởng Sweetie Cake tư vấn nhanh nhất nhé ạ! 🎂",
        },
        { status: 400 }
      );
    }

    // 3. Limit conversation window to prevent quota drain
    const trimmedMessages = messages.slice(-10);

    const provider = AIProviderFactory.getProvider();
    const response = await provider.chat({ messages: trimmedMessages });

    return NextResponse.json({
      success: true,
      message: response.message,
      provider: provider.name,
    });
  } catch (error) {
    console.error("POST /api/ai/chat error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Dạ hệ thống trợ lý tạm thời bận, anh/chị vui lòng thử lại sau ít phút ạ! 🎂",
      },
      { status: 500 }
    );
  }
}
