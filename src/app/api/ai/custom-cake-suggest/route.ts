import { NextRequest, NextResponse } from "next/server";
import { AIProviderFactory, checkRateLimit } from "@/lib/ai/provider";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rateCheck = checkRateLimit(ip, 10, 60000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Thao tác quá nhanh. Vui lòng đợi ${rateCheck.retryAfterSeconds} giây rồi thử lại.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { prompt = "", imageBase64 } = body;

    if (!prompt.trim() && !imageBase64) {
      return NextResponse.json(
        {
          success: false,
          message: "Vui lòng nhập mô tả ý tưởng hoặc tải lên ảnh mẫu bánh.",
        },
        { status: 400 }
      );
    }

    const provider = AIProviderFactory.getProvider();
    const suggestion = await provider.analyzeCustomCake({
      prompt: prompt.trim(),
      imageBase64,
    });

    return NextResponse.json({
      success: true,
      data: suggestion,
    });
  } catch (error) {
    console.error("POST /api/ai/custom-cake-suggest error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Không thể phân tích yêu cầu bánh. Vui lòng thử lại hoặc điền trực tiếp vào form.",
      },
      { status: 500 }
    );
  }
}
