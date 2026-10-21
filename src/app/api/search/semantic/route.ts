import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const query = searchParams.get("q")?.trim() || "";

    if (!query) {
      return NextResponse.json({ success: true, data: [] });
    }

    const q = query.toLowerCase();

    // Fetch all active products
    const products = await prisma.product.findMany({
      include: {
        category: true,
        variants: true,
      },
    });

    // Semantic Intent Mapping & Relevance Scoring
    const scored = products.map((product: (typeof products)[number]) => {
      let score = 0;
      const matchedReasons: string[] = [];

      const nameLower = product.name.toLowerCase();
      const descLower = product.description.toLowerCase();
      const shortDescLower = product.shortDescription.toLowerCase();
      const catLower = product.category.name.toLowerCase();
      let ingredientsLower = "";
      try {
        const ingr = JSON.parse(product.ingredients);
        if (Array.isArray(ingr)) ingredientsLower = ingr.join(" ").toLowerCase();
      } catch {
        ingredientsLower = product.ingredients.toLowerCase();
      }

      // Exact substring match (high score)
      if (nameLower.includes(q)) {
        score += 50;
        matchedReasons.push("Tên bánh khớp trực tiếp");
      }
      if (shortDescLower.includes(q) || descLower.includes(q)) {
        score += 30;
        matchedReasons.push("Mô tả sản phẩm phù hợp");
      }
      if (ingredientsLower.includes(q)) {
        score += 25;
        matchedReasons.push("Chứa thành phần tìm kiếm");
      }

      // Semantic Intent: "ít ngọt", "ăn kiêng", "diet", "healthy", "tiểu đường"
      if (
        q.includes("ít ngọt") ||
        q.includes("ăn kiêng") ||
        q.includes("diet") ||
        q.includes("healthy") ||
        q.includes("tiểu đường") ||
        q.includes("giảm béo")
      ) {
        if (product.categoryId === "banh-healthy-diet") {
          score += 45;
          matchedReasons.push("Dòng bánh Healthy & Ăn kiêng chuẩn chỉ");
        }
        if (ingredientsLower.includes("isomalt") || descLower.includes("ít ngọt") || descLower.includes("thanh")) {
          score += 25;
          matchedReasons.push("Độ ngọt thanh nhẹ");
        }
      }

      // Semantic Intent: "trẻ em", "bé", "thôi nôi", "sinh nhật bé"
      if (
        q.includes("trẻ em") ||
        q.includes("bé") ||
        q.includes("thôi nôi") ||
        q.includes("công chúa") ||
        q.includes("hoạt hình")
      ) {
        if (product.categoryId === "banh-sinh-nhat" || product.categoryId === "banh-mini-bento") {
          score += 25;
          matchedReasons.push("Phù hợp tiệc sinh nhật trẻ em");
        }
        if (nameLower.includes("strawberry") || nameLower.includes("bento")) {
          score += 20;
          matchedReasons.push("Màu sắc tươi vui, dễ thương");
        }
      }

      // Semantic Intent: "trà", "matcha", "nhật", "đắng thanh", "thanh mát"
      if (
        q.includes("trà") ||
        q.includes("matcha") ||
        q.includes("đắng") ||
        q.includes("nhật") ||
        q.includes("thanh mát")
      ) {
        if (nameLower.includes("matcha") || ingredientsLower.includes("uji") || ingredientsLower.includes("trà")) {
          score += 40;
          matchedReasons.push("Hương vị trà xanh Uji Kyoto thanh mát");
        }
      }

      // Semantic Intent: "socola", "chocolate", "đậm vị", "ngọt đắng"
      if (
        q.includes("socola") ||
        q.includes("chocolate") ||
        q.includes("đậm") ||
        q.includes("đen") ||
        q.includes("cacao")
      ) {
        if (nameLower.includes("chocolate") || nameLower.includes("valrhona") || ingredientsLower.includes("cacao")) {
          score += 45;
          matchedReasons.push("Socola đen Valrhona 70% nguyên chất");
        }
      }

      // Semantic Intent: "cưới", "kỷ niệm", "sang trọng", "hoa tươi", "lãng mạn"
      if (
        q.includes("cưới") ||
        q.includes("wedding") ||
        q.includes("kỷ niệm") ||
        q.includes("lãng mạn") ||
        q.includes("hoa tươi")
      ) {
        if (product.categoryId === "banh-cuoi-ky-niem") {
          score += 50;
          matchedReasons.push("Dòng bánh cưới & kỷ niệm nghệ thuật");
        }
      }

      // Semantic Intent: "dị ứng", "không cồn", "trái cây", "hoa quả", "chua ngọt"
      if (q.includes("trái cây") || q.includes("hoa quả") || q.includes("xoài") || q.includes("chanh leo") || q.includes("dâu")) {
        if (nameLower.includes("strawberry") || nameLower.includes("mango") || nameLower.includes("passion")) {
          score += 35;
          matchedReasons.push("Sử dụng hoa quả tươi tự nhiên");
        }
      }

      // Format images
      let images: string[] = [];
      try {
        images = JSON.parse(product.images);
      } catch {
        images = [product.images];
      }

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        categoryId: product.categoryId,
        categoryName: product.category.name,
        basePrice: product.basePrice,
        images,
        shortDescription: product.shortDescription,
        stock: product.stock,
        rating: product.rating,
        score,
        matchedReasons: Array.from(new Set(matchedReasons)),
      };
    });

    // Filter items with positive score and sort descending
    const results = scored
      .filter((item: (typeof scored)[number]) => item.score > 0)
      .sort((a: (typeof scored)[number], b: (typeof scored)[number]) => b.score - a.score);

    return NextResponse.json({
      success: true,
      query,
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error("GET /api/search/semantic error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi khi tìm kiếm ngữ nghĩa." },
      { status: 500 }
    );
  }
}
