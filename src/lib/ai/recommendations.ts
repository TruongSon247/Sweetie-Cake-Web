import { PRODUCT_VECTORS, calculateCosineSimilarity } from "./vector-search";
import { PRODUCTS } from "@/data/products";
import { Product } from "@/lib/types";

export interface RecommendationItem {
  product: Product;
  similarityScore: number; // 0 - 100
  reason: string;
  badge?: string;
}

/**
 * 1. SIMILAR PRODUCTS: Find cakes with highest flavor & texture vector similarity
 */
export function getSimilarProducts(
  productId: string,
  limit: number = 3
): RecommendationItem[] {
  const targetVecObj = PRODUCT_VECTORS[productId];
  if (!targetVecObj) {
    // Fallback: return other products in same category
    const current = PRODUCTS.find((p) => p.id === productId);
    return PRODUCTS.filter((p) => p.id !== productId && p.categoryId === current?.categoryId)
      .slice(0, limit)
      .map((p) => ({
        product: p,
        similarityScore: 85,
        reason: "Cùng phong cách và danh mục bánh",
        badge: "Tương đồng",
      }));
  }

  const scored: RecommendationItem[] = [];

  for (const product of PRODUCTS) {
    if (product.id === productId) continue;

    const candidateVecObj = PRODUCT_VECTORS[product.id];
    let sim = 0;
    if (candidateVecObj) {
      sim = calculateCosineSimilarity(targetVecObj.vector, candidateVecObj.vector);
    }

    // Determine reason based on high overlapping dimensions
    let reason = "Hương vị và kết cấu bánh có nét tương đồng hài hòa";
    if (targetVecObj.vector[0] > 0.5 && candidateVecObj?.vector[0]! > 0.5) {
      reason = "Cùng phong vị trái cây tươi thanh mát & ngọt dịu";
    } else if (targetVecObj.vector[1] > 0.5 && candidateVecObj?.vector[1]! > 0.5) {
      reason = "Dành riêng cho người yêu thích cacao & socola nguyên chất";
    } else if (targetVecObj.vector[2] > 0.5 || candidateVecObj?.vector[2]! > 0.5) {
      reason = "Vị thanh nhã nhẹ nhàng, lý tưởng cho tiệc trà chiều";
    } else if (targetVecObj.vector[6] > 0.5 && candidateVecObj?.vector[6]! > 0.5) {
      reason = "Độ ngọt nhẹ tinh tế, phù hợp chế độ healthy";
    }

    scored.push({
      product,
      similarityScore: Math.round(sim * 100),
      reason,
      badge: sim > 0.7 ? "Khớp gu 90%+" : "Gợi ý tương đồng",
    });
  }

  return scored.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, limit);
}

/**
 * 2. PAIRING PRODUCTS: Complementary cross-sell recommendations for a complete party
 */
export function getPairingProducts(
  productId: string,
  limit: number = 3
): RecommendationItem[] {
  const pairingMap: Record<
    string,
    { pairId: string; reason: string; badge: string }[]
  > = {
    // Strawberry Shortcake -> Pair with Bento mini & Matcha tea
    "cake-strawberry-shortcake": [
      {
        pairId: "cake-korean-bento",
        reason: "Combo tiệc hoàn hảo: Bánh sinh nhật chính & Bánh mini làm quà tặng bất ngờ",
        badge: "Combo Hot",
      },
      {
        pairId: "cake-uji-matcha",
        reason: "Cân bằng vị giác: Vị ngọt ngào dâu tây kết hợp vị đắng thanh của Matcha Uji",
        badge: "Tiệc Trà",
      },
      {
        pairId: "cake-mango-passion",
        reason: "Bộ đôi hoa quả nhiệt đới tươi mát cho bữa tiệc mùa hè",
        badge: "Thanh Mát",
      },
    ],
    // Valrhona Chocolate -> Pair with refreshing fruit/tea cakes to balance sweetness
    "cake-valrhona-chocolate": [
      {
        pairId: "cake-uji-matcha",
        reason: "Thanh lọc vị giác: Vị trà xanh Nhật Bản giúp giải ngấy sau lớp socola 70% đậm đà",
        badge: "Chuyên Gia Khuyên Dùng",
      },
      {
        pairId: "cake-mango-passion",
        reason: "Tương phản bùng nổ: Sốt chanh leo chua nhẹ hòa quyện tuyệt vời cùng socola đen",
        badge: "Vị Giác Hoàn Hảo",
      },
      {
        pairId: "cake-korean-bento",
        reason: "Tặng kèm bạn bè trong tiệc sinh nhật thân mật",
        badge: "Quà Tặng",
      },
    ],
    // Uji Matcha Zen -> Pair with Strawberry shortcake & Valrhona
    "cake-uji-matcha": [
      {
        pairId: "cake-strawberry-shortcake",
        reason: "Bộ đôi màu sắc may mắn Đỏ & Xanh truyền thống Nhật - Pháp đầy tinh tế",
        badge: "Song Hỷ",
      },
      {
        pairId: "cake-valrhona-chocolate",
        reason: "Trà xanh & Socola đen: Sự hòa hợp kinh điển của giới bánh ngọt cao cấp",
        badge: "Đẳng Cấp",
      },
      {
        pairId: "cake-korean-bento",
        reason: "Bánh mini xinh xắn cho thành viên thích chụp ảnh check-in",
        badge: "Check-in",
      },
    ],
    // Luxury Wedding -> Pair with individual bento cakes for guests
    "cake-luxury-wedding": [
      {
        pairId: "cake-korean-bento",
        reason: "Bánh quà tặng cảm ơn (Thank You Gift) riêng cho từng bàn tiệc VIP",
        badge: "Tiệc Cưới VIP",
      },
      {
        pairId: "cake-strawberry-shortcake",
        reason: "Bổ sung vị kem tươi trái cây nhẹ nhàng cho tiệc gia đình thân mật",
        badge: "Gia Đình",
      },
      {
        pairId: "cake-valrhona-chocolate",
        reason: "Tạo góc tráng miệng sang trọng với sắc đen huyền bí dát vàng 24k",
        badge: "Dát Vàng 24K",
      },
    ],
    // Mango Passion Healthy -> Pair with Uji Matcha & Strawberry
    "cake-mango-passion": [
      {
        pairId: "cake-uji-matcha",
        reason: "Thực đơn thuần tự nhiên: Trà xanh hữu cơ & Trái cây thanh mát ít calo",
        badge: "Healthy Choice",
      },
      {
        pairId: "cake-strawberry-shortcake",
        reason: "Thêm lựa chọn kem tươi truyền thống cho khách mời hảo ngọt",
        badge: "Đa Dạng",
      },
      {
        pairId: "cake-korean-bento",
        reason: "Bánh kem mini tiện lợi cho tiệc dã ngoại ngoài trời",
        badge: "Picnic",
      },
    ],
    // Korean Bento -> Pair with main cakes
    "cake-korean-bento": [
      {
        pairId: "cake-strawberry-shortcake",
        reason: "Nâng cấp bữa tiệc lớn khi có thêm bạn bè tham gia",
        badge: "Nâng Cấp Tiệc",
      },
      {
        pairId: "cake-valrhona-chocolate",
        reason: "Thêm lựa chọn socola đậm vị cho người thương yêu thích vị đắng",
        badge: "Lãng Mạn",
      },
      {
        pairId: "cake-mango-passion",
        reason: "Kèm theo bánh healthy cho thành viên đang ăn kiêng giữ dáng",
        badge: "Eat Clean",
      },
    ],
  };

  const pairings = pairingMap[productId];
  if (!pairings) {
    return getSimilarProducts(productId, limit);
  }

  const results: RecommendationItem[] = [];
  for (const item of pairings) {
    const prod = PRODUCTS.find((p) => p.id === item.pairId);
    if (prod) {
      results.push({
        product: prod,
        similarityScore: 95,
        reason: item.reason,
        badge: item.badge,
      });
    }
  }

  return results.slice(0, limit);
}

/**
 * 3. PERSONALIZED RECOMMENDATIONS: Based on user's recent browsing history
 */
export function getPersonalizedRecommendations(
  viewedIds: string[] = [],
  limit: number = 4
): RecommendationItem[] {
  // If user has not viewed any items yet, return best-sellers
  if (viewedIds.length === 0) {
    return PRODUCTS.filter((p) => p.isBestSeller || p.isFeatured)
      .slice(0, limit)
      .map((p) => ({
        product: p,
        similarityScore: 98,
        reason: "Mẫu bánh Signature bán chạy nhất được đông đảo khách hàng yêu thích",
        badge: "Best Seller",
      }));
  }

  // Calculate composite user taste preference vector
  const validVectors: number[][] = [];
  for (const id of viewedIds) {
    if (PRODUCT_VECTORS[id]) {
      validVectors.push(PRODUCT_VECTORS[id].vector);
    }
  }

  if (validVectors.length === 0) {
    return PRODUCTS.slice(0, limit).map((p) => ({
      product: p,
      similarityScore: 90,
      reason: "Gợi ý thịnh hành tuần này từ Bếp Trưởng",
      badge: "Xu Hướng",
    }));
  }

  const userTasteVector = new Array(validVectors[0].length).fill(0);
  for (const vec of validVectors) {
    for (let i = 0; i < vec.length; i++) {
      userTasteVector[i] += vec[i] / validVectors.length;
    }
  }

  const scored: RecommendationItem[] = [];
  for (const product of PRODUCTS) {
    const pVec = PRODUCT_VECTORS[product.id];
    let sim = 0.5;
    if (pVec) {
      sim = calculateCosineSimilarity(userTasteVector, pVec.vector);
    }

    const isAlreadyViewed = viewedIds.includes(product.id);
    let reason = "Phù hợp với gu thưởng thức và các mẫu bánh bạn vừa xem";
    if (isAlreadyViewed) {
      reason = "Bánh bạn vừa xem gần đây";
    }

    scored.push({
      product,
      similarityScore: Math.round(sim * 100),
      reason,
      badge: isAlreadyViewed ? "Đã Xem" : "Dành Cho Bạn",
    });
  }

  // Prioritize unviewed items with highest taste match, then viewed items
  return scored
    .sort((a, b) => {
      const aViewed = viewedIds.includes(a.product.id) ? 1 : 0;
      const bViewed = viewedIds.includes(b.product.id) ? 1 : 0;
      if (aViewed !== bViewed) return aViewed - bViewed;
      return b.similarityScore - a.similarityScore;
    })
    .slice(0, limit);
}
