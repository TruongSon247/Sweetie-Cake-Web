"use client";

import React, { useState } from "react";
import { getOrderStatusLabel } from "@/lib/formatters";
import { OrderStatus } from "@/lib/types";

interface OrderStatusBreakdownProps {
  statusCounts: Record<string, number>;
  totalOrders: number;
}

const STATUS_CONFIGS: Array<{
  status: OrderStatus;
  color: string;
  barColor: string;
}> = [
  { status: "pending", color: "text-amber-700 bg-amber-50", barColor: "#F59E0B" },
  { status: "confirmed", color: "text-stone-700 bg-stone-100", barColor: "#78716C" },
  { status: "preparing", color: "text-purple-700 bg-purple-50", barColor: "#8B5CF6" },
  { status: "ready", color: "text-sky-700 bg-sky-50", barColor: "#0284C7" },
  { status: "delivering", color: "text-blue-700 bg-blue-50", barColor: "#3B82F6" },
  { status: "delivered", color: "text-emerald-700 bg-emerald-50", barColor: "#10B981" },
  { status: "cancelled", color: "text-rose-700 bg-rose-50", barColor: "#F43F5E" },
];

export default function OrderStatusBreakdown({
  statusCounts,
  totalOrders,
}: OrderStatusBreakdownProps) {
  const [showTableFallback, setShowTableFallback] = useState(false);

  return (
    <div
      role="region"
      aria-label="Phân bổ đơn hàng theo trạng thái"
      className="bg-white rounded-3xl p-5 sm:p-7 border border-stone-200/80 shadow-xs space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-base sm:text-lg font-bold text-bakery-chocolate">
            Phân Bổ Đơn Hàng Theo Trạng Thái
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Tổng cộng: <strong className="text-stone-900">{totalOrders} đơn hàng</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowTableFallback(!showTableFallback)}
          className="min-h-[44px] px-3 py-2 text-xs text-stone-500 hover:text-bakery-chocolate hover:underline transition inline-flex items-center justify-center"
          aria-expanded={showTableFallback}
          aria-controls="status-table-fallback"
        >
          {showTableFallback ? "Ẩn bảng" : "Bảng số liệu"}
        </button>
      </div>

      {/* SVG Horizontal Bar Chart */}
      <div className="space-y-3 pt-1">
        {STATUS_CONFIGS.map((cfg) => {
          const count = statusCounts[cfg.status] || 0;
          const percentage =
            totalOrders > 0 ? Math.round((count / totalOrders) * 100) : 0;

          return (
            <div key={cfg.status} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-stone-700 flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cfg.barColor }}
                    aria-hidden="true"
                  />
                  {getOrderStatusLabel(cfg.status)}
                </span>
                <span className="font-mono text-stone-600 font-semibold">
                  {count} đơn ({percentage}%)
                </span>
              </div>

              {/* Progress bar container */}
              <div
                className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={count}
                aria-valuemin={0}
                aria-valuemax={totalOrders}
                aria-label={`${getOrderStatusLabel(cfg.status)}: ${count} đơn`}
              >
                <div
                  className="h-full rounded-full transition-all duration-500 motion-reduce:transition-none"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: cfg.barColor,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Accessible Table Fallback */}
      {showTableFallback && (
        <div
          id="status-table-fallback"
          className="mt-3 pt-3 border-t border-stone-200"
        >
          <table className="w-full text-left text-xs text-stone-700">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 font-semibold">
                <th className="py-1.5">Trạng thái</th>
                <th className="py-1.5 text-right">Số lượng đơn</th>
                <th className="py-1.5 text-right">Tỷ lệ (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {STATUS_CONFIGS.map((cfg) => {
                const count = statusCounts[cfg.status] || 0;
                const pct = totalOrders > 0 ? ((count / totalOrders) * 100).toFixed(1) : "0.0";
                return (
                  <tr key={cfg.status}>
                    <td className="py-1.5">{getOrderStatusLabel(cfg.status)}</td>
                    <td className="py-1.5 text-right font-mono font-bold text-stone-900">{count}</td>
                    <td className="py-1.5 text-right font-mono text-stone-500">{pct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
