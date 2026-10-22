import { prisma } from "../prisma";
import { AIToolDefinition } from "./types";
import { formatVND, getOrderStatusLabel, getPaymentStatusLabel } from "../formatters";
import {
  checkOrderPhoneLockout,
  recordPhoneVerificationFailure,
  recordPhoneVerificationSuccess,
} from "../rate-limiter";

export const AI_TOOL_DEFINITIONS: AIToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "searchProducts",
      description: "Tìm kiếm danh sách bánh theo từ khóa, danh mục, mức giá tối đa hoặc yêu cầu chế độ ăn (ít ngọt, không gluten, hoa quả tươi...)",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Từ khóa tìm kiếm (tên bánh, hương vị, nguyên liệu)",
          },
          categoryId: {
            type: "string",
            description: "Mã danh mục bánh (banh-sinh-nhat, banh-mousse-entremet, banh-healthy-diet, banh-mini-bento, banh-cuoi-ky-niem, set-tiec-cupcake)",
          },
          maxPrice: {
            type: "number",
            description: "Mức giá tối đa mong muốn (VND)",
          },
          dietaryNeed: {
            type: "string",
            description: "Yêu cầu đặc biệt (ít ngọt, ăn kiêng, không cồn, không gluten...)",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "checkStock",
      description: "Kiểm tra số lượng tồn kho và các kích thước/biến thể giá thực tế của một loại bánh cụ thể trong kho tiệm",
      parameters: {
        type: "object",
        properties: {
          productId: {
            type: "string",
            description: "ID hoặc slug của sản phẩm bánh",
          },
          productName: {
            type: "string",
            description: "Tên sản phẩm bánh cần kiểm tra kho",
          },
        },
        required: ["productName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "validateCoupon",
      description: "Kiểm tra mã giảm giá / voucher khuyến mãi, giá trị giảm thực tế và điều kiện đơn hàng tối thiểu",
      parameters: {
        type: "object",
        properties: {
          code: {
            type: "string",
            description: "Mã giảm giá (ví dụ: FREESHIP, BANHMOI10, SWEETIE50K)",
          },
          orderTotal: {
            type: "number",
            description: "Tổng tiền đơn hàng hiện tại để tính chiết khấu (VND)",
          },
        },
        required: ["code"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "trackOrder",
      description: "Tra cứu tiến độ làm bánh, lịch giao và trạng thái thanh toán của đơn hàng theo Mã Đơn Hàng VÀ Số Điện Thoại nhận hàng",
      parameters: {
        type: "object",
        properties: {
          orderId: {
            type: "string",
            description: "Mã đơn hàng (ví dụ: SW-849201)",
          },
          phone: {
            type: "string",
            description: "Số điện thoại nhận hàng (bắt buộc phải có để bảo mật PII)",
          },
        },
        required: ["orderId", "phone"],
      },
    },
  },
];

export async function executeTool(name: string, args: Record<string, any>): Promise<any> {
  switch (name) {
    case "searchProducts": {
      const { query = "", categoryId, maxPrice, dietaryNeed } = args;
      const where: any = { isActive: true };

      if (categoryId && categoryId !== "all") {
        where.categoryId = categoryId;
      }

      if (maxPrice && typeof maxPrice === "number") {
        where.basePrice = { lte: maxPrice };
      }

      const products = await prisma.product.findMany({
        where,
        include: { variants: true },
        take: 6,
      });

      // Filter in memory for fuzzy text match
      const q = query.toLowerCase().trim();
      const words = q.split(/\s+/).filter((w: string) => w.length >= 4 && !["bánh", "bao", "nhiêu", "vậy", "tiệm", "giá"].includes(w));
      const filtered = products.filter((p: any) => {
        if (!q) return true;
        const nameLower = p.name.toLowerCase();
        const descLower = p.shortDescription.toLowerCase();
        const ingrLower = p.ingredients.toLowerCase();
        const matchDirect = nameLower.includes(q) || descLower.includes(q) || ingrLower.includes(q);
        const matchWord = words.length > 0 && words.some((w: string) => nameLower.includes(w) || p.slug.toLowerCase().includes(w));
        return matchDirect || matchWord;
      });

      return filtered.map((p: any) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        basePrice: p.basePrice,
        formattedPrice: formatVND(p.basePrice),
        shortDescription: p.shortDescription,
        stock: p.stock,
        variants: p.variants.map((v: any) => ({
          name: v.name,
          price: formatVND(p.basePrice + v.priceDelta),
        })),
        allergens: p.allergens,
      }));
    }

    case "checkStock": {
      const { productId, productName = "" } = args;

      const products = await prisma.product.findMany({
        where: { isActive: true },
        include: { variants: true },
      });

      let product: any = null;
      if (productId) {
        product = products.find((p: any) => p.id === productId || p.slug === productId);
      } else if (productName) {
        const needle = productName.toLowerCase().trim();
        // Exact or substring match
        product = products.find((p: any) => {
          const nameLower = p.name.toLowerCase();
          return nameLower.includes(needle) || needle.includes(nameLower) ||
            p.slug.toLowerCase().includes(needle);
        });

        // If not found, match by significant words
        if (!product) {
          const stopWords = ["bánh", "kem", "cake", "sweetie", "tiệm", "loại", "ngọt", "bao", "nhiêu", "giá"];
          const words = needle.split(/\s+/).filter((w: string) => w.length > 3 && !stopWords.includes(w));
          if (words.length > 0) {
            product = products.find((p: any) => {
              const nameLower = p.name.toLowerCase();
              return words.some((w: string) => nameLower.includes(w));
            });
          }
        }
      }

      if (!product) {
        return {
          found: false,
          message: `Không tìm thấy sản phẩm bánh nào khớp với "${productName || productId}".`,
        };
      }

      return {
        found: true,
        id: product.id,
        name: product.name,
        stock: product.stock,
        isAvailable: product.stock > 0,
        basePrice: formatVND(product.basePrice),
        variants: product.variants.map((v: any) => ({
          name: v.name,
          servings: v.servings,
          price: formatVND(product.basePrice + v.priceDelta),
        })),
        preparationHours: product.preparationHours,
      };
    }

    case "validateCoupon": {
      const { code, orderTotal = 0 } = args;
      const cleanCode = (code || "").trim().toUpperCase();

      const coupon = await prisma.coupon.findUnique({
        where: { code: cleanCode },
      });

      if (!coupon || !coupon.isActive) {
        return {
          valid: false,
          message: `Mã ưu đãi "${cleanCode}" không tồn tại hoặc đã hết hiệu lực.`,
        };
      }

      const meetsMinSpend = orderTotal >= coupon.minSpend;
      let calculatedDiscount = 0;

      if (coupon.discountType === "PERCENT") {
        calculatedDiscount = Math.round((orderTotal * coupon.discountValue) / 100);
        if (coupon.maxDiscount && calculatedDiscount > coupon.maxDiscount) {
          calculatedDiscount = coupon.maxDiscount;
        }
      } else {
        calculatedDiscount = coupon.discountValue;
      }

      return {
        valid: true,
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minSpend: coupon.minSpend,
        formattedMinSpend: formatVND(coupon.minSpend),
        maxDiscount: coupon.maxDiscount ? formatVND(coupon.maxDiscount) : "Không giới hạn",
        meetsMinSpend,
        calculatedDiscount: formatVND(calculatedDiscount),
        message: meetsMinSpend
          ? `Mã ${coupon.code} hợp lệ! Được giảm ${formatVND(calculatedDiscount)}.`
          : `Mã ${coupon.code} yêu cầu đơn hàng tối thiểu từ ${formatVND(coupon.minSpend)} (Đơn hiện tại: ${formatVND(orderTotal)}).`,
      };
    }

    case "trackOrder": {
      const { orderId, phone } = args;
      if (!orderId) {
        return {
          success: false,
          requiresPhone: true,
          message: "Dạ vui lòng cung cấp Mã Đơn Hàng (dạng SW-XXXXXX) để em hỗ trợ tra cứu ạ! 🎂",
        };
      }

      const cleanOrderId = orderId.trim().toUpperCase();

      // Check lockout first
      const lockout = checkOrderPhoneLockout(cleanOrderId);
      if (lockout.isLocked) {
        return {
          success: false,
          isLocked: true,
          message: `Đơn hàng #${cleanOrderId} đang bị tạm khóa tra cứu bảo mật do nhập sai số điện thoại quá nhiều lần. Vui lòng thử lại sau ${lockout.retryAfterSeconds} giây hoặc gọi hotline 1900 8888.`,
        };
      }

      if (!phone) {
        return {
          success: false,
          requiresPhone: true,
          message: `Dạ để bảo mật thông tin đơn hàng #${cleanOrderId}, anh/chị vui lòng cung cấp thêm Số điện thoại đặt hàng để em tra cứu lộ trình bánh cho mình nhé ạ! 🔒`,
        };
      }

      const order = await prisma.order.findUnique({
        where: { id: cleanOrderId },
        include: { items: true },
      });

      if (!order) {
        return {
          success: false,
          message: `Không tìm thấy đơn hàng #${cleanOrderId} trên hệ thống.`,
        };
      }

      // Verify phone number (last 4 digits or exact)
      const cleanOrderPhone = order.customerPhone.replace(/[^0-9]/g, "");
      const cleanInputPhone = phone.replace(/[^0-9]/g, "");

      const isMatch =
        cleanInputPhone.length >= 10 && cleanOrderPhone === cleanInputPhone;

      if (!isMatch) {
        const fail = recordPhoneVerificationFailure(cleanOrderId);
        if (fail.isLocked) {
          return {
            success: false,
            isLocked: true,
            message: `Bạn đã nhập sai số điện thoại quá 5 lần. Đơn hàng #${cleanOrderId} bị tạm khóa bảo mật trong ${fail.retryAfterSeconds} giây.`,
          };
        }
        return {
          success: false,
          message: `Số điện thoại không trùng khớp với số điện thoại nhận hàng của đơn #${cleanOrderId} (còn ${fail.attemptsLeft} lần thử trước khi đơn bị tạm khóa).`,
        };
      }

      // Success: reset failure counter
      recordPhoneVerificationSuccess(cleanOrderId);

      return {
        success: true,
        orderId: order.id,
        status: order.status,
        statusLabel: getOrderStatusLabel(order.status.toLowerCase() as any),
        paymentStatus: getPaymentStatusLabel(order.paymentStatus.toLowerCase() as any),
        deliveryDate: order.deliveryDate,
        deliveryTimeSlot: order.deliveryTimeSlot,
        totalAmount: formatVND(order.totalAmount),
        itemCount: order.items.length,
        itemsSummary: order.items.map((i: any) => `${i.productName} (${i.variantName}) x${i.quantity}`).join(", "),
      };
    }

    default:
      return { error: `Tool ${name} không tồn tại.` };
  }
}

/**
 * Format tools for Google Gemini REST API Function Calling declaration
 */
export function toGeminiToolDeclarations() {
  return AI_TOOL_DEFINITIONS.map((tool) => ({
    name: tool.function.name,
    description: tool.function.description,
    parameters: {
      type: "OBJECT",
      properties: tool.function.parameters.properties,
      required: tool.function.parameters.required || [],
    },
  }));
}
