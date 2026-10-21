import { NextRequest, NextResponse } from "next/server";
import {
  getSimilarProducts,
  getPairingProducts,
  getPersonalizedRecommendations,
} from "@/lib/ai/recommendations";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const type = (searchParams.get("type") || "similar").toLowerCase();
    const productId = searchParams.get("productId") || "";
    const viewedIdsParam = searchParams.get("viewedIds") || "";
    const limit = Math.min(10, Math.max(1, parseInt(searchParams.get("limit") || "4", 10)));

    let results: any[] = [];

    switch (type) {
      case "similar":
        if (!productId) {
          return NextResponse.json(
            { success: false, message: "Thiếu tham số productId cho loại gợi ý similar." },
            { status: 400 }
          );
        }
        results = getSimilarProducts(productId, limit);
        break;

      case "pairing":
        if (!productId) {
          return NextResponse.json(
            { success: false, message: "Thiếu tham số productId cho loại gợi ý pairing." },
            { status: 400 }
          );
        }
        results = getPairingProducts(productId, limit);
        break;

      case "personalized": {
        const viewedIds = viewedIdsParam
          ? viewedIdsParam.split(",").map((s) => s.trim()).filter(Boolean)
          : [];
        results = getPersonalizedRecommendations(viewedIds, limit);
        break;
      }

      default:
        return NextResponse.json(
          { success: false, message: `Loại gợi ý "${type}" không hợp lệ. Chọn: similar, pairing, hoặc personalized.` },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      type,
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error("GET /api/recommendations error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải gợi ý đề xuất bánh." },
      { status: 500 }
    );
  }
}
