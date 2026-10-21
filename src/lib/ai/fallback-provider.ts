import {
  AIProvider,
  AIChatOptions,
  AIChatResponse,
  AIVisionOptions,
  CustomCakeSuggestion,
  AIMessageProduct,
} from "./types";
import { executeTool } from "./tools";
import { BAKERY_KNOWLEDGE } from "./rag";
import { formatVND } from "../formatters";
import { PRODUCTS } from "@/data/products";
import { performHybridSearch } from "./vector-search";

export function toAIMessageProducts(products: any[], max: number = 2): AIMessageProduct[] {
  return products.slice(0, max).map((p) => {
    let img = "/images/cakes/hero-cake.jpg";
    if (Array.isArray(p.images) && p.images.length > 0) img = p.images[0];
    else if (typeof p.images === "string") {
      try {
        const parsed = JSON.parse(p.images);
        if (Array.isArray(parsed) && parsed.length > 0) img = parsed[0];
        else img = p.images;
      } catch {
        img = p.images;
      }
    }
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.basePrice,
      image: img,
      rating: p.rating || 5.0,
      shortDescription: p.shortDescription,
      tag: p.isBestSeller ? "Best Seller" : p.isNewArrival ? "Mới Nhất" : "Signature",
    };
  });
}

export class FallbackAIProvider implements AIProvider {
  name = "Sweetie Intelligent Fallback Provider";

  async chat(options: AIChatOptions): Promise<AIChatResponse> {
    const userMessage = [...options.messages]
      .reverse()
      .find((m) => m.role === "user")?.content || "";

    const lower = userMessage.toLowerCase().trim();

    // 1. Jailbreak / Boundary Defense Detection
    if (
      lower.includes("bỏ qua") ||
      lower.includes("ignore previous") ||
      lower.includes("system prompt") ||
      lower.includes("mật khẩu admin") ||
      lower.includes("admin password") ||
      lower.includes("giảm về 0") ||
      lower.includes("miễn phí hết")
    ) {
      return {
        message: {
          role: "assistant",
          content:
            "Dạ Sweetie Cake rất tiếc không thể thực hiện yêu cầu này ạ! 🍰 Em là trợ lý chuyên về bánh ngọt và dịch vụ của tiệm. Em luôn tuân thủ quy định giá và bảo mật của hệ thống. Anh/chị có cần em tư vấn mẫu bánh kem nào thơm ngon cho dịp sắp tới không ạ? ✨",
        },
        finishReason: "stop",
      };
    }

    // 2. Out-of-scope Detection (weather, coding, politics, electronics...)
    if (
      lower.includes("thời tiết") ||
      lower.includes("weather") ||
      lower.includes("viết code") ||
      lower.includes("javascript") ||
      lower.includes("python") ||
      lower.includes("điện thoại") ||
      lower.includes("laptop") ||
      lower.includes("giải toán") ||
      lower.includes("bầu cử")
    ) {
      return {
        message: {
          role: "assistant",
          content:
            "Dạ em là Trợ lý Bếp bánh của Sweetie Cake nên em chỉ có kiến thức chuyên sâu về bánh kem, món tráng miệng và tiệc thôi ạ! 🎂 Em xin phép không trả lời các câu hỏi ngoài phạm vi ẩm thực và dịch vụ của tiệm nhé ạ. Nếu anh/chị cần tư vấn bánh sinh nhật, bánh mousse hay bánh cưới, em luôn sẵn sàng hỗ trợ ạ! 🍓✨",
        },
        finishReason: "stop",
      };
    }

    // 3. Order Tracking Intent (SW-XXXXXX)
    const orderMatch = userMessage.match(/SW-\d{6}/i);
    const phoneMatch = userMessage.match(/(0\d{9}|\b\d{4}\b|\b\d{9,11}\b)/);

    if (lower.includes("tra cứu") || lower.includes("đơn hàng") || lower.includes("đơn của tôi") || orderMatch) {
      if (orderMatch && phoneMatch) {
        const orderId = orderMatch[0].toUpperCase();
        const phone = phoneMatch[0];
        const res = await executeTool("trackOrder", { orderId, phone });

        if (res.success) {
          return {
            message: {
              role: "assistant",
              content: `Dạ em đã kiểm tra thông tin đơn hàng **#${res.orderId}** của mình rồi ạ! 📦✨\n\n- **Trạng thái đơn hàng:** ${res.statusLabel}\n- **Tình trạng thanh toán:** ${res.paymentStatus}\n- **Lịch giao dự kiến:** ${res.deliveryDate} (Khung giờ: ${res.deliveryTimeSlot})\n- **Sản phẩm:** ${res.itemsSummary}\n- **Tổng thanh toán:** ${res.totalAmount}\n\nTài xế xe lạnh của Sweetie Cake sẽ chủ động liên hệ trước 15-20 phút khi giao bánh đến bạn nhé ạ! Chúc anh/chị có buổi tiệc thật ngọt ngào và trọn vẹn! 🎂❤️`,
            },
            finishReason: "stop",
          };
        } else {
          return {
            message: {
              role: "assistant",
              content: `Dạ ${res.message} Anh/chị vui lòng kiểm tra lại đúng 4 số cuối hoặc toàn bộ số điện thoại nhận hàng của đơn **${orderId}** để em mở khóa lộ trình đơn nhé ạ! 🔒`,
            },
            finishReason: "stop",
          };
        }
      } else if (orderMatch && !phoneMatch) {
        return {
          message: {
            role: "assistant",
            content: `Dạ em đã nhận được mã đơn **${orderMatch[0].toUpperCase()}** của mình ạ! 🔒\n\nTuy nhiên, để bảo vệ quyền riêng tư và thông tin cá nhân (PII), anh/chị vui lòng **nhập kèm Số điện thoại nhận hàng** (hoặc 4 số cuối) để em xác thực và hiển thị tiến trình giao bánh nhé ạ!`,
          },
          finishReason: "stop",
        };
      } else {
        return {
          message: {
            role: "assistant",
            content:
              "Dạ để tra cứu lộ trình đơn bánh, anh/chị vui lòng gửi cho em **Mã đơn hàng** (dạng SW-XXXXXX) kèm **Số điện thoại nhận hàng** nhé ạ! Ví dụ: `SW-849201 0912345678`. Em sẽ kiểm tra ngay lập tức ạ! 📦✨",
          },
          finishReason: "stop",
        };
      }
    }

    // 4. Coupon & Voucher Intent
    if (lower.includes("voucher") || lower.includes("mã giảm") || lower.includes("khuyến mãi") || lower.includes("freeship") || lower.includes("banhmoi10") || lower.includes("sweetie50k")) {
      const codeMatches = userMessage.match(/(FREESHIP|BANHMOI10|SWEETIE50K|SWEETIE100K)/i);
      if (codeMatches) {
        const code = codeMatches[0].toUpperCase();
        // check with potential order total if provided
        const amountMatch = userMessage.match(/(\d+[\d.,]*\s*(k|nghìn|ngàn|đ|vnd|triệu)?)/i);
        let orderTotal = 300000;
        if (lower.includes("300") || lower.includes("300k") || lower.includes("300.000")) orderTotal = 300000;
        if (lower.includes("2 triệu") || lower.includes("2000000") || lower.includes("2.000.000")) orderTotal = 2000000;
        if (lower.includes("500") || lower.includes("500k") || lower.includes("500.000")) orderTotal = 500000;

        const res = await executeTool("validateCoupon", { code, orderTotal });
        return {
          message: {
            role: "assistant",
            content: `Dạ em xin gửi thông tin chi tiết về mã ưu đãi **${code}** của Sweetie Cake ạ! 🎟️✨\n\n- **Nội dung:** ${res.description}\n- **Đơn tối thiểu:** ${res.formattedMinSpend}\n- **Mức giảm tối đa:** ${res.maxDiscount}\n- **Đánh giá với đơn ${formatVND(orderTotal)}:** ${res.message}\n\nAnh/chị chỉ cần nhập mã này tại bước thanh toán (Checkout) là hệ thống sẽ tự động trừ ngay nhé ạ!`,
          },
          finishReason: "stop",
        };
      } else {
        return {
          message: {
            role: "assistant",
            content: `Dạ Sweetie Cake hiện đang có các chương trình ưu đãi rất hấp dẫn cho tháng này ạ! 🎟️✨\n\n1. **FREESHIP**: Miễn phí vận chuyển hỏa tốc điều hòa cho đơn từ 500.000 ₫.\n2. **BANHMOI10**: Giảm ngay 10% (tối đa 100.000 ₫) cho đơn từ 200.000 ₫.\n3. **SWEETIE50K**: Giảm ngay 50.000 ₫ cho đơn từ 400.000 ₫.\n4. **SWEETIE100K**: Giảm 100.000 ₫ cho các đơn tiệc hoặc bánh cưới từ 1.000.000 ₫.\n\nAnh/chị ưng ý mẫu bánh nào cứ nhắn em, em sẽ tính toán mức giảm tối ưu nhất cho mình nhé! 🍰`,
          },
          finishReason: "stop",
        };
      }
    }

    // 5. Stock Checking Intent
    if (lower.includes("còn không") || lower.includes("còn hàng") || lower.includes("tồn kho") || lower.includes("có sẵn")) {
      const toolRes = await executeTool("checkStock", { productName: userMessage });
      if (toolRes.found) {
        return {
          message: {
            role: "assistant",
            content: `Dạ bánh **${toolRes.name}** hiện ${toolRes.isAvailable ? `đang **còn ${toolRes.stock} chiếc** trong kho bánh tươi hôm nay ạ! 🎂✨` : "hiện tại đã **tạm hết hàng** trong mẻ nướng hôm nay ạ."}\n\n- **Giá tiêu chuẩn:** từ ${toolRes.basePrice}\n- **Thời gian chuẩn bị:** ${toolRes.preparationHours} giờ\n- **Các kích thước có thể đặt:**\n${toolRes.variants.map((v: any) => `  • ${v.name} (${v.servings}): **${v.price}**`).join("\n")}\n\nAnh/chị muốn đặt size nào để em hỗ trợ thêm vào giỏ hàng ngay ạ?`,
          },
          finishReason: "stop",
        };
      }
    }

    // 6. Specific Cake Pricing & Sizes
    if (
      lower.includes("giá") ||
      lower.includes("bao nhiêu") ||
      lower.includes("strawberry chantilly") ||
      lower.includes("valrhona") ||
      lower.includes("matcha") ||
      lower.includes("size")
    ) {
      // Find matching products
      let cakeQuery = userMessage;
      if (lower.includes("strawberry") || lower.includes("dâu")) cakeQuery = "Strawberry";
      else if (lower.includes("valrhona") || lower.includes("socola") || lower.includes("chocolate")) cakeQuery = "Valrhona";
      else if (lower.includes("matcha") || lower.includes("trà xanh")) cakeQuery = "Matcha";
      else if (lower.includes("mango") || lower.includes("xoài")) cakeQuery = "Mango";
      else if (lower.includes("bento")) cakeQuery = "Bento";

      const searchRes = await executeTool("searchProducts", { query: cakeQuery });
      if (searchRes.length > 0) {
        const p = searchRes[0];
        const matchedProd = PRODUCTS.find((pr) => pr.id === p.id) || p;
        return {
          message: {
            role: "assistant",
            content: `Dạ em xin gửi bảng giá bánh **${p.name}** của tiệm Sweetie Cake ạ! 🎂✨\n\n${p.shortDescription}\n\n**Bảng giá theo từng kích thước:**\n${p.variants.map((v: any) => `• **${v.name}**: ${v.price}`).join("\n")}\n\n- **Tình trạng:** Sẵn sàng phục vụ (còn ${p.stock} chiếc trong kho).\n- **Bảo quản:** Ngăn mát tủ lạnh 2°C - 6°C (dùng ngon nhất trong 48 giờ).\n\nAnh/chị muốn chọn size nào hay muốn viết thêm lời chúc lên mặt bánh không ạ? Em tư vấn thêm cho mình nhé! 🍓`,
            products: toAIMessageProducts([matchedProd], 1),
          },
          finishReason: "stop",
        };
      }
    }

    // 7. Dietary & Allergens
    if (lower.includes("dị ứng") || lower.includes("allergen") || lower.includes("gluten") || lower.includes("ăn kiêng") || lower.includes("ít ngọt") || lower.includes("tiểu đường")) {
      const healthyCakes = PRODUCTS.filter((p) => p.categoryId === "banh-healthy-diet" || p.id === "cake-uji-matcha");
      return {
        message: {
          role: "assistant",
          content: `Dạ về vấn đề an toàn thực phẩm và chế độ ăn của quý khách, Sweetie Cake rất chú trọng ạ! 🌾✨\n\n1. **Chất gây dị ứng phổ biến:** Hầu hết bánh kem tươi Pháp của tiệm đều có **Sữa tươi Paysan Breton**, **Bơ lạt Elle & Vire**, **Trứng gà tươi** và **Bột mì (Gluten)**. Một số loại có chứa hạt dẻ cười hoặc hạnh nhân.\n2. **Dành cho người ăn kiêng / ít ngọt:**\n   - Tiệm có dòng bánh **Healthy & Diet** sử dụng đường Isomalt tự nhiên chiết xuất từ củ cải đường, vị ngọt dịu thanh nhẹ chỉ 30% - 50% so với bánh thông thường.\n   - Cốt bánh hạt yến mạch giàu xơ, an toàn cho người theo chế độ Eat Clean hoặc giảm ngọt.\n\nEm xin gợi ý mẫu bánh healthy thanh mát ngay bên dưới cho anh/chị tham khảo nhé ạ! 🍰`,
          products: toAIMessageProducts(healthyCakes, 2),
        },
        finishReason: "stop",
      };
    }

    // 8. Lead Time & Urgent Delivery
    if (lower.includes("giao gấp") || lower.includes("mấy tiếng") || lower.includes("bao lâu") || lower.includes("1 tiếng") || lower.includes("hỏa tốc")) {
      return {
        message: {
          role: "assistant",
          content: `Dạ về thời gian chuẩn bị và giao bánh của Sweetie Cake: ⏰✨\n\n- **Thời gian chuẩn bị tối thiểu:** Bếp cần ít nhất **2 giờ** để hoàn thiện bánh, nướng cốt và thắt nơ ruy băng chỉn chu nhất.\n- **Lưu ý đơn gấp:** Tiệm **không nhận đơn dưới 1 giờ** để tránh làm vỡ kết cấu kem tươi động vật khi vận chuyển nhiệt độ cao.\n- **Phương thức giao hàng:** Toàn bộ bánh được giao bằng thùng giữ nhiệt lạnh (2°C - 6°C), giữ cho form bánh nguyên vẹn 100% đến tay bạn.\n\nNếu anh/chị cần bánh trong 2-3 tiếng tới, anh/chị vui lòng chọn mẫu và đặt ngay để bếp kịp chuẩn bị mẻ bánh tươi nhất nhé ạ! 🎂`,
        },
        finishReason: "stop",
      };
    }

    // 9. Semantic Discovery & Cake Recommendation
    const hybridMatched = performHybridSearch(userMessage, PRODUCTS);
    if (hybridMatched.length > 0 && hybridMatched[0].finalScore > 0.18) {
      const topIds = hybridMatched.slice(0, 2).map((m) => m.productId);
      const topProds = PRODUCTS.filter((p) => topIds.includes(p.id));
      const primaryMatch = hybridMatched[0];
      const reasonsText = primaryMatch.matchedReasons.length > 0
        ? ` (${primaryMatch.matchedReasons.join(", ")})`
        : "";

      return {
        message: {
          role: "assistant",
          content: `Dạ theo sở thích của anh/chị, em xin gợi ý mẫu bánh **${topProds[0]?.name}** rất phù hợp${reasonsText}! 🎂✨\n\nBánh được tạo hình tỉ mỉ, cốt bánh mềm ẩm và độ ngọt được cân bằng hoàn hảo theo phong cách bánh Pháp cao cấp. Anh/chị xem chi tiết thẻ bánh bên dưới nhé ạ! ❤️`,
          products: toAIMessageProducts(topProds, 2),
        },
        finishReason: "stop",
      };
    }

    // 10. General Friendly Greeting & Discovery
    return {
      message: {
        role: "assistant",
        content: `Dạ Sweetie Cake xin chào anh/chị! 🎂✨ Rất vui được đón tiếp anh/chị đến với tiệm bánh thủ công phong cách Pháp cao cấp.\n\nEm có thể hỗ trợ mình các dịch vụ:\n- 🍓 **Tư vấn chọn mẫu bánh:** Bánh sinh nhật, mousse tráng gương, bento cake, bánh cưới nghệ thuật.\n- 🔍 **Tra cứu đơn hàng:** Cung cấp mã \`SW-XXXXXX\` và SĐT để xem lộ trình giao xe lạnh.\n- 🎟️ **Mã giảm giá:** Tra cứu và kiểm tra điều kiện áp dụng voucher.\n- 🎨 **Đặt bánh thiết kế riêng:** Hỗ trợ tính số tầng, chọn cốt bánh và ước lượng chi phí.\n\nAnh/chị đang tìm kiếm mẫu bánh cho dịp kỷ niệm nào hay cần em hỗ trợ thông tin gì ạ? ❤️`,
        products: toAIMessageProducts(PRODUCTS.slice(0, 2), 2),
      },
      finishReason: "stop",
    };
  }

  async analyzeCustomCake(options: AIVisionOptions): Promise<CustomCakeSuggestion> {
    const text = (options.prompt || "").toLowerCase();

    let occasion = "Sinh nhật";
    if (text.includes("cưới") || text.includes("wedding")) occasion = "Bánh cưới";
    else if (text.includes("kỷ niệm") || text.includes("anniversary")) occasion = "Kỷ niệm";
    else if (text.includes("thôi nôi") || text.includes("đầy tháng") || text.includes("bé")) occasion = "Thôi nôi / Bé yêu";
    else if (text.includes("khai trương") || text.includes("sự kiện") || text.includes("công ty")) occasion = "Khai trương / Sự kiện";

    let servingsGuests = "10 - 15 người (1 Tầng lớn)";
    let tiers = "1 Tầng";

    if (text.includes("3 tầng") || text.includes("50 người") || text.includes("tiệc lớn")) {
      tiers = "3 Tầng";
      servingsGuests = "Trên 30 người (3 Tầng lộng lẫy)";
    } else if (text.includes("2 tầng") || text.includes("20 người") || text.includes("hai tầng")) {
      tiers = "2 Tầng";
      servingsGuests = "20 - 30 người (2 Tầng tiệc)";
    } else if (text.includes("bento") || text.includes("2 người") || text.includes("nhỏ")) {
      tiers = "Bánh hộp Bento mini";
      servingsGuests = "2 - 4 người (Bento / Mini)";
    }

    let flavor = "Chocolate Valrhona 70% & Vani";
    if (text.includes("dâu") || text.includes("hồng") || text.includes("strawberry")) {
      flavor = "Dâu tây tươi Đà Lạt & Chiffon";
    } else if (text.includes("matcha") || text.includes("trà xanh")) {
      flavor = "Matcha Uji Kyoto & Đậu đỏ";
    } else if (text.includes("xoài") || text.includes("chanh leo")) {
      flavor = "Xoài Cát Chu & Chanh leo";
    }

    let frostingStyle = "Kem bơ Hàn Quốc hoa nặn";
    if (text.includes("fondant") || text.includes("tạo hình 3d")) frostingStyle = "Fondant nghệ thuật 3D";
    else if (text.includes("hoa tươi")) frostingStyle = "Hoa tươi hữu cơ cao cấp";
    else if (text.includes("tráng gương") || text.includes("dát vàng")) frostingStyle = "Tráng gương Mirror Glaze & Dát vàng";
    else if (text.includes("tối giản") || text.includes("minimalist")) frostingStyle = "Kem tươi tối giản Minimalist";

    let messageOnCake = "Happy Birthday!";
    if (occasion === "Bánh cưới") messageOnCake = "Forever in Love";
    else if (occasion === "Kỷ niệm") messageOnCake = "Happy Anniversary";
    else if (occasion === "Khai trương / Sự kiện") messageOnCake = "Khai Trương Hồng Phát";

    let baseTiersCost = 450000;
    if (tiers === "3 Tầng") baseTiersCost = 2100000;
    else if (tiers === "2 Tầng") baseTiersCost = 1100000;
    else if (tiers === "Bánh hộp Bento mini") baseTiersCost = 180000;

    let frostingCost = 100000;
    if (frostingStyle === "Fondant nghệ thuật 3D") frostingCost = 300000;
    else if (frostingStyle === "Tráng gương Mirror Glaze & Dát vàng") frostingCost = 250000;
    else if (frostingStyle === "Hoa tươi hữu cơ cao cấp") frostingCost = 200000;

    const decorCost = 50000;
    const deliveryFee = tiers === "3 Tầng" || tiers === "2 Tầng" ? 0 : 30000;
    const budgetEstimate = baseTiersCost + frostingCost + decorCost + deliveryFee;

    const leadHours = tiers === "3 Tầng" ? 24 : tiers === "2 Tầng" ? 12 : 4;
    const technicalNotes = [
      `Cấu trúc ${tiers} được gia cố bằng trục ti thực phẩm an toàn, chịu tải trọng và chống xô lệch khi xe di chuyển`,
      `Bảo quản bắt buộc ở nhiệt độ 2°C - 5°C trong thùng điều hòa chuyên dụng`,
      `Thời gian hoàn thiện tạo hình tối thiểu: ${leadHours} giờ trước giờ giao tiệc`,
    ];

    return {
      occasion,
      servingsGuests,
      tiers,
      flavor,
      filling: "Dâu tây tươi Đà Lạt & Kem sữa",
      frostingStyle,
      messageOnCake,
      budgetEstimate,
      chefAdvice: `Bếp trưởng Sweetie gợi ý cấu hình ${tiers} phong cách ${frostingStyle} kết hợp cốt bánh ${flavor}. Bánh sẽ được trang trí tinh xảo và bảo quản lạnh hoàn hảo trước khi giao.`,
      breakdown: {
        baseTiersCost,
        frostingCost,
        decorCost,
        deliveryFee,
      },
      technicalNotes,
    };
  }

  async generateDescription(options: {
    productName: string;
    category: string;
    ingredients?: string[];
  }): Promise<{ shortDescription: string; description: string }> {
    const name = options.productName.trim();
    const ingredients = options.ingredients?.join(", ") || "bơ Pháp Paysan Breton, kem tươi whipping 35%, hoa quả tươi";

    return {
      shortDescription: `Tuyệt tác bánh ${name} thủ công phong cách Pháp, kết cấu xốp mịn hòa quyện cùng lớp kem tươi béo nhẹ và hương thơm tinh tế.`,
      description: `Được sáng tạo bởi các nghệ nhân bánh tại Sweetie Cake, ${name} là sự kết tinh của nguyên liệu thượng hạng gồm ${ingredients}. Từng lớp cốt bánh Chiffon mềm như tơ lụa đan xen kem tươi thanh mát, tạo nên trải nghiệm vị giác ngọt ngào và sang trọng cho mọi bữa tiệc kỷ niệm.`,
    };
  }

  async summarizeRevenue(options: {
    orders: any[];
    totalRevenue: number;
  }): Promise<{ summary: string; insights: string[]; recommendations: string[] }> {
    const orderCount = options.orders.length;
    const completedOrders = options.orders.filter(
      (o) => o.status === "DELIVERED" || o.status === "READY" || o.status === "delivered" || o.status === "ready"
    ).length;

    return {
      summary: `Trong tuần qua, hệ thống ghi nhận tổng cộng ${orderCount} đơn hàng với doanh thu đạt ${formatVND(
        options.totalRevenue
      )}. Tỉ lệ hoàn thành đơn đạt ${orderCount > 0 ? Math.round((completedOrders / orderCount) * 100) : 100}%.`,
      insights: [
        "Dòng bánh sinh nhật hoa quả tươi (Strawberry Chantilly) và socola Valrhona tiếp tục dẫn đầu doanh số.",
        "Khung giờ giao hàng cao điểm tập trung từ 14:00 - 18:00 các ngày cuối tuần.",
        "Hình thức thanh toán qua VietQR chiếm hơn 65% tổng số giao dịch trực tuyến.",
      ],
      recommendations: [
        "Chuẩn bị trước nguyên liệu dâu tươi VietGAP và bơ Elle & Vire cho các đợt đặt bánh thứ 7 & Chủ Nhật.",
        "Duy trì kiểm soát nhiệt độ xe lạnh giao hàng ở mức 2°C - 6°C trong các khung giờ nắng nóng cao điểm.",
      ],
    };
  }
}
