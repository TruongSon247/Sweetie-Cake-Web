"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Filter,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  ExternalLink,
  Search,
} from "lucide-react";
import { StorageService } from "@/lib/storage";
import { Order, OrderStatus, PaymentStatus } from "@/lib/types";
import { formatVND, formatDateTime, getOrderStatusBadge, getOrderStatusLabel, getPaymentStatusLabel } from "@/lib/formatters";
import { useToast } from "@/context/ToastContext";

function mapDbOrderToClient(raw: any): Order {
  let statusHistory = [];
  try {
    statusHistory =
      typeof raw.statusHistory === "string"
        ? JSON.parse(raw.statusHistory)
        : raw.statusHistory || [];
  } catch {}

  const mappedItems = (raw.items || []).map((it: any) => {
    let cust = {};
    try {
      cust =
        typeof it.customization === "string"
          ? JSON.parse(it.customization)
          : it.customization || {};
    } catch {}

    return {
      productId: it.productId,
      productName: it.productName,
      productImage: it.productImage || "/images/cakes/hero-cake.jpg",
      variantName: it.variantName,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      totalPrice: it.totalPrice,
      customization: cust,
    };
  });

  return {
    id: raw.id,
    createdAt:
      typeof raw.createdAt === "string"
        ? raw.createdAt
        : new Date(raw.createdAt).toISOString(),
    customer: {
      fullName: raw.customerName,
      phone: raw.customerPhone,
      email: raw.customerEmail || "",
    },
    delivery: {
      fullName: raw.customerName,
      phone: raw.customerPhone,
      email: raw.customerEmail || "",
      address: raw.address,
      ward: raw.ward || "",
      district: raw.district || "",
      city: raw.city || "",
      deliveryDate: raw.deliveryDate,
      deliveryTimeSlot: raw.deliveryTimeSlot,
      notes: raw.notes || undefined,
    },
    items: mappedItems,
    subtotal: raw.subtotal,
    discountAmount: raw.discountAmount || 0,
    couponCode: raw.couponCode || undefined,
    deliveryFee: raw.deliveryFee || 0,
    totalAmount: raw.totalAmount,
    paymentMethod: (raw.paymentMethod?.toLowerCase() || "vietqr") as any,
    paymentStatus: (raw.paymentStatus?.toLowerCase() || "unpaid") as any,
    status: (raw.status?.toLowerCase() || "pending") as any,
    statusHistory: statusHistory.map((h: any) => ({
      status: (h.status?.toLowerCase() || "pending") as any,
      timestamp: h.timestamp,
      note: h.note,
    })),
  };
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const toast = useToast();

  const loadOrders = async () => {
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        const mapped = data.data.map(mapDbOrderToClient);
        setOrders(mapped);
        return;
      }
    } catch {}
    setOrders(StorageService.getOrders());
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus.toUpperCase(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(
          "Cập nhật thành công!",
          `Đơn hàng #${orderId} chuyển sang: ${getOrderStatusLabel(newStatus)}`
        );
        loadOrders();
        StorageService.updateOrderStatus(orderId, newStatus);
        return;
      }
    } catch {}

    const updated = StorageService.updateOrderStatus(orderId, newStatus);
    if (updated) {
      loadOrders();
      toast.success(
        "Cập nhật thành công!",
        `Đơn hàng #${orderId} chuyển sang: ${getOrderStatusLabel(newStatus)}`
      );
    }
  };

  const handlePaymentStatusChange = async (
    orderId: string,
    newPayment: PaymentStatus
  ) => {
    try {
      const targetOrder = orders.find((o) => o.id === orderId);
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: (targetOrder?.status || "PENDING").toUpperCase(),
          paymentStatus: newPayment.toUpperCase(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(
          "Đã cập nhật thanh toán!",
          `Đơn hàng #${orderId}: ${getPaymentStatusLabel(newPayment)}`
        );
        loadOrders();
        StorageService.updatePaymentStatus(orderId, newPayment);
        return;
      }
    } catch {}

    const updated = StorageService.updatePaymentStatus(orderId, newPayment);
    if (updated) {
      loadOrders();
      toast.success(
        "Đã cập nhật thanh toán!",
        `Đơn hàng #${orderId}: ${getPaymentStatusLabel(newPayment)}`
      );
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (filterStatus !== "all" && o.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchId = o.id.toLowerCase().includes(q);
      const matchName = o.customer.fullName.toLowerCase().includes(q);
      const matchPhone = o.customer.phone.includes(q);
      if (!matchId && !matchName && !matchPhone) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
            Quản Lý Đơn Hàng
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Theo dõi, cập nhật tiến độ làm bánh và giao hàng cho khách hàng theo thời gian thực.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Tìm theo mã đơn hoặc khách..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2 pl-9 text-xs outline-none focus:border-bakery-chocolate"
          />
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-stone-200/60 p-1 rounded-xl">
        {[
          { id: "all", label: "Tất cả" },
          { id: "pending", label: "Chờ xác nhận" },
          { id: "confirmed", label: "Đã xác nhận" },
          { id: "preparing", label: "Đang làm bánh" },
          { id: "ready", label: "Bánh hoàn thành" },
          { id: "delivering", label: "Đang giao" },
          { id: "delivered", label: "Đã giao" },
          { id: "cancelled", label: "Đã hủy" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterStatus === tab.id
                ? "bg-white text-bakery-chocolate shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-stone-200 text-stone-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-4">Mã Đơn & Thời Gian</th>
                <th className="p-4">Khách Hàng & Địa Chỉ</th>
                <th className="p-4">Sản Phẩm & Yêu Cầu</th>
                <th className="p-4">Tổng Tiền</th>
                <th className="p-4">Thanh Toán</th>
                <th className="p-4">Trạng Thái Đơn Hàng</th>
                <th className="p-4 text-right">Hành Động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-stone-400">
                    Không tìm thấy đơn hàng nào.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const badge = getOrderStatusBadge(order.status);

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-stone-50/60 transition"
                    >
                      <td className="p-4">
                        <span className="font-mono font-bold text-stone-900 block text-sm">
                          #{order.id}
                        </span>
                        <span className="text-[11px] text-stone-400 mt-0.5 block">
                          {formatDateTime(order.createdAt)}
                        </span>
                      </td>

                      <td className="p-4">
                        <p className="font-semibold text-stone-900">
                          {order.customer.fullName}
                        </p>
                        <p className="text-stone-500">{order.customer.phone}</p>
                        <p className="text-[11px] text-stone-400 max-w-xs truncate">
                          {order.delivery.address}, {order.delivery.ward}
                        </p>
                      </td>

                      <td className="p-4 max-w-xs">
                        {order.items.map((i, idx) => (
                          <div key={idx} className="mb-1">
                            <span className="font-bold text-stone-800">
                              {i.quantity}&times; {i.productName}
                            </span>{" "}
                            <span className="text-stone-400">
                              ({i.variantName})
                            </span>
                            {i.customization.cakeMessage && (
                              <p className="text-[11px] text-bakery-chocolate italic">
                                &ldquo;{i.customization.cakeMessage}&rdquo;
                              </p>
                            )}
                          </div>
                        ))}
                      </td>

                      <td className="p-4 font-bold text-bakery-chocolate text-sm whitespace-nowrap">
                        {formatVND(order.totalAmount)}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <select
                          value={order.paymentStatus}
                          onChange={(e) =>
                            handlePaymentStatusChange(
                              order.id,
                              e.target.value as PaymentStatus
                            )
                          }
                          className={`text-[11px] font-bold px-2 py-1 rounded-lg border cursor-pointer outline-none ${
                            order.paymentStatus === "paid"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          <option value="unpaid">Chưa thanh toán</option>
                          <option value="paid">Đã thanh toán</option>
                          <option value="refunded">Hoàn tiền</option>
                        </select>
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white cursor-pointer outline-none focus:border-bakery-chocolate"
                        >
                          <option value="pending">Chờ xác nhận</option>
                          <option value="confirmed">Đã xác nhận</option>
                          <option value="preparing">Đang làm bánh</option>
                          <option value="ready">Bánh hoàn thành</option>
                          <option value="delivering">Đang giao hàng</option>
                          <option value="delivered">Đã giao hàng</option>
                          <option value="cancelled">Đã hủy đơn</option>
                        </select>
                      </td>

                      <td className="p-4 text-right whitespace-nowrap">
                        <Link
                          href={`/orders/${order.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-bakery-chocolate hover:text-bakery-pink bg-bakery-cream px-3 py-1.5 rounded-xl transition"
                        >
                          <span>Xem</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
