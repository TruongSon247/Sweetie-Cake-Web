"use client";

import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import { StorageService } from "@/lib/storage";
import { Order, CustomCakeRequest, Product } from "@/lib/types";
import { formatVND, formatDate, getOrderStatusBadge, getOrderStatusLabel } from "@/lib/formatters";

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomCakeRequest[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    setOrders(StorageService.getOrders());
    setCustomRequests(StorageService.getCustomRequests());
    setProducts(StorageService.getProducts());
  }, []);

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
      {/* Title */}
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
          Bảng Điều Khiển Quản Trị
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">
          Tổng quan số liệu kinh doanh, trạng thái đơn hàng và yêu cầu từ khách hàng hôm nay.
        </p>
      </div>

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
              className="p-4 rounded-2xl bg-[#FAF8F5] border border-stone-200 space-y-2 text-xs"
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
