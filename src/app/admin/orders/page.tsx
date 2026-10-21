"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
  Search,
  Printer,
  FileText,
  Send,
  Sparkles,
  X,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { StorageService } from "@/lib/storage";
import { Order, OrderStatus, PaymentStatus } from "@/lib/types";
import { formatVND, formatDateTime, getOrderStatusBadge, getOrderStatusLabel, getPaymentStatusLabel } from "@/lib/formatters";
import { canTransitionOrder } from "@/lib/payment/state-machine";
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

  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [simOrderId, setSimOrderId] = useState<string>("");
  const [simGateway, setSimGateway] = useState<string>("VIETQR");
  const [simScenario, setSimScenario] = useState<string>("SUCCESS");
  const [simResult, setSimResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const loadOrders = async () => {
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        const mapped = data.data.map(mapDbOrderToClient);
        setOrders(mapped);
        if (mapped.length > 0 && !simOrderId) {
          setSimOrderId(mapped[0].id);
        }
        return;
      }
    } catch {}
    const local = StorageService.getOrders();
    setOrders(local);
    if (local.length > 0 && !simOrderId) {
      setSimOrderId(local[0].id);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    loadOrders();
  }, []);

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
        StorageService.updateOrderStatus(orderId, newStatus);
        return;
      } else if (!res.ok) {
        toast.error("Không thể cập nhật", data.message || "Lỗi nghiệp vụ.");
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

      let txId = `SIM_${simGateway}_${Date.now()}`;
      let amount = order.totalAmount;
      const headers: Record<string, string> = { "Content-Type": "application/json" };

      if (simScenario === "DUPLICATE") {
        txId = `DUP_TXN_${order.id}`;
      } else if (simScenario === "UNDERPAID") {
        amount = Math.max(10000, order.totalAmount - 50000);
      } else if (simScenario === "INVALID_SIG") {
        headers["x-signature"] = "deadbeef1234567890invalid_signature";
      } else {
        headers["x-bypass-signature"] = "true";
      }

      const payload = {
        gateway: simGateway,
        transactionId: txId,
        orderId: order.id,
        amount,
        currency: "VND",
        status: simScenario === "FAIL_GATEWAY" ? "FAILED" : "SUCCESS",
      };

      const res = await fetch("/api/webhooks/payment", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      setSimResult({
        statusCode: res.status,
        payload,
        response: data,
      });

      if (res.ok && data.success) {
        toast.success("Webhook đã xử lý thành công!", data.message);
        loadOrders();
      } else {
        toast.info("Kết quả phản hồi Webhook", data.message || "Đã nhận kết quả.");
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

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => {
              if (orders.length > 0 && !simOrderId) {
                setSimOrderId(orders[0].id);
              }
              setIsSimulatorOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/10 text-amber-900 border border-amber-300 text-xs font-bold hover:bg-amber-500/20 transition shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Giả Lập Webhook Ngân Hàng</span>
          </button>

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

                      <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                        <Link
                          href={`/orders/${order.id}/invoice`}
                          target="_blank"
                          title="In phiếu giao hàng & hóa đơn bánh"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 hover:text-bakery-chocolate bg-stone-100 hover:bg-stone-200/80 px-2.5 py-1.5 rounded-xl transition"
                        >
                          <Printer className="w-3 h-3 text-stone-500" />
                          <span>Phiếu Giao</span>
                        </Link>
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

      {/* Webhook Simulator Modal */}
      {isSimulatorOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-stone-900">
                    Giả Lập Webhook Thanh Toán (NAPAS / MoMo / ZaloPay)
                  </h3>
                  <p className="text-xs text-stone-500">
                    Kiểm thử luồng thanh toán thời gian thực, chữ ký số HMAC và tính Idempotent chống trừ tiền kép.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsSimulatorOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-400 hover:text-stone-700 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Chọn Đơn Hàng Thử Nghiệm
                </label>
                <select
                  value={simOrderId}
                  onChange={(e) => setSimOrderId(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-mono font-medium outline-none focus:border-bakery-chocolate"
                >
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.id} - {o.customer.fullName} ({formatVND(o.totalAmount)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Cổng Thanh Toán Giả Lập
                </label>
                <select
                  value={simGateway}
                  onChange={(e) => setSimGateway(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-bakery-chocolate"
                >
                  <option value="VIETQR">VietQR (NAPAS 247 - MBBank)</option>
                  <option value="MOMO">Ví Điện Tử MoMo</option>
                  <option value="ZALOPAY">ZaloPay Gateway</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">
                  Kịch Bản Kiểm Thử (Test Scenario)
                </label>
                <select
                  value={simScenario}
                  onChange={(e) => setSimScenario(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-semibold outline-none focus:border-bakery-chocolate"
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

            <div className="flex items-center justify-between pt-2 border-t border-stone-100">
              <span className="text-[11px] text-stone-400">
                Endpoint: <code className="bg-stone-100 px-1 py-0.5 rounded font-mono">POST /api/webhooks/payment</code>
              </span>
              <button
                disabled={isSimulating}
                onClick={handleRunSimulator}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-bold hover:bg-bakery-dark transition disabled:opacity-50 shadow-md shadow-bakery-chocolate/10"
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
              <div className="bg-stone-900 rounded-2xl p-4 text-stone-100 font-mono text-[11px] space-y-2 overflow-x-auto max-h-56">
                <div className="flex items-center justify-between pb-1 border-b border-stone-800 text-stone-400">
                  <span>Phản Hồi Từ API Endpoint:</span>
                  <span className={simResult.statusCode === 200 ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>
                    HTTP {simResult.statusCode || "ERR"}
                  </span>
                </div>
                <pre className="whitespace-pre-wrap">{JSON.stringify(simResult, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
