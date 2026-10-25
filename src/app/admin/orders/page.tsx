"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Search,
  Printer,
  Send,
  Sparkles,
  Download,
  Filter,
  X,
} from "lucide-react";
import { mapDbOrderToClient } from "@/lib/order-mapper";
import { Order, OrderStatus, PaymentStatus } from "@/lib/types";
import {
  formatVND,
  formatDateTime,
  getOrderStatusLabel,
  getPaymentStatusLabel,
} from "@/lib/formatters";
import { canTransitionOrder } from "@/lib/payment/state-machine";
import { downloadOrdersCsv } from "@/lib/csv-export";
import { useToast } from "@/context/ToastContext";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<string>("all");
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const toast = useToast();

  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [simOrderId, setSimOrderId] = useState<string>("");
  const [simGateway, setSimGateway] = useState<string>("VIETQR");
  const [simScenario, setSimScenario] = useState<string>("SUCCESS");
  const [simResult, setSimResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        const mapped = data.data.map(mapDbOrderToClient);
        setOrders(mapped);
        setSimOrderId((prev) => prev || (mapped[0]?.id ?? ""));
      }
    } catch (err) {
      console.error("Load orders error:", err);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 10000);
    return () => clearInterval(interval);
  }, [loadOrders]);

  useEffect(() => {
    if (!isSimulatorOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSimulating) {
        setIsSimulatorOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSimulatorOpen, isSimulating]);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    const currentOrder = orders.find((o) => o.id === orderId);
    if (currentOrder) {
      const check = canTransitionOrder(currentOrder.status, newStatus, "ADMIN");
      if (!check.allowed) {
        toast.error("Chuyển trạng thái không hợp lệ", check.reason);
        return;
      }
    }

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
      } else {
        toast.error("Không thể cập nhật", data.message || "Lỗi nghiệp vụ.");
      }
    } catch {
      toast.error("Lỗi kết nối", "Không thể cập nhật trạng thái đơn hàng.");
    }
  };

  const handleRunSimulator = async () => {
    if (!simOrderId) {
      toast.error("Vui lòng chọn đơn hàng cần giả lập Webhook!");
      return;
    }

    const order = orders.find((o) => o.id === simOrderId);
    if (!order) return;

    try {
      setIsSimulating(true);
      setSimResult(null);

      // Server-side signing and internal webhook dispatch
      const res = await fetch("/api/admin/simulate-webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          gateway: simGateway,
          scenario: simScenario,
        }),
      });

      const data = await res.json();
      setSimResult({
        statusCode: data.statusCode || res.status,
        payload: data.payload,
        signatureMasked: data.signatureMasked,
        response: data.response || data,
      });

      if (res.ok && data.success) {
        toast.success(
          "Webhook đã xử lý thành công!",
          data.response?.message || "Đã cập nhật thanh toán đơn hàng."
        );
        loadOrders();
      } else {
        toast.info(
          "Kết quả phản hồi Webhook",
          data.response?.message || data.message || "Đã nhận kết quả."
        );
      }
    } catch (err: any) {
      setSimResult({ error: err.message || "Lỗi mạng khi bắn Webhook." });
      toast.error("Lỗi khi bắn Webhook.");
    } finally {
      setIsSimulating(false);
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
      } else {
        toast.error("Lỗi cập nhật", data.message || "Không thể đổi trạng thái thanh toán.");
      }
    } catch {
      toast.error("Lỗi kết nối", "Không thể gửi yêu cầu cập nhật thanh toán.");
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (filterStatus !== "all" && o.status !== filterStatus) return false;
    if (filterPaymentStatus !== "all" && o.paymentStatus !== filterPaymentStatus) return false;
    if (filterPaymentMethod !== "all") {
      const m = (o.paymentMethod || "").toLowerCase();
      if (filterPaymentMethod === "card") {
        if (!m.includes("card")) return false;
      } else if (m !== filterPaymentMethod) {
        return false;
      }
    }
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

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Export CSV Button (Feature B2) */}
          <button
            type="button"
            onClick={() => {
              if (filteredOrders.length === 0) {
                toast.info("Không có dữ liệu", "Không có đơn hàng nào khớp với bộ lọc hiện tại để xuất CSV.");
                return;
              }
              const ok = downloadOrdersCsv(filteredOrders);
              if (ok) {
                toast.success("Xuất CSV thành công!", `Đã xuất ${filteredOrders.length} đơn hàng sang file CSV.`);
              }
            }}
            disabled={filteredOrders.length === 0}
            aria-label={`Xuất ${filteredOrders.length} đơn hàng sang CSV`}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition shrink-0 shadow-xs"
          >
            <Download className="w-3.5 h-3.5 shrink-0 text-amber-300" />
            <span>Xuất CSV ({filteredOrders.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (orders.length > 0 && !simOrderId) {
                setSimOrderId(orders[0].id);
              }
              setIsSimulatorOpen(true);
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/10 text-amber-900 border border-amber-300 text-xs font-bold hover:bg-amber-500/20 transition shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Giả Lập Webhook Ngân Hàng</span>
          </button>

          <div className="relative w-full sm:w-64">
            <input
              id="admin-orders-search"
              type="text"
              aria-label="Tìm theo mã đơn hoặc khách hàng"
              placeholder="Tìm theo mã đơn hoặc khách..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] bg-white border border-stone-200 rounded-xl px-4 py-2.5 pl-9 text-xs outline-none focus:border-bakery-chocolate text-stone-800"
            />
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-stone-200/60 p-1.5 rounded-2xl">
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
            type="button"
            onClick={() => setFilterStatus(tab.id)}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              filterStatus === tab.id
                ? "bg-white text-bakery-chocolate shadow-sm"
                : "text-stone-600 hover:text-stone-900 hover:bg-white/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Extended Filter Bar: Payment Status & Method */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-2xl border border-stone-200/80 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-stone-500 font-medium">
            <Filter className="w-3.5 h-3.5 text-stone-400" />
            <span>Bộ lọc nâng cao:</span>
          </div>

          {/* Payment Status Filter */}
          <div className="relative">
            <select
              id="filter-payment-status"
              aria-label="Lọc theo trạng thái thanh toán"
              value={filterPaymentStatus}
              onChange={(e) => setFilterPaymentStatus(e.target.value)}
              className="min-h-[40px] text-xs font-semibold px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-white focus:bg-white text-stone-800 outline-none focus:border-bakery-chocolate transition cursor-pointer"
            >
              <option value="all">Tất cả thanh toán</option>
              <option value="paid">Đã thanh toán (PAID)</option>
              <option value="unpaid">Chưa thanh toán (UNPAID)</option>
              <option value="refunded">Đã hoàn tiền (REFUNDED)</option>
            </select>
          </div>

          {/* Payment Method Filter */}
          <div className="relative">
            <select
              id="filter-payment-method"
              aria-label="Lọc theo phương thức thanh toán"
              value={filterPaymentMethod}
              onChange={(e) => setFilterPaymentMethod(e.target.value)}
              className="min-h-[40px] text-xs font-semibold px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-white focus:bg-white text-stone-800 outline-none focus:border-bakery-chocolate transition cursor-pointer"
            >
              <option value="all">Tất cả phương thức</option>
              <option value="vietqr">Chuyển khoản VietQR</option>
              <option value="cod">Tiền mặt (COD)</option>
              <option value="card">Thẻ ngân hàng</option>
            </select>
          </div>

          {/* Clear Filters Button */}
          {(filterStatus !== "all" || filterPaymentStatus !== "all" || filterPaymentMethod !== "all" || searchQuery.trim() !== "") && (
            <button
              type="button"
              onClick={() => {
                setFilterStatus("all");
                setFilterPaymentStatus("all");
                setFilterPaymentMethod("all");
                setSearchQuery("");
              }}
              className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition"
            >
              Xóa tất cả lọc
            </button>
          )}
        </div>

        <div className="text-xs text-stone-500 font-medium">
          Hiển thị <span className="font-bold text-stone-800">{filteredOrders.length}</span> / {orders.length} đơn hàng
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="bg-bakery-paper border-b border-stone-200 text-stone-500 font-semibold uppercase tracking-wider text-xs">
                <th className="p-4">Mã Đơn &amp; Thời Gian</th>
                <th className="p-4">Khách Hàng &amp; Địa Chỉ</th>
                <th className="p-4">Sản Phẩm &amp; Yêu Cầu</th>
                <th className="p-4">Tổng Tiền</th>
                <th className="p-4">Thanh Toán</th>
                <th className="p-4">Trạng Thái Đơn Hàng</th>
                <th className="p-4 text-right">Hành Động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-stone-500">
                    Không tìm thấy đơn hàng nào.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-stone-50/60 transition"
                  >
                    <td className="p-4 whitespace-nowrap">
                      <span className="font-mono font-bold text-stone-900 block text-sm">
                        #{order.id}
                      </span>
                      <span className="text-xs text-stone-500 mt-0.5 block">
                        {formatDateTime(order.createdAt)}
                      </span>
                    </td>

                    <td className="p-4">
                      <p className="font-semibold text-stone-900">
                        {order.customer.fullName}
                      </p>
                      <p className="text-stone-600">{order.customer.phone}</p>
                      <p className="text-xs text-stone-500 max-w-xs truncate">
                        {order.delivery.address}, {order.delivery.ward}
                      </p>
                    </td>

                    <td className="p-4 max-w-xs">
                      {order.items.map((i, idx) => (
                        <div key={idx} className="mb-1">
                          <span className="font-bold text-stone-800">
                            {i.quantity}&times; {i.productName}
                          </span>{" "}
                          <span className="text-stone-500">
                            ({i.variantName})
                          </span>
                          {i.customization.cakeMessage && (
                            <p className="text-xs text-bakery-chocolate italic">
                              &ldquo;{i.customization.cakeMessage}&rdquo;
                            </p>
                          )}
                        </div>
                      ))}
                    </td>

                    <td className="p-4 font-bold text-bakery-chocolate text-sm whitespace-nowrap tabular-nums">
                      {formatVND(order.totalAmount)}
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      <select
                        aria-label={`Trạng thái thanh toán đơn ${order.id}`}
                        value={order.paymentStatus}
                        onChange={(e) =>
                          handlePaymentStatusChange(
                            order.id,
                            e.target.value as PaymentStatus
                          )
                        }
                        className={`min-h-[44px] text-xs font-bold px-3 py-2 rounded-xl border cursor-pointer outline-none ${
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
                        aria-label={`Trạng thái đơn hàng ${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(
                            order.id,
                            e.target.value as OrderStatus
                          )
                        }
                        className="min-h-[44px] text-xs font-semibold px-3 py-2 rounded-xl border border-stone-200 bg-white cursor-pointer outline-none focus:border-bakery-chocolate text-stone-800"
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
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          href={`/orders/${order.id}/invoice`}
                          target="_blank"
                          title="In phiếu giao hàng & hóa đơn bánh"
                          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-bakery-chocolate bg-stone-100 hover:bg-stone-200/80 px-3 py-2 rounded-xl transition"
                        >
                          <Printer className="w-3.5 h-3.5 text-stone-500" />
                          <span>Phiếu Giao</span>
                        </Link>
                        <Link
                          href={`/orders/${order.id}`}
                          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-bakery-chocolate hover:text-bakery-pink bg-bakery-cream px-3.5 py-2 rounded-xl transition"
                        >
                          <span>Xem</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Webhook Simulator Modal */}
      {isSimulatorOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="webhook-sim-title"
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-5 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold shrink-0">
                  <Sparkles className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3
                    id="webhook-sim-title"
                    className="font-serif text-lg font-bold text-stone-900"
                  >
                    Giả Lập Webhook Thanh Toán (NAPAS / MoMo / ZaloPay)
                  </h3>
                  <p className="text-xs text-stone-500">
                    Kiểm thử luồng thanh toán thời gian thực, chữ ký số HMAC và tính Idempotent chống trừ tiền kép.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại giả lập webhook"
                onClick={() => setIsSimulatorOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-500 hover:text-stone-800 transition shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label
                  htmlFor="sim-order-select"
                  className="block font-semibold text-stone-700 mb-1.5"
                >
                  Chọn Đơn Hàng Thử Nghiệm
                </label>
                <select
                  id="sim-order-select"
                  value={simOrderId}
                  onChange={(e) => setSimOrderId(e.target.value)}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs font-mono font-medium outline-none focus:border-bakery-chocolate text-stone-800"
                >
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.id} - {o.customer.fullName} ({formatVND(o.totalAmount)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sim-gateway-select"
                  className="block font-semibold text-stone-700 mb-1.5"
                >
                  Cổng Thanh Toán Giả Lập
                </label>
                <select
                  id="sim-gateway-select"
                  value={simGateway}
                  onChange={(e) => setSimGateway(e.target.value)}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-bakery-chocolate text-stone-800"
                >
                  <option value="VIETQR">VietQR (NAPAS 247 - MBBank)</option>
                  <option value="MOMO">Ví Điện Tử MoMo</option>
                  <option value="ZALOPAY">ZaloPay Gateway</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="sim-scenario-select"
                  className="block font-semibold text-stone-700 mb-1.5"
                >
                  Kịch Bản Kiểm Thử (Test Scenario)
                </label>
                <select
                  id="sim-scenario-select"
                  value={simScenario}
                  onChange={(e) => setSimScenario(e.target.value)}
                  className="w-full min-h-[44px] bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-bakery-chocolate text-stone-800"
                >
                  <option value="SUCCESS">
                    🟢 [SUCCESS] Khách chuyển đúng số tiền -&gt; Tự động kích hoạt ĐÃ THANH TOÁN &amp; Gửi Email
                  </option>
                  <option value="DUPLICATE">
                    🟡 [IDEMPOTENT] Gửi trùng Webhook 2 lần cùng TransactionId -&gt; Bỏ qua không cộng dồn
                  </option>
                  <option value="UNDERPAID">
                    🔴 [UNDERPAID] Khách chuyển thiếu tiền -&gt; Báo lỗi từ chối duyệt đơn
                  </option>
                  <option value="INVALID_SIG">
                    🛡️ [INVALID_HMAC] Giả mạo webhook chữ ký số sai -&gt; Trả mã 401 Unauthorized
                  </option>
                  <option value="FAIL_GATEWAY">
                    ⚠️ [GATEWAY_FAIL] Cổng ngân hàng báo giao dịch thất bại
                  </option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
              <span className="text-xs text-stone-500">
                Endpoint:{" "}
                <code className="bg-stone-100 px-1.5 py-0.5 rounded font-mono">
                  POST /api/webhooks/payment
                </code>
              </span>
              <button
                type="button"
                disabled={isSimulating}
                onClick={handleRunSimulator}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-bold hover:bg-bakery-chocolate-light transition disabled:opacity-50 shadow-warm"
              >
                {isSimulating ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Đang Bắn Webhook...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Bắn Webhook Thử Nghiệm</span>
                  </>
                )}
              </button>
            </div>

            {simResult && (
              <div className="bg-stone-900 rounded-2xl p-4 text-stone-100 font-mono text-xs space-y-2 overflow-x-auto max-h-56">
                <div className="flex items-center justify-between pb-1 border-b border-stone-800 text-stone-400">
                  <span>Phản Hồi Từ API Endpoint:</span>
                  <span
                    className={
                      simResult.statusCode === 200
                        ? "text-emerald-400 font-bold"
                        : "text-amber-400 font-bold"
                    }
                  >
                    HTTP {simResult.statusCode || "ERR"}
                  </span>
                </div>
                <pre className="whitespace-pre-wrap">
                  {JSON.stringify(simResult, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
