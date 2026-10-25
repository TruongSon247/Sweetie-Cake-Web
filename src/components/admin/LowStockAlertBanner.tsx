"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, PackageCheck, ArrowRight, ShieldAlert } from "lucide-react";
import { LowStockAlertItem, LOW_STOCK_THRESHOLD } from "@/lib/stock-alerts";
import { formatVND } from "@/lib/formatters";

interface LowStockAlertBannerProps {
  lowStockItems: LowStockAlertItem[];
  showSafeState?: boolean;
}

export default function LowStockAlertBanner({
  lowStockItems,
  showSafeState = false,
}: LowStockAlertBannerProps) {
  if (lowStockItems.length === 0) {
    if (!showSafeState) return null;
    return (
      <div
        role="region"
        aria-label="Trạng thái tồn kho an toàn"
        className="bg-emerald-50/70 border border-emerald-200/80 rounded-3xl p-4 sm:p-5 flex items-center gap-3 text-emerald-900 shadow-xs"
      >
        <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          <PackageCheck className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-bold text-emerald-900">
            Tồn Kho An Toàn
          </p>
          <p className="text-[11px] sm:text-xs text-emerald-700 mt-0.5">
            Tất cả bánh đang mở bán đều có tồn kho trên ngưỡng an toàn (&gt; {LOW_STOCK_THRESHOLD} cái).
          </p>
        </div>
      </div>
    );
  }

  const outOfStockCount = lowStockItems.filter((i) => i.isOutOfStock).length;

  return (
    <div
      role="region"
      aria-label="Cảnh báo tồn kho thấp"
      className="bg-gradient-to-r from-amber-50/90 via-orange-50/70 to-rose-50/80 border border-amber-200/90 rounded-3xl p-4 sm:p-6 shadow-xs space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-800 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-600 animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-base sm:text-lg font-bold text-stone-900">
                Cảnh Báo Tồn Kho Thấp
              </h2>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-200 text-amber-900">
                {lowStockItems.length} mẫu bánh cần nhập thêm
              </span>
              {outOfStockCount > 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-200 text-rose-900">
                  {outOfStockCount} mẫu đã hết
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-stone-600 mt-0.5">
              * Lưu ý: Tồn kho được tính theo từng mẫu bánh (không phân biệt kích cỡ size).
            </p>
          </div>
        </div>
      </div>

      {/* List of low stock products */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {lowStockItems.map((item) => (
          <div
            key={item.id}
            className="bg-white/90 backdrop-blur-xs rounded-2xl p-3 border border-amber-200/70 shadow-2xs flex items-center justify-between gap-3 hover:border-amber-300 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  className="object-cover"
                  sizes="44px"
                />
              </div>
              <div className="min-w-0">
                <Link
                  href={`/admin/products#product-${item.id}`}
                  className="text-xs font-bold text-stone-900 hover:text-bakery-chocolate hover:underline truncate block"
                >
                  {item.name}
                </Link>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide ${
                      item.isOutOfStock
                        ? "bg-rose-100 text-rose-800 border border-rose-300"
                        : "bg-amber-100 text-amber-800 border border-amber-300"
                    }`}
                  >
                    {item.isOutOfStock ? "Hết hàng" : `Sắp hết (${item.stock} cái)`}
                  </span>
                  <span className="text-[11px] text-stone-500 tabular-nums">
                    {formatVND(item.basePrice)}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href={`/admin/products#product-${item.id}`}
              aria-label={`Xem sản phẩm ${item.name} trong bảng quản lý`}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-stone-100 hover:bg-stone-900 text-stone-600 hover:text-white transition shrink-0"
              title="Xem sản phẩm trong bảng quản lý"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
