"use client";

import React, { useState } from "react";
import { formatVND } from "@/lib/formatters";
import { DailyRevenuePoint } from "@/lib/admin-metrics";

interface RevenueChartProps {
  data: DailyRevenuePoint[];
  periodDays: 7 | 30;
  onPeriodChange: (days: 7 | 30) => void;
  totalRevenueInPeriod: number;
}

export default function RevenueChart({
  data,
  periodDays,
  onPeriodChange,
  totalRevenueInPeriod,
}: RevenueChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showTableFallback, setShowTableFallback] = useState(false);

  // SVG dimensions
  const svgWidth = 640;
  const svgHeight = 240;
  const paddingLeft = 65;
  const paddingRight = 25;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  // Max value calculation for Y-scale
  const rawMax = Math.max(...data.map((d) => d.revenue), 0);
  // Round up to nearest nice number (e.g. 500k, 1M, 2M)
  const maxRevenue = rawMax === 0 ? 1000000 : Math.ceil(rawMax / 200000) * 200000;

  // Coordinate mapping
  const points = data.map((d, idx) => {
    const x =
      data.length <= 1
        ? paddingLeft + chartWidth / 2
        : paddingLeft + (idx / (data.length - 1)) * chartWidth;
    const y =
      maxRevenue === 0
        ? paddingTop + chartHeight
        : paddingTop + chartHeight - (d.revenue / maxRevenue) * chartHeight;
    return { x, y, ...d };
  });

  // Construct SVG Path string for line and area fill
  const linePathD = points.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
  }, "");

  const areaPathD =
    points.length > 0
      ? `${linePathD} L ${points[points.length - 1].x} ${
          paddingTop + chartHeight
        } L ${points[0].x} ${paddingTop + chartHeight} Z`
      : "";

  // 4 Y-axis horizontal grid lines
  const gridLines = [0, 0.33, 0.66, 1].map((pct) => {
    const val = Math.round(maxRevenue * pct);
    const y = paddingTop + chartHeight - pct * chartHeight;
    return { val, y };
  });

  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : null;

  return (
    <div
      role="region"
      aria-label={`Biểu đồ xu hướng doanh thu ${periodDays} ngày qua`}
      className="bg-white rounded-3xl p-5 sm:p-7 border border-stone-200/80 shadow-xs space-y-4"
    >
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-base sm:text-lg font-bold text-bakery-chocolate">
              Xu Hướng Doanh Thu Thực Tế (PAID)
            </h2>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/60">
              Chỉ tính đơn đã thanh toán
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Tổng {periodDays} ngày qua:{" "}
            <strong className="text-stone-900 font-bold">
              {formatVND(totalRevenueInPeriod)}
            </strong>
          </p>
        </div>

        {/* Period Selector & A11y toggle */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="bg-bakery-cream/70 p-1 rounded-2xl flex items-center border border-bakery-chocolate/10 text-xs">
            <button
              type="button"
              onClick={() => onPeriodChange(7)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl font-bold transition inline-flex items-center justify-center ${
                periodDays === 7
                  ? "bg-bakery-chocolate text-white shadow-xs"
                  : "text-stone-600 hover:text-bakery-chocolate"
              }`}
              aria-pressed={periodDays === 7}
            >
              7 Ngày
            </button>
            <button
              type="button"
              onClick={() => onPeriodChange(30)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl font-bold transition inline-flex items-center justify-center ${
                periodDays === 30
                  ? "bg-bakery-chocolate text-white shadow-xs"
                  : "text-stone-600 hover:text-bakery-chocolate"
              }`}
              aria-pressed={periodDays === 30}
            >
              30 Ngày
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTableFallback(!showTableFallback)}
            className="min-h-[44px] px-3 py-2 text-xs text-stone-500 hover:text-bakery-chocolate hover:underline transition inline-flex items-center justify-center"
            aria-expanded={showTableFallback}
            aria-controls="revenue-table-fallback"
          >
            {showTableFallback ? "Ẩn bảng" : "Bảng số liệu"}
          </button>
        </div>
      </div>

      {/* SVG Pure Chart */}
      <div className="relative w-full overflow-hidden select-none">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto max-h-[260px] overflow-visible"
          aria-hidden="true"
        >
          <defs>
            {/* Linear gradient for area fill */}
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C99A45" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#C99A45" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines and Y labels */}
          {gridLines.map((line, idx) => (
            <g key={idx}>
              <line
                x1={paddingLeft}
                y1={line.y}
                x2={svgWidth - paddingRight}
                y2={line.y}
                stroke="#E7E5E4"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={paddingLeft - 8}
                y={line.y + 4}
                textAnchor="end"
                className="text-[10px] fill-stone-600 font-mono"
              >
                {line.val === 0 ? "0₫" : line.val >= 1000000 ? `${(line.val / 1000000).toFixed(1)}Tr` : `${Math.round(line.val / 1000)}k`}
              </text>
            </g>
          ))}

          {/* Area fill */}
          {areaPathD && (
            <path
              d={areaPathD}
              fill="url(#revenueGradient)"
              className="transition-all duration-300"
            />
          )}

          {/* Line stroke */}
          {linePathD && (
            <path
              d={linePathD}
              fill="none"
              stroke="#C99A45"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-300"
            />
          )}

          {/* X axis labels */}
          {points.map((pt, idx) => {
            // If 30 days, only show every 4th or 5th label to prevent overlapping
            const shouldShowLabel =
              periodDays === 7 ||
              idx === 0 ||
              idx === points.length - 1 ||
              idx % 5 === 0;

            if (!shouldShowLabel) return null;

            return (
              <text
                key={pt.dateKey}
                x={pt.x}
                y={svgHeight - 12}
                textAnchor="middle"
                className="text-[10px] fill-stone-600 font-medium font-mono"
              >
                {pt.displayDate}
              </text>
            );
          })}

          {/* Interactive hover points & hit areas */}
          {points.map((pt, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <g
                key={`point-${pt.dateKey}`}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                {/* Hit area for easy mouse touch */}
                <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />

                {/* Inner dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 5.5 : 3}
                  fill={isHovered ? "#3D2314" : "#C99A45"}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="transition-all duration-150 motion-reduce:transition-none"
                />
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip Card (Rendered via HTML for clean typography) */}
        {activePoint && (
          <div
            className="absolute top-2 right-4 sm:right-6 bg-bakery-chocolate text-white px-3 py-2 rounded-xl text-xs shadow-warm pointer-events-none space-y-0.5 animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none"
          >
            <div className="flex items-center justify-between gap-3 text-[11px] text-bakery-cream/70">
              <span>Ngày: {activePoint.displayDate} ({activePoint.dateKey})</span>
              <span>{activePoint.orderCount} đơn</span>
            </div>
            <div className="font-bold text-amber-300 font-serif text-sm">
              {formatVND(activePoint.revenue)}
            </div>
          </div>
        )}
      </div>

      {/* Accessible Table Fallback (for screen readers and textual review) */}
      {showTableFallback && (
        <div
          id="revenue-table-fallback"
          className="mt-3 pt-3 border-t border-stone-200 overflow-x-auto"
        >
          <table className="w-full text-left text-xs text-stone-700">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 font-semibold">
                <th className="py-1.5 pr-4">Ngày</th>
                <th className="py-1.5 pr-4">Số đơn</th>
                <th className="py-1.5 text-right">Doanh thu (PAID)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.map((row) => (
                <tr key={row.dateKey} className="hover:bg-stone-50">
                  <td className="py-1.5 pr-4 font-mono">{row.dateKey}</td>
                  <td className="py-1.5 pr-4">{row.orderCount} đơn</td>
                  <td className="py-1.5 text-right font-bold text-stone-900 font-mono">
                    {formatVND(row.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
