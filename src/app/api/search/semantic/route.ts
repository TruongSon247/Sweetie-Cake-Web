import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PRODUCTS } from "@/data/products";
import { performHybridSearch } from "@/lib/ai/vector-search";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const query = searchParams.get("q")?.trim() || "";

    if (!query) {
      return NextResponse.json({ success: true, data: [] });
    }

    // 1. Fetch products from database
    let products: any[] = [];
    try {
      products = await prisma.product.findMany({
        where: { isActive: true },
        include: {
          category: true,
          variants: true,
        },
      });
    } catch {}

    // Fallback to static PRODUCTS if DB is empty
    if (!products || products.length === 0) {
      products = PRODUCTS.map((p) => ({
        ...p,
        category: { id: p.categoryId, name: p.categoryId },
      }));
    }

    // 2. Execute Hybrid Search (Dense 16-dim Cosine Similarity + Sparse Keyword Matching)
    const hybridRanked = performHybridSearch(query, products);
    const scoreMap = new Map(hybridRanked.map((item) => [item.productId, item]));

    // 3. Format results with full product data
    const matchedProducts = products
      .filter((p) => scoreMap.has(p.id))
      .map((product) => {
        const hybrid = scoreMap.get(product.id)!;
        const normalizedScore = Math.round(hybrid.finalScore * 100);

        let images: string[] = [];
        try {
          images = typeof product.images === "string" ? JSON.parse(product.images) : product.images;
        } catch {
          images = Array.isArray(product.images) ? product.images : [product.images];
        }

        return {
          id: product.id,
          name: product.name,
          slug: product.slug,
          categoryId: product.categoryId,
          categoryName: product.category?.name || product.categoryId,
          basePrice: product.basePrice,
          images,
          shortDescription: product.shortDescription,
          stock: product.stock,
          rating: product.rating,
          score: normalizedScore,
          matchedReasons: hybrid.matchedReasons,
          cosineScore: hybrid.cosineScore,
          keywordScore: hybrid.keywordScore,
        };
      })
      .sort((a, b) => b.score - a.score);

    return NextResponse.json({
      success: true,
      query,
      count: matchedProducts.length,
      data: matchedProducts,
    });
  } catch (error) {
    console.error("GET /api/search/semantic error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tìm kiếm vector ngữ nghĩa." },
      { status: 500 }
    );
  }
}
