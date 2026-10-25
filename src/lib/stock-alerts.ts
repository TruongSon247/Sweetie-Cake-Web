/**
 * Sweetie Cake - Low Stock Alert Utility
 * 
 * Invariants:
 * 1. Read-only: Does NOT mutate inventory or alter order transactions.
 * 2. Only checks active products (isActive !== false). Inactive / archived products are strictly excluded.
 * 3. Configurable threshold constant LOW_STOCK_THRESHOLD = 5.
 * 4. Categorization:
 *    - stock === 0 -> "Hết hàng" (Out of stock)
 *    - 1 <= stock <= 5 -> "Sắp hết" (Low stock)
 * 5. Sorted in ASCENDING order of stock (0 first, then 1, 2, ...).
 * 6. Explicit note: Stock is tracked per product item, not by variant size.
 */

import { Product } from "./types";

/**
 * Default threshold for low stock alert (inclusive: stock <= LOW_STOCK_THRESHOLD)
 */
export const LOW_STOCK_THRESHOLD = 5;

export interface LowStockAlertItem {
  id: string;
  name: string;
  slug: string;
  stock: number;
  basePrice: number;
  image: string;
  categoryId?: string;
  statusLabel: "Hết hàng" | "Sắp hết";
  isOutOfStock: boolean;
}

/**
 * Filter and sort products that are actively on sale and have stock <= threshold
 */
export function getLowStockProducts(
  products: Product[],
  threshold: number = LOW_STOCK_THRESHOLD
): LowStockAlertItem[] {
  if (!Array.isArray(products) || products.length === 0) {
    return [];
  }

  return products
    .filter((p) => {
      // Must be active (isActive strictly true or undefined/truthy; false means archived)
      const isActive = p.isActive !== false;
      if (!isActive) return false;

      const stockNum = Number(p.stock);
      if (isNaN(stockNum)) return false;

      return stockNum <= threshold;
    })
    .map((p) => {
      const stockNum = Math.max(0, Number(p.stock));
      const isOutOfStock = stockNum === 0;
      const statusLabel = isOutOfStock ? ("Hết hàng" as const) : ("Sắp hết" as const);
      const img =
        Array.isArray(p.images) && p.images[0]
          ? p.images[0]
          : "/images/cakes/hero-cake.jpg";

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        stock: stockNum,
        basePrice: p.basePrice || 0,
        image: img,
        categoryId: p.categoryId,
        statusLabel,
        isOutOfStock,
      };
    })
    .sort((a, b) => a.stock - b.stock);
}
