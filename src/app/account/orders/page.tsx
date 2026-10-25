"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Package,
  Search,
  Calendar,
  ArrowRight,
  Clock,
  ExternalLink,
  ShoppingBag,
  RotateCcw,
} from "lucide-react";
import { StorageService } from "@/lib/storage";
import { Order, OrderStatus, Product } from "@/lib/types";
import { formatVND, formatDate, getOrderStatusBadge, getOrderStatusLabel } from "@/lib/formatters";
import { mapDbOrderToClient } from "@/lib/order-mapper";
import { OrderCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { buildReorderPlan } from "@/lib/reorder-helper";
import OrderMiniTimeline from "@/components/orders/OrderMiniTimeline";

export default function AccountOrdersPage() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { addItem, setIsCartOpen } = useCart();
  const toast = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [lookupId, setLookupId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [isReorderingId, setIsReorderingId] = useState<string | null>(null);

  const handleReorder = async (order: Order) => {
    try {
      setIsReorderingId(order.id);
      let currentProducts = catalogProducts;
      if (currentProducts.length === 0) {
        const res = await fetch("/api/products");
        const json = await res.json();
        if (res.ok && json.success && Array.isArray(json.data)) {
          currentProducts = json.data;
          setCatalogProducts(json.data);
        }
      }

      const plan = buildReorderPlan(order.items, currentProducts);

      if (!plan.success || plan.itemsToReorder.length === 0) {
        toast.error("Không thể mua lại đơn", plan.summaryMessage);
        return;
      }

      // Add each valid item to CartContext with recalculated current unit price
      for (const it of plan.itemsToReorder) {
        addItem(it.product, it.customization, it.quantity);
      }

      // Open cart drawer so customer can inspect items
      setIsCartOpen(true);

      if (plan.skippedItems.length > 0) {
        toast.info("Mua lại một phần", plan.summaryMessage);
      } else {
        toast.success("Mua lại đơn thành công!", plan.summaryMessage);
      }
    } catch (err) {
      console.error("Reorder error:", err);
      toast.error("Lỗi hệ thống", "Không thể hoàn tất thêm món vào giỏ hàng.");
    } finally {
      setIsReorderingId(null);
    }
  };

  useEffect(() => {
    if (isAuthLoading) return;

    async function fetchOrders() {
      if (!isAuthenticated) {
        // Guest mode: show orders placed from current browser session without hitting 401 API
        setIsGuest(true);
        const local = StorageService.getOrders();
        setOrders(local);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const res = await fetch("/api/orders");
        const data = await res.json();
        if (res.ok && data.success && Array.isArray(data.data)) {
          setOrders(data.data.map(mapDbOrderToClient));
          setIsGuest(false);
          return;
        }
      } catch (err) {
        console.error("Account orders fetch error:", err);
      } finally {
        setIsLoading(false);
      }

      setIsGuest(true);
      const local = StorageService.getOrders();
      setOrders(local);
    }

    fetchOrders();
  }, [isAuthenticated, isAuthLoading]);

  const filteredOrders = orders.filter((order) => {
    if (filterStatus !== "all" && order.status !== filterStatus) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchId = order.id.toLowerCase().includes(q);
      const matchCustomer = order.customer.fullName.toLowerCase().includes(q);
      const matchPhone = order.customer.phone.includes(q);
      if (!matchId && !matchCustomer && !matchPhone) return false;
    }
    return true;
  });

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lookupId.trim()) {
      window.location.href = `/orders/${lookupId.trim().toUpperCase()}`;
    }
  };

  return (
    <div className="min-h-screen bg-bakery-paper py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-stone-500">
          <Link href="/" className="hover:text-bakery-chocolate transition">
            Trang Chủ
          </Link>
          <span>/</span>
          <span className="text-bakery-chocolate font-semibold">
            Lịch Sử Đơn Hàng & Tra Cứu
          </span>
        </nav>

        {/* Header & Quick Lookup Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
              Đơn Hàng Của Bạn
            </h1>
            <p className="text-stone-500 text-xs sm:text-sm mt-1">
              Theo dõi lộ trình làm bánh, tiến độ giao xe lạnh và lịch sử mua sắm.
            </p>
          </div>

          {/* Quick Lookup form for guests */}
          <form
            onSubmit={handleLookupSubmit}
            className="flex items-center gap-2 bg-bakery-paper p-2 rounded-2xl border border-stone-200"
          >
            <label htmlFor="order-lookup-id" className="sr-only">
              Nhập mã đơn hàng để tra cứu
            </label>
            <input
              id="order-lookup-id"
              type="text"
              placeholder="Nhập mã đơn (vd: SW-849201)"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              className="bg-transparent text-xs sm:text-sm px-3 py-2 outline-none font-mono uppercase text-stone-900 w-44 sm:w-56 min-h-[44px]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light active:scale-[0.98] transition"
            >
              Tra cứu
            </button>
          </form>
        </div>

        {/* Guest mode notification */}
        {isGuest && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <span className="text-base">💡</span>
              <span>
                <strong>Chế độ Khách vãng lai:</strong> Danh sách hiển thị các đơn bạn đã đặt trên thiết bị này. Đăng nhập để đồng bộ và quản lý đơn hàng vĩnh viễn.
              </span>
            </div>
            <Link
              href="/auth/login"
              className="min-h-[44px] inline-flex items-center justify-center px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition shadow-xs shrink-0"
            >
              Đăng nhập ngay
            </Link>
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5 bg-stone-200/60 p-1 rounded-xl">
            {[
              { id: "all", label: "Tất cả đơn" },
              { id: "pending", label: "Chờ xác nhận" },
              { id: "preparing", label: "Đang làm bánh" },
              { id: "delivering", label: "Đang giao" },
              { id: "delivered", label: "Đã giao thành công" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  filterStatus === tab.id
                    ? "bg-white text-bakery-chocolate shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <label htmlFor="order-search-query" className="sr-only">
              Tìm đơn hàng theo tên hoặc số điện thoại
            </label>
            <input
              id="order-search-query"
              type="text"
              placeholder="Tìm theo tên hoặc SĐT..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] bg-white border border-stone-200 rounded-xl px-4 py-2.5 pl-9 text-xs outline-none focus:border-bakery-chocolate transition"
            />
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Orders List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((idx) => (
              <OrderCardSkeleton key={idx} />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <EmptyState
            icon={<Package className="w-8 h-8 text-bakery-chocolate/60" />}
            title="Không tìm thấy đơn hàng nào"
            description="Chưa có đơn hàng nào khớp với điều kiện tìm kiếm hiện tại."
            action={
              <Link
                href="/products"
                className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light active:scale-[0.98] transition shadow-warm"
              >
                Đặt bánh ngay
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const badge = getOrderStatusBadge(order.status);

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs hover:border-bakery-chocolate/20 transition-all space-y-4"
                >
                  {/* Order header row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-base text-stone-900">
                        #{order.id}
                      </span>
                      <span className="text-stone-300">&bull;</span>
                      <span className="text-xs text-stone-500">
                        Đặt ngày: {formatDate(order.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-3 py-1 rounded-full font-bold border ${badge.bg} ${badge.text} ${badge.border}`}
                      >
                        {getOrderStatusLabel(order.status)}
                      </span>
                      <Link
                        href={`/orders/${order.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-bakery-chocolate hover:text-bakery-pink ml-2"
                      >
                        Chi tiết lộ trình <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Items snapshot */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div className="space-y-2">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3 text-xs">
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0 border">
                            <Image
                              src={item.productImage}
                              alt={item.productName}
                              fill
                              className="object-cover"
                              sizes="48px"
                            />
                          </div>
                          <div>
                            <p className="font-bold text-stone-900">
                              {item.productName}
                            </p>
                            <p className="text-[11px] text-stone-500">
                              {item.variantName} &times; {item.quantity}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col md:items-end justify-center text-xs space-y-1 bg-bakery-paper p-4 rounded-2xl md:bg-transparent md:p-0">
                      <p className="text-stone-500">
                        Giao đến: <strong>{order.delivery.address}</strong>
                      </p>
                      <p className="text-stone-500">
                        Lịch giao: <strong>{order.delivery.deliveryDate}</strong> ({order.delivery.deliveryTimeSlot})
                      </p>
                      <p className="pt-1 text-stone-900 font-bold text-sm">
                        Tổng thanh toán:{" "}
                        <span className="font-serif text-lg text-bakery-chocolate">
                          {formatVND(order.totalAmount)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Mini Timeline (Feature A1) */}
                  <OrderMiniTimeline
                    status={order.status}
                    statusHistory={order.statusHistory}
                  />

                  {/* Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
                    <div className="text-xs text-stone-500">
                      Tổng cộng:{" "}
                      <span className="font-bold text-stone-800">
                        {order.items.reduce((s, it) => s + (it.quantity || 1), 0)} món bánh
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/orders/${order.id}`}
                        aria-label={`Xem lộ trình chi tiết đơn #${order.id}`}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                      >
                        <span>Chi tiết</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleReorder(order)}
                        disabled={isReorderingId === order.id}
                        aria-label={`Mua lại đơn hàng #${order.id}`}
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-bakery-chocolate hover:bg-bakery-chocolate-light text-white text-xs font-bold inline-flex items-center gap-1.5 transition shadow-warm active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        <RotateCcw
                          className={`w-3.5 h-3.5 ${
                            isReorderingId === order.id ? "animate-spin" : ""
                          }`}
                        />
                        <span>
                          {isReorderingId === order.id ? "Đang thêm..." : "Mua lại đơn này"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
