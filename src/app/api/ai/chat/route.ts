import { NextRequest, NextResponse } from "next/server";
import { AIProviderFactory, checkRateLimit } from "@/lib/ai/provider";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local_user";
    if (!checkRateLimit(ip, 30, 60000)) {
      return NextResponse.json(
        {
          success: false,
          message: "Bạn đã gửi tin nhắn quá nhanh. Vui lòng đợi trong giây lát!",
        },
        { status: 429 }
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

    const provider = AIProviderFactory.getProvider();
    const response = await provider.chat({ messages });

    return NextResponse.json({
      success: true,
      message: response.message,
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
