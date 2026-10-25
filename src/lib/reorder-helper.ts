/**
 * Sweetie Cake - 1-Click Reorder Helper
 * 
 * Invariants:
 * 1. Safe Reorder: Does NOT perform automatic checkout. Items are only added to CartContext.
 * 2. Current Price: Does NOT use old snapshot unit prices. Prices are strictly recalculated
 *    from current product.basePrice and current variant.priceDelta.
 * 3. Server-side Authority: Server transaction remains the ultimate validator of stock and price.
 * 4. Item Validation:
 *    - Inactive product (isActive === false) -> SKIPPED with clear reason.
 *    - Missing variant / size changed -> SKIPPED with clear reason.
 *    - Out of stock (product.stock <= 0 or product.stock < requestedQty) -> SKIPPED with clear reason.
 * 5. Partial Success: Adds all valid items to cart and alerts user about any skipped items.
 * 6. Full Failure: If 0 items can be reordered, does NOT open cart and informs user.
 */

import { Product, CakeVariant, CartCustomization } from "./types";

export interface ReorderedItemPlan {
  product: Product;
  variant: CakeVariant;
  customization: CartCustomization;
  quantity: number;
  unitPrice: number;
}

export interface SkippedReorderItem {
  productName: string;
  variantName: string;
  reason: "INACTIVE" | "VARIANT_NOT_FOUND" | "OUT_OF_STOCK" | "PRODUCT_NOT_FOUND";
  reasonMessage: string;
}

export interface ReorderPlanResult {
  success: boolean;
  itemsToReorder: ReorderedItemPlan[];
  skippedItems: SkippedReorderItem[];
  totalRequestedCount: number;
  summaryMessage: string;
}

export interface MinimalOrderItem {
  productId?: string;
  productName: string;
  variantName?: string;
  quantity: number;
  unitPrice?: number;
  customization?: Partial<CartCustomization>;
}

/**
 * Pure evaluation function: Checks if a single order item can be reordered
 * against current catalog products.
 */
export function evaluateReorderItem(
  item: MinimalOrderItem,
  currentProducts: Product[]
): {
  canReorder: boolean;
  plan?: ReorderedItemPlan;
  skipped?: SkippedReorderItem;
} {
  const pName = (item.productName || "").trim();
  const vName = (item.variantName || "").trim();
  const qty = Math.max(1, Number(item.quantity) || 1);

  // 1. Locate product in current catalog
  const product = currentProducts.find(
    (p) =>
      (item.productId && p.id === item.productId) ||
      p.name.toLowerCase() === pName.toLowerCase()
  );

  if (!product) {
    return {
      canReorder: false,
      skipped: {
        productName: pName,
        variantName: vName,
        reason: "PRODUCT_NOT_FOUND",
        reasonMessage: `Bánh "${pName}" không còn trong danh mục bán của tiệm.`,
      },
    };
  }

  // 2. Check active status (inactive products cannot be reordered)
  if (product.isActive === false) {
    return {
      canReorder: false,
      skipped: {
        productName: product.name,
        variantName: vName,
        reason: "INACTIVE",
        reasonMessage: `Bánh "${product.name}" hiện đã tạm ngừng kinh doanh.`,
      },
    };
  }

  // 3. Check inventory stock
  const currentStock = Number(product.stock) || 0;
  if (currentStock <= 0) {
    return {
      canReorder: false,
      skipped: {
        productName: product.name,
        variantName: vName,
        reason: "OUT_OF_STOCK",
        reasonMessage: `Bánh "${product.name}" hiện đã hết hàng tại tiệm.`,
      },
    };
  }

  if (currentStock < qty) {
    return {
      canReorder: false,
      skipped: {
        productName: product.name,
        variantName: vName,
        reason: "OUT_OF_STOCK",
        reasonMessage: `Bánh "${product.name}" chỉ còn ${currentStock} cái (không đủ số lượng ${qty} cái bạn đặt).`,
      },
    };
  }

  // 4. Locate variant
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const selectedVariantId = item.customization?.selectedVariantId;

  let matchedVariant = variants.find((v) => v.id === selectedVariantId);
  if (!matchedVariant && vName) {
    matchedVariant = variants.find(
      (v) => v.name.toLowerCase() === vName.toLowerCase()
    );
  }

  // Fallback to default/first variant if only 1 variant exists
  if (!matchedVariant && variants.length === 1) {
    matchedVariant = variants[0];
  }

  if (!matchedVariant) {
    return {
      canReorder: false,
      skipped: {
        productName: product.name,
        variantName: vName || "Mặc định",
        reason: "VARIANT_NOT_FOUND",
        reasonMessage: `Kích cỡ size "${vName || "cũ"}" của bánh "${product.name}" hiện không còn phục vụ.`,
      },
    };
  }

  // 5. Build customization & determine CURRENT unit price (NOT old snapshot price)
  const priceDelta = Number(matchedVariant.priceDelta) || 0;
  const newUnitPrice = product.basePrice + priceDelta;

  const customization: CartCustomization = {
    selectedVariantId: matchedVariant.id,
    variantName: matchedVariant.name,
    sweetnessLevel:
      item.customization?.sweetnessLevel || "50% (Tiêu chuẩn)",
    cakeMessage: item.customization?.cakeMessage || "",
    candleOption: item.customization?.candleOption || "",
    includeGiftCard: Boolean(item.customization?.includeGiftCard),
    giftCardMessage: item.customization?.giftCardMessage || "",
  };

  return {
    canReorder: true,
    plan: {
      product,
      variant: matchedVariant,
      customization,
      quantity: qty,
      unitPrice: newUnitPrice,
    },
  };
}

/**
 * Pure evaluation function: Build the complete reorder plan for an entire order.
 */
export function buildReorderPlan(
  orderItems: MinimalOrderItem[],
  currentProducts: Product[]
): ReorderPlanResult {
  if (!Array.isArray(orderItems) || orderItems.length === 0) {
    return {
      success: false,
      itemsToReorder: [],
      skippedItems: [],
      totalRequestedCount: 0,
      summaryMessage: "Đơn hàng không có món nào để mua lại.",
    };
  }

  const itemsToReorder: ReorderedItemPlan[] = [];
  const skippedItems: SkippedReorderItem[] = [];

  for (const it of orderItems) {
    const res = evaluateReorderItem(it, currentProducts);
    if (res.canReorder && res.plan) {
      itemsToReorder.push(res.plan);
    } else if (res.skipped) {
      skippedItems.push(res.skipped);
    }
  }

  if (itemsToReorder.length === 0) {
    return {
      success: false,
      itemsToReorder: [],
      skippedItems,
      totalRequestedCount: orderItems.length,
      summaryMessage:
        skippedItems.length === 1
          ? skippedItems[0].reasonMessage
          : "Không thể mua lại đơn này vì tất cả món đều đã hết hàng hoặc ngừng bán.",
    };
  }

  if (skippedItems.length > 0) {
    return {
      success: true,
      itemsToReorder,
      skippedItems,
      totalRequestedCount: orderItems.length,
      summaryMessage: `Đã thêm ${itemsToReorder.length}/${orderItems.length} món vào giỏ hàng. ${skippedItems.length} món bị bỏ qua do hết hàng hoặc ngừng bán.`,
    };
  }

  return {
    success: true,
    itemsToReorder,
    skippedItems: [],
    totalRequestedCount: orderItems.length,
    summaryMessage: `Đã thêm toàn bộ ${itemsToReorder.length} món từ đơn cũ vào giỏ hàng với giá niêm yết hiện tại!`,
  };
}
