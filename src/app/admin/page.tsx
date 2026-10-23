"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  Palette,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  Package,
  Sparkles,
  Lightbulb,
  ChefHat,
  RefreshCw,
} from "lucide-react";
import { Order, CustomCakeRequest, Product } from "@/lib/types";
import { formatVND, formatDate, getOrderStatusBadge, getOrderStatusLabel } from "@/lib/formatters";
import { mapDbOrderToClient } from "@/lib/order-mapper";

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomCakeRequest[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [aiSummary, setAiSummary] = useState<{
    summary: string;
    insights: string[];
    recommendations: string[];
    orderCount?: number;
    totalRevenue?: number;
  } | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);

  const fetchAiSummary = async () => {
    try {
      setIsLoadingAi(true);
      const res = await fetch("/api/ai/admin-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "summarize-revenue" }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setAiSummary(data.data);
      }
    } catch (err) {
      console.error("AI summary error:", err);
    } finally {
      setIsLoadingAi(false);
    }
  };

  const loadDashboardData = useCallback(async () => {
    try {
      const [ordersRes, customRes, productsRes] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/custom-cakes"),
        fetch("/api/products"),
      ]);

      if (ordersRes.ok) {
        const ordersJson = await ordersRes.json();
        if (ordersJson.success && Array.isArray(ordersJson.data)) {
          setOrders(ordersJson.data.map(mapDbOrderToClient));
        }
      }

      if (customRes.ok) {
        const customJson = await customRes.json();
        if (customJson.success && Array.isArray(customJson.data)) {
          setCustomRequests(customJson.data);
        }
      }

      if (productsRes.ok) {
        const prodJson = await productsRes.json();
        if (prodJson.success && Array.isArray(prodJson.data)) {
          setProducts(prodJson.data);
        }
      }
    } catch (err) {
      console.error("Dashboard data load error:", err);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 15000);
    return () => clearInterval(interval);
  }, [loadDashboardData]);

  // Compute KPIs
  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const preparingOrders = orders.filter((o) => o.status === "preparing").length;
  const pendingCustomQuotes = customRequests.filter(
    (r) => r.status === "pending_quote"
  ).length;

  return (
    <div className="space-y-8">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
            Bảng Điều Khiển Quản Trị
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Tổng quan số liệu kinh doanh, trạng thái đơn hàng và yêu cầu từ khách hàng hôm nay.
          </p>
        </div>

        <button
          onClick={fetchAiSummary}
          disabled={isLoadingAi}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-900 border border-amber-300/80 text-xs font-bold transition shadow-xs self-start sm:self-auto disabled:opacity-60"
        >
          <Sparkles className={`w-4 h-4 text-amber-600 ${isLoadingAi ? "animate-spin" : ""}`} />
          <span>{isLoadingAi ? "AI đang phân tích số liệu..." : "✨ AI Phân Tích Doanh Thu Tuần"}</span>
        </button>
      </div>

      {/* AI Copilot Insights Panel */}
      {aiSummary && (
        <div className="bg-gradient-to-br from-amber-50/90 via-rose-50/50 to-white rounded-3xl border border-amber-200/90 p-6 sm:p-7 shadow-xs space-y-4 animate-in fade-in-50 duration-300">
          <div className="flex items-center justify-between pb-3 border-b border-amber-200/60">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
                <ChefHat className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-sm text-stone-900">
                  Báo Cáo Thông Minh Từ Trợ Lý Bếp Trưởng AI
                </h3>
                <p className="text-[11px] text-amber-800">
                  Phân tích tự động dựa trên toàn bộ đơn hàng thực tế
                </p>
              </div>
            </div>
            <button
              onClick={fetchAiSummary}
              disabled={isLoadingAi}
              className="text-stone-400 hover:text-amber-800 p-1"
              title="Làm mới phân tích"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAi ? "animate-spin" : ""}`} />
            </button>
          </div>

          <p className="text-xs text-stone-700 leading-relaxed font-medium">
            {aiSummary.summary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* Insights */}
            <div className="bg-white/80 backdrop-blur-xs rounded-2xl p-4 border border-amber-100 space-y-2">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                Điểm Nhấn Vận Hành (Insights)
              </span>
              <ul className="space-y-1.5 text-[11px] text-stone-600">
                {aiSummary.insights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 leading-relaxed">
                    <span className="text-amber-500 font-bold mt-0.5">&bull;</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommendations */}
            <div className="bg-white/80 backdrop-blur-xs rounded-2xl p-4 border border-rose-100 space-y-2">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-rose-600" />
                Khuyến Nghị Cho Bếp Trưởng & Bán Hàng
              </span>
              <ul className="space-y-1.5 text-[11px] text-stone-600">
                {aiSummary.recommendations.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 leading-relaxed">
                    <span className="text-rose-500 font-bold mt-0.5">&bull;</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Tổng Doanh Thu</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 block">
            {formatVND(totalRevenue)}
          </span>
          <span className="text-[11px] text-emerald-600 font-semibold block">
            +18.4% so với tuần trước
          </span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Tổng Số Đơn Hàng</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 block">
            {orders.length} đơn
          </span>
          <span className="text-[11px] text-stone-500 block">
            {pendingOrders} đơn chờ xác nhận
          </span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Bánh Đang Làm Tại Bếp</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 block">
            {preparingOrders} ổ bánh
          </span>
          <span className="text-[11px] text-stone-500 block">
            Lịch giao trong 2 - 4 tiếng tới
          </span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs">
            <span>Yêu Cầu Bánh Theo Mẫu</span>
            <div className="w-8 h-8 rounded-xl bg-pink-50 text-bakery-pink flex items-center justify-center">
              <Palette className="w-4 h-4" />
            </div>
          </div>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 block">
            {customRequests.length} yêu cầu
          </span>
          <span className="text-[11px] text-rose-600 font-semibold block">
            {pendingCustomQuotes} yêu cầu cần báo giá
          </span>
        </div>
      </div>

      {/* Recent Orders Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="font-serif font-bold text-lg text-stone-900">
              Đơn Hàng Gần Đây
            </h3>
            <p className="text-xs text-stone-500">
              Cập nhật trạng thái làm bánh và giao hàng trực tiếp
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-bakery-chocolate hover:text-bakery-pink flex items-center gap-1"
          >
            Xem tất cả đơn <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="pb-3">Mã đơn</th>
                <th className="pb-3">Khách hàng</th>
                <th className="pb-3">Bánh đã đặt</th>
                <th className="pb-3">Thời gian giao</th>
                <th className="pb-3">Tổng tiền</th>
                <th className="pb-3">Trạng thái</th>
                <th className="pb-3 text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {orders.slice(0, 5).map((order) => {
                const badge = getOrderStatusBadge(order.status);
                return (
                  <tr key={order.id} className="hover:bg-stone-50/60 transition">
                    <td className="py-3.5 font-mono font-bold text-stone-900">
                      #{order.id}
                    </td>
                    <td className="py-3.5">
                      <p className="font-semibold text-stone-900">
                        {order.customer.fullName}
                      </p>
                      <p className="text-[11px] text-stone-400">
                        {order.customer.phone}
                      </p>
                    </td>
                    <td className="py-3.5 text-stone-700">
                      {order.items.map((i) => i.productName).join(", ")}
                    </td>
                    <td className="py-3.5 text-stone-600">
                      {order.delivery.deliveryDate} ({order.delivery.deliveryTimeSlot})
                    </td>
                    <td className="py-3.5 font-bold text-bakery-chocolate">
                      {formatVND(order.totalAmount)}
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border ${badge.bg} ${badge.text} ${badge.border}`}
                      >
                        {getOrderStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        href={`/orders/${order.id}`}
                        className="text-stone-400 hover:text-bakery-chocolate p-1 inline-block"
                        title="Xem trang tracking"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Custom Cake Requests Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="font-serif font-bold text-lg text-stone-900">
              Yêu Cầu Thiết Kế Bánh Riêng Cần Xử Lý
            </h3>
            <p className="text-xs text-stone-500">
              Báo giá và xác nhận yêu cầu từ khách hàng
            </p>
          </div>
          <Link
            href="/admin/custom-cakes"
            className="text-xs font-semibold text-bakery-chocolate hover:text-bakery-pink flex items-center gap-1"
          >
            Quản lý yêu cầu <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {customRequests.slice(0, 4).map((req) => (
            <div
              key={req.id}
              className="p-4 rounded-2xl bg-bakery-paper border border-stone-200 space-y-2 text-xs"
            >
              <div className="flex justify-between items-center">
                <span className="font-mono font-bold text-bakery-chocolate">
                  #{req.id}
                </span>
                <span className="text-[11px] text-stone-400">
                  {formatDate(req.createdAt)}
                </span>
              </div>
              <p className="font-bold text-stone-900">
                {req.customerName} &bull; SĐT: {req.customerPhone}
              </p>
              <p className="text-stone-600">
                <strong>Dịp:</strong> {req.occasion} &bull; {req.tiers}
              </p>
              <p className="text-stone-600 truncate">
                <strong>Hương vị:</strong> {req.flavor}
              </p>
              <div className="pt-2 flex justify-between items-center border-t border-stone-200">
                <span className="text-stone-500">
                  Dự toán: <strong>{formatVND(req.budgetEstimate)}</strong>
                </span>
                <Link
                  href="/admin/custom-cakes"
                  className="font-semibold text-bakery-pink hover:underline"
                >
                  Xử lý báo giá &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
