/**
 * Bakery Semantic Vector Search Engine
 * Sweetie Cake Haute Pâtisserie
 * 
 * 16-Dimensional Feature Vector Space:
 * - Flavors (6): fruit_berry, chocolate_cacao, tea_matcha, cheese_dairy, vanilla_sweet, nut_caramel
 * - Dietary (3): low_sugar, gluten_free, plant_healthy
 * - Occasion (5): birthday, wedding_anniversary, romantic_date, kids_cute, afternoon_tea
 * - Form & Tier (2): mini_bento, luxury_tier
 */

export interface ProductVector {
  id: string;
  name: string;
  category: string;
  vector: number[]; // 16-dim normalized vector
  tags: string[];
}

export const VECTOR_DIMENSIONS = [
  "fruit_berry",        // 0
  "chocolate_cacao",    // 1
  "tea_matcha",          // 2
  "cheese_dairy",       // 3
  "vanilla_sweet",      // 4
  "nut_caramel",        // 5
  "low_sugar",          // 6
  "gluten_free",        // 7
  "plant_healthy",      // 8
  "birthday",           // 9
  "wedding_anniversary",// 10
  "romantic_date",      // 11
  "kids_cute",          // 12
  "afternoon_tea",      // 13
  "mini_bento",         // 14
  "luxury_tier",        // 15
] as const;

export type VectorDimension = (typeof VECTOR_DIMENSIONS)[number];

/**
 * Pre-computed dense vectors for Sweetie Cake catalog
 */
export const PRODUCT_VECTORS: Record<string, ProductVector> = {
  "cake-strawberry-shortcake": {
    id: "cake-strawberry-shortcake",
    name: "Strawberry Chantilly Crown",
    category: "banh-sinh-nhat",
    // fruit(0.95), choc(0), matcha(0), cheese(0.5), vani(0.9), nut(0.2), low_sug(0.4), gluten(0), plant(0.5), bday(0.95), wedding(0.4), romantic(0.9), kids(0.7), tea(0.6), bento(0), lux(0.6)
    vector: [0.95, 0.0, 0.0, 0.5, 0.9, 0.2, 0.4, 0.0, 0.5, 0.95, 0.4, 0.9, 0.7, 0.6, 0.0, 0.6],
    tags: ["dâu tây", "kem tươi", "sinh nhật", "lãng mạn", "macaron", "chiffon", "vani"],
  },
  "cake-valrhona-chocolate": {
    id: "cake-valrhona-chocolate",
    name: "Valrhona Noir 70% Entremet",
    category: "banh-mousse-entremet",
    // fruit(0.3), choc(1.0), matcha(0), cheese(0.3), vani(0.2), nut(0.85), low_sug(0.3), gluten(0), plant(0.2), bday(0.8), wedding(0.6), romantic(0.85), kids(0.3), tea(0.75), bento(0), lux(0.9)
    vector: [0.3, 1.0, 0.0, 0.3, 0.2, 0.85, 0.3, 0.0, 0.2, 0.8, 0.6, 0.85, 0.3, 0.75, 0.0, 0.9],
    tags: ["socola", "chocolate đen", "valrhona", "hạt phỉ", "mousse", "dát vàng", "đắng thanh"],
  },
  "cake-uji-matcha": {
    id: "cake-uji-matcha",
    name: "Kyoto Uji Matcha Zen",
    category: "banh-mousse-entremet",
    // fruit(0), choc(0.3), matcha(1.0), cheese(0.7), vani(0.3), nut(0.2), low_sug(0.6), gluten(0), plant(0.5), bday(0.7), wedding(0.5), romantic(0.6), kids(0.2), tea(1.0), bento(0), lux(0.75)
    vector: [0.0, 0.3, 1.0, 0.7, 0.3, 0.2, 0.6, 0.0, 0.5, 0.7, 0.5, 0.6, 0.2, 1.0, 0.0, 0.75],
    tags: ["trà xanh", "matcha", "uji", "đậu đỏ", "mascarpone", "nhật bản", "thanh mát", "ít ngọt"],
  },
  "cake-luxury-wedding": {
    id: "cake-luxury-wedding",
    name: "Royal Ivory Floral Celebration",
    category: "banh-cuoi-ky-niem",
    // fruit(0.1), choc(0.3), matcha(0), cheese(0.8), vani(0.8), nut(0.2), low_sug(0.2), gluten(0), plant(0.1), bday(0.6), wedding(1.0), romantic(0.95), kids(0.1), tea(0.5), bento(0), lux(1.0)
    vector: [0.1, 0.3, 0.0, 0.8, 0.8, 0.2, 0.2, 0.0, 0.1, 0.6, 1.0, 0.95, 0.1, 0.5, 0.0, 1.0],
    tags: ["bánh cưới", "3 tầng", "kỷ niệm", "hoa hồng đường", "dát vàng", "xa hoa", "red velvet"],
  },
  "cake-mango-passion": {
    id: "cake-mango-passion",
    name: "Tropical Mango Passion Cheesecake",
    category: "banh-healthy-diet",
    // fruit(1.0), choc(0), matcha(0), cheese(0.9), vani(0.2), nut(0.7), low_sug(0.95), gluten(0.7), plant(0.9), bday(0.7), wedding(0.3), romantic(0.6), kids(0.6), tea(0.8), bento(0), lux(0.6)
    vector: [1.0, 0.0, 0.0, 0.9, 0.2, 0.7, 0.95, 0.7, 0.9, 0.7, 0.3, 0.6, 0.6, 0.8, 0.0, 0.6],
    tags: ["xoài", "chanh leo", "cheesecake", "healthy", "ăn kiêng", "ít calo", "yến mạch", "hạt điều"],
  },
  "cake-korean-bento": {
    id: "cake-korean-bento",
    name: "Pastel Lavender Bento Cake",
    category: "banh-mini-bento",
    // fruit(0.6), choc(0), matcha(0), cheese(0.4), vani(0.85), nut(0), low_sug(0.4), gluten(0), plant(0.2), bday(0.9), wedding(0.1), romantic(0.95), kids(0.95), tea(0.7), bento(1.0), lux(0.3)
    vector: [0.6, 0.0, 0.0, 0.4, 0.85, 0.0, 0.4, 0.0, 0.2, 0.9, 0.1, 0.95, 0.95, 0.7, 1.0, 0.3],
    tags: ["bento", "mini", "hàn quốc", "pastel", "viết chữ", "quà tặng", "sinh nhật bạn bè", "xinh xắn"],
  },
};

/**
 * Calculate Cosine Similarity between two vectors
 */
export function calculateCosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Parse human query string into 16-dimensional semantic intent vector
 */
export function extractQueryVector(query: string): {
  vector: number[];
  intentLabels: string[];
} {
  const q = query.toLowerCase().trim();
  const v = new Array(VECTOR_DIMENSIONS.length).fill(0);
  const intentLabels: string[] = [];

  // 0. Fruit / Berry
  if (
    q.includes("dâu") ||
    q.includes("strawberry") ||
    q.includes("trái cây") ||
    q.includes("hoa quả") ||
    q.includes("xoài") ||
    q.includes("mango") ||
    q.includes("chanh leo") ||
    q.includes("passion") ||
    q.includes("chua ngọt") ||
    q.includes("nhiệt đới") ||
    q.includes("mâm xôi")
  ) {
    v[0] = 0.95;
    intentLabels.push("Hương vị hoa quả tươi nhiệt đới");
  }

  // 1. Chocolate / Cacao
  if (
    q.includes("socola") ||
    q.includes("chocolate") ||
    q.includes("sô cô la") ||
    q.includes("cacao") ||
    q.includes("valrhona") ||
    q.includes("đen") ||
    q.includes("đắng") ||
    q.includes("đậm vị")
  ) {
    v[1] = 0.95;
    intentLabels.push("Socola đen nguyên chất đậm vị");
  }

  // 2. Matcha / Tea
  if (
    q.includes("matcha") ||
    q.includes("trà xanh") ||
    q.includes("uji") ||
    q.includes("kyoto") ||
    q.includes("đậu đỏ") ||
    q.includes("nhật") ||
    q.includes("thanh mát")
  ) {
    v[2] = 0.95;
    intentLabels.push("Hương vị Matcha trà xanh Uji Kyoto");
  }

  // 3. Cheese / Dairy
  if (
    q.includes("phô mai") ||
    q.includes("cheese") ||
    q.includes("cheesecake") ||
    q.includes("mascarpone") ||
    q.includes("kem béo") ||
    q.includes("ngậy")
  ) {
    v[3] = 0.85;
    intentLabels.push("Kem phô mai béo ngậy");
  }

  // 4. Vanilla / Chiffon
  if (q.includes("vani") || q.includes("vanilla") || q.includes("chiffon") || q.includes("bông lan") || q.includes("mềm")) {
    v[4] = 0.85;
  }

  // 5. Nut / Caramel
  if (q.includes("hạt") || q.includes("hạt phỉ") || q.includes("hạt điều") || q.includes("giòn") || q.includes("feuilletine")) {
    v[5] = 0.85;
    intentLabels.push("Hạt nướng giòn bùi thơm");
  }

  // 6. Low Sugar / Diet
  if (
    q.includes("ít ngọt") ||
    q.includes("ít đường") ||
    q.includes("ăn kiêng") ||
    q.includes("diet") ||
    q.includes("healthy") ||
    q.includes("tiểu đường") ||
    q.includes("giảm cân") ||
    q.includes("không béo") ||
    q.includes("ngọt thanh") ||
    q.includes("nhẹ")
  ) {
    v[6] = 0.95;
    intentLabels.push("Độ ngọt thanh nhẹ & Chế độ ăn kiêng");
  }

  // 7. Gluten Free
  if (q.includes("không gluten") || q.includes("gluten free") || q.includes("dị ứng bột")) {
    v[7] = 0.95;
    intentLabels.push("Thân thiện với người kiêng gluten");
  }

  // 8. Plant / Oats Healthy
  if (q.includes("yến mạch") || q.includes("hạt chia") || q.includes("sức khỏe") || q.includes("organic") || q.includes("tự nhiên")) {
    v[8] = 0.85;
  }

  // 9. Birthday
  if (q.includes("sinh nhật") || q.includes("birthday") || q.includes("thổi nến") || q.includes("tuổi")) {
    v[9] = 0.9;
    intentLabels.push("Phù hợp tiệc sinh nhật");
  }

  // 10. Wedding / Anniversary
  if (
    q.includes("cưới") ||
    q.includes("wedding") ||
    q.includes("kỷ niệm") ||
    q.includes("anniversary") ||
    q.includes("nhiều tầng") ||
    q.includes("2 tầng") ||
    q.includes("3 tầng") ||
    q.includes("sang trọng")
  ) {
    v[10] = 0.95;
    intentLabels.push("Tiệc cưới & Kỷ niệm sang trọng");
  }

  // 11. Romantic / Date
  if (
    q.includes("lãng mạn") ||
    q.includes("người yêu") ||
    q.includes("bạn gái") ||
    q.includes("bạn trai") ||
    q.includes("tặng nàng") ||
    q.includes("hồng") ||
    q.includes("tím") ||
    q.includes("tình yêu") ||
    q.includes("valentine")
  ) {
    v[11] = 0.9;
    intentLabels.push("Phong cách lãng mạn cho người thương");
  }

  // 12. Kids / Cute
  if (
    q.includes("bé") ||
    q.includes("trẻ em") ||
    q.includes("thôi nôi") ||
    q.includes("đáng yêu") ||
    q.includes("cute") ||
    q.includes("dễ thương") ||
    q.includes("hoạt hình")
  ) {
    v[12] = 0.9;
    intentLabels.push("Họa tiết xinh xắn, đáng yêu cho bé");
  }

  // 13. Afternoon Tea
  if (q.includes("trà chiều") || q.includes("uống trà") || q.includes("giải nhiệt") || q.includes("mùa hè") || q.includes("tráng miệng")) {
    v[13] = 0.85;
    intentLabels.push("Món tráng miệng hoàn hảo cho tiệc trà");
  }

  // 14. Mini / Bento
  if (
    q.includes("bento") ||
    q.includes("mini") ||
    q.includes("nhỏ") ||
    q.includes("1 người") ||
    q.includes("2 người") ||
    q.includes("hàn quốc") ||
    q.includes("viết chữ")
  ) {
    v[14] = 0.95;
    intentLabels.push("Bánh Bento Mini nhỏ gọn phong cách Hàn Quốc");
  }

  // 15. Luxury / High tier
  if (q.includes("cao cấp") || q.includes("dát vàng") || q.includes("nghệ thuật") || q.includes("xa hoa") || q.includes("hoàng gia")) {
    v[15] = 0.9;
    intentLabels.push("Tạo hình thủ công dát vàng xa hoa");
  }

  return { vector: v, intentLabels };
}

export interface HybridSearchResult {
  productId: string;
  name: string;
  category: string;
  cosineScore: number;
  keywordScore: number;
  finalScore: number;
  matchedReasons: string[];
}

/**
 * Perform Hybrid Search (Dense Cosine Similarity + Sparse Keyword Matching)
 */
export function performHybridSearch(
  query: string,
  products: any[]
): HybridSearchResult[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  const { vector: queryVec, intentLabels } = extractQueryVector(q);

  const results: HybridSearchResult[] = [];

  for (const product of products) {
    const pVecObj = PRODUCT_VECTORS[product.id];
    let cosine = 0;
    const reasons: string[] = [];

    if (pVecObj) {
      cosine = calculateCosineSimilarity(queryVec, pVecObj.vector);
    }

    // Sparse keyword matching
    let keywordScore = 0;
    const nameLower = (product.name || "").toLowerCase();
    const descLower = (product.description || "").toLowerCase();
    const shortDescLower = (product.shortDescription || "").toLowerCase();
    const catNameLower = (product.category?.name || product.categoryId || "").toLowerCase();

    let ingrText = "";
    try {
      const ingr = typeof product.ingredients === "string" ? JSON.parse(product.ingredients) : product.ingredients;
      if (Array.isArray(ingr)) ingrText = ingr.join(" ").toLowerCase();
    } catch {
      ingrText = String(product.ingredients || "").toLowerCase();
    }

    // Substring checks
    const queryTokens = q.split(/\s+/).filter((t) => t.length > 1);
    let matchedTokenCount = 0;

    for (const token of queryTokens) {
      if (nameLower.includes(token)) {
        keywordScore += 0.35;
        matchedTokenCount++;
      } else if (shortDescLower.includes(token) || descLower.includes(token)) {
        keywordScore += 0.2;
        matchedTokenCount++;
      } else if (ingrText.includes(token)) {
        keywordScore += 0.15;
        matchedTokenCount++;
      } else if (catNameLower.includes(token)) {
        keywordScore += 0.2;
        matchedTokenCount++;
      }
    }

    if (nameLower.includes(q)) {
      keywordScore += 0.4;
      reasons.push("Khớp trực tiếp tên bánh");
    }

    // Add relevant intent reasons based on high cosine overlaps
    if (pVecObj && cosine > 0.35) {
      for (const label of intentLabels) {
        if (!reasons.includes(label)) {
          reasons.push(label);
        }
      }
    }

    if (pVecObj && pVecObj.tags) {
      for (const tag of pVecObj.tags) {
        if (q.includes(tag) && !reasons.includes(`Hương vị đặc trưng: ${tag}`)) {
          reasons.push(`Hương vị đặc trưng: ${tag}`);
        }
      }
    }

    // Weighted Hybrid formula: 0.6 * Cosine + 0.4 * Keyword (normalized)
    const normalizedKeyword = Math.min(1.0, keywordScore);
    const finalScore = Number((0.6 * cosine + 0.4 * normalizedKeyword).toFixed(3));

    if (finalScore > 0.08 || matchedTokenCount > 0) {
      results.push({
        productId: product.id,
        name: product.name,
        category: product.category?.name || product.categoryId,
        cosineScore: Number(cosine.toFixed(3)),
        keywordScore: Number(normalizedKeyword.toFixed(3)),
        finalScore,
        matchedReasons: reasons.slice(0, 3), // Top 3 reasons
      });
    }
  }

  // Sort descending by finalScore
  return results.sort((a, b) => b.finalScore - a.finalScore);
}
