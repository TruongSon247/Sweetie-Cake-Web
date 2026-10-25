"use client";

import React from "react";
import { formatVND } from "@/lib/formatters";
import { TopProductMetric } from "@/lib/admin-metrics";
import { Trophy, Cake } from "lucide-react";

interface TopSellingPastriesProps {
  topProducts: TopProductMetric[];
}

export default function TopSellingPastries({ topProducts }: TopSellingPastriesProps) {
  const maxQty = topProducts.length > 0 ? topProducts[0].quantity : 1;

  return (
    <div
      role="region"
      aria-label="Top 5 bánh kem bán chạy nhất"
      className="bg-white rounded-3xl p-5 sm:p-7 border border-stone-200/80 shadow-xs space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center">
            <Trophy className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <h2 className="font-serif text-base sm:text-lg font-bold text-bakery-chocolate">
              Top 5 Bánh Bán Chạy Nhất Tiệm
            </h2>
            <p className="text-xs text-stone-500">
              Xếp theo số lượng đã bán (tự động loại trừ đơn hủy)
            </p>
          </div>
        </div>
      </div>

      {topProducts.length === 0 ? (
        <div className="py-8 text-center text-xs text-stone-500">
          Chưa có dữ liệu bán hàng từ các đơn hợp lệ.
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          {topProducts.map((p, idx) => {
            const barWidth = maxQty > 0 ? Math.round((p.quantity / maxQty) * 100) : 0;
            const rank = idx + 1;

            return (
              <div key={p.productName} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0 ${
                        rank === 1
                          ? "bg-amber-400 text-amber-950 shadow-xs"
                          : rank === 2
                          ? "bg-stone-300 text-stone-800"
                          : rank === 3
                          ? "bg-amber-700/20 text-amber-900"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      #{rank}
                    </span>
                    <span className="font-semibold text-stone-800 truncate">
                      {p.productName}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-bakery-chocolate font-mono">
                      {p.quantity} ổ
                    </span>
                    {p.totalRevenue > 0 && (
                      <span className="text-[11px] text-stone-600 font-mono hidden sm:inline">
                        ({formatVND(p.totalRevenue)})
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-bakery-gold to-amber-500 rounded-full transition-all duration-500 motion-reduce:transition-none"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

