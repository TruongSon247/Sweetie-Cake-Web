"use client";

import React from "react";
import { OrderStatus } from "@/lib/types";
import { Check, Clock, XCircle } from "lucide-react";
import { formatDateTime } from "@/lib/formatters";

interface OrderMiniTimelineProps {
  status: OrderStatus;
  statusHistory?: Array<{
    status: OrderStatus;
    timestamp: string;
    note?: string;
  }>;
}

const STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: "pending", label: "Đặt đơn" },
  { key: "confirmed", label: "Xác nhận" },
  { key: "preparing", label: "Làm bánh" },
  { key: "delivering", label: "Đang giao" },
  { key: "delivered", label: "Hoàn tất" },
];

const STATUS_RANK: Record<string, number> = {
  pending: 1,
  confirmed: 2,
  preparing: 3,
  ready: 3, // Grouped with preparing/kitchen
  delivering: 4,
  delivered: 5,
  cancelled: -1,
};

export default function OrderMiniTimeline({
  status,
  statusHistory = [],
}: OrderMiniTimelineProps) {
  if (status === "cancelled") {
    const cancelEvent = statusHistory.find((h) => h.status === "cancelled");
    return (
      <div
        role="region"
        aria-label="Trạng thái đơn hàng: Đã hủy"
        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold"
      >
        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
        <span>Đơn hàng đã được hủy</span>
        {cancelEvent?.timestamp && (
          <span className="text-rose-600/80 font-normal">
            ({formatDateTime(cancelEvent.timestamp)})
          </span>
        )}
      </div>
    );
  }

  const currentRank = STATUS_RANK[status] || 1;
  const latestHistory = statusHistory[statusHistory.length - 1];

  return (
    <div
      role="region"
      aria-label="Tiến độ đơn hàng"
      className="bg-stone-50/80 rounded-2xl p-3 sm:p-4 border border-stone-200/70 space-y-2.5"
    >
      {/* Progress steps */}
      <div className="relative flex items-center justify-between">
        {/* Background track line */}
        <div className="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-1 bg-stone-200 -z-0 rounded-full" />

        {/* Dynamic active track line */}
        <div
          className="absolute left-3 top-1/2 -translate-y-1/2 h-1 bg-emerald-500 -z-0 rounded-full transition-all duration-500"
          style={{
            width: `${Math.min(100, Math.max(0, ((currentRank - 1) / (STEPS.length - 1)) * 100))}%`,
          }}
        />

        {/* Steps dots */}
        {STEPS.map((step, idx) => {
          const stepRank = idx + 1;
          const isDone = currentRank > stepRank;
          const isCurrent = currentRank === stepRank;

          return (
            <div
              key={step.key}
              className="relative z-10 flex flex-col items-center"
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                  isDone
                    ? "bg-emerald-600 text-white shadow-xs"
                    : isCurrent
                    ? "bg-bakery-chocolate text-white ring-4 ring-amber-200/80 scale-110 shadow-xs"
                    : "bg-white text-stone-400 border-2 border-stone-300"
                }`}
              >
                {isDone ? (
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                ) : isCurrent ? (
                  <Clock className="w-3 h-3 animate-pulse" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-stone-300" />
                )}
              </div>
              <span
                className={`text-[10px] sm:text-[11px] font-semibold mt-1 whitespace-nowrap ${
                  isCurrent
                    ? "text-bakery-chocolate font-bold"
                    : isDone
                    ? "text-emerald-800"
                    : "text-stone-400"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Latest note / timestamp */}
      {latestHistory?.timestamp && (
        <div className="text-[11px] text-stone-500 flex items-center justify-between pt-1 border-t border-stone-200/50">
          <span>
            {latestHistory.note || "Đang xử lý theo quy trình bếp lạnh Sweetie Cake"}
          </span>
          <span className="tabular-nums text-stone-600 font-medium">
            {formatDateTime(latestHistory.timestamp)}
          </span>
        </div>
      )}
    </div>
  );
}
