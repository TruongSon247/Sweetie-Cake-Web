"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  Clock,
  Truck,
  Package,
  Calendar,
  MapPin,
  Phone,
  QrCode,
  Printer,
  XCircle,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Lock,
  Copy,
  FileText,
  Check,
} from "lucide-react";
import { getVietQrImageUrl, BAKERY_BANK_CONFIG } from "@/lib/payment/vietqr";
import { StorageService } from "@/lib/storage";
import {
  formatVND,
  formatDateTime,
  getOrderStatusBadge,
  getOrderStatusLabel,
  getPaymentStatusLabel,
} from "@/lib/formatters";
import { Order, OrderStatus } from "@/lib/types";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

const ORDER_STEPS: { status: OrderStatus; label: string; desc: string }[] = [
  { status: "pending", label: "Chờ xác nhận", desc: "Đơn hàng đang chờ tiệm tiếp nhận" },
  { status: "confirmed", label: "Đã xác nhận", desc: "Tiệm đã xác nhận lịch làm bánh" },
  { status: "preparing", label: "Đang làm bánh", desc: "Nghệ nhân đang nướng & trang trí bánh" },
  { status: "ready", label: "Bánh hoàn thành", desc: "Bánh đã đóng hộp kính thắt ruy băng" },
  { status: "delivering", label: "Đang giao hàng", desc: "Tài xế xe lạnh đang giao đến bạn" },
  { status: "delivered", label: "Đã giao hàng", desc: "Giao thành công, chúc bạn ngon miệng!" },
];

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

export default function OrderTrackingPage() {
  const params = useParams();
  const orderId = (params?.id as string)?.toUpperCase();
  const router = useRouter();
  const toast = useToast();
  const { role } = useAuth();
  const isAdmin = role === "admin";

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [requiresPhoneVerification, setRequiresPhoneVerification] =
    useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15 * 60);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.info("Đã sao chép vào bộ nhớ tạm", `${fieldName}: ${text}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  useEffect(() => {
    if (order?.paymentStatus === "paid" || order?.status === "cancelled") return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [order?.paymentStatus, order?.status]);

  // Real-time polling: Auto-detect payment update from bank webhook
  useEffect(() => {
    if (!order?.id || order.paymentStatus === "paid" || order.status === "cancelled") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${order.id}`);
        const data = await res.json();
        if (res.ok && data.success && data.data) {
          const dbOrder = data.data;
          if (dbOrder.paymentStatus?.toLowerCase() === "paid" && order.paymentStatus !== "paid") {
            setOrder(mapDbOrderToClient(dbOrder));
            StorageService.updatePaymentStatus(order.id, "paid");
            confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
            toast.success("Thanh toán thành công!", "Hệ thống đã nhận được tiền từ tài khoản của bạn.");
          }
        }
      } catch {}
    }, 4000);

    return () => clearInterval(interval);
  }, [order?.id, order?.paymentStatus, order?.status, toast]);

  const fetchOrder = React.useCallback(
    async (phoneVerify?: string) => {
      if (!orderId) return false;
      try {
        const url = phoneVerify
          ? `/api/orders/${orderId}?phone=${encodeURIComponent(phoneVerify)}`
          : `/api/orders/${orderId}`;
        const res = await fetch(url);
        const data = await res.json();

        if (res.ok && data.success && data.data) {
          const parsed = mapDbOrderToClient(data.data);
          setOrder(parsed);
          setRequiresPhoneVerification(!!data.requiresPhoneVerification);

          if (data.isVerified) {
            try {
              confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 },
                colors: ["#D9777F", "#C99A45", "#3D2314", "#FAF6F0"],
              });
            } catch {}
          }
          return true;
        }

        // If server returns error or not found, clear order to show 404
        setOrder(null);
        return false;
      } catch (err) {
        console.error("fetchOrder error:", err);
        setOrder(null);
        return false;
      }
    },
    [orderId]
  );

  useEffect(() => {
    fetchOrder().finally(() => setLoading(false));
  }, [fetchOrder]);

  const handleVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim()) {
      toast.error("Vui lòng nhập số điện thoại để xác thực.");
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch(
        `/api/orders/${orderId}?phone=${encodeURIComponent(phoneInput.trim())}`
      );
      const data = await res.json();

      if (res.ok && data.success && data.isVerified) {
        setOrder(mapDbOrderToClient(data.data));
        setRequiresPhoneVerification(false);
        toast.success(
          "Xác thực số điện thoại thành công!",
          "Toàn bộ thông tin đơn hàng đã được mở khoá."
        );
        try {
          confetti({
            particleCount: 100,
            spread: 80,
            origin: { y: 0.5 },
          });
        } catch {}
      } else {
        toast.error(
          data.isLocked ? "Tạm khóa bảo mật" : "Xác thực thất bại",
          data.message ||
            "Số điện thoại không trùng khớp với số điện thoại nhận hàng của đơn này."
        );
      }
    } catch {
      toast.error("Không thể kết nối máy chủ để xác thực.");
    } finally {
      setIsVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bakery-paper py-20 text-center">
        <p className="text-sm text-stone-500">Đang tải thông tin đơn hàng...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-bakery-paper py-16 text-center">
        <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="font-serif text-xl font-bold text-stone-900">
            Không tìm thấy đơn hàng
          </h2>
          <p className="text-xs text-stone-500">
            Mã đơn hàng &ldquo;{orderId}&rdquo; không tồn tại hoặc đã bị huỷ bỏ.
          </p>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const currentStepIndex = ORDER_STEPS.findIndex((s) => s.status === order.status);
  const isCancelled = order.status === "cancelled";
  const badgeStyle = getOrderStatusBadge(order.status);
  const vietQrUrl = getVietQrImageUrl(order.id, order.totalAmount);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSimulatePayment = async () => {
    if (!isAdmin) {
      toast.error("Chức năng mô phỏng thanh toán chỉ khả dụng cho Quản trị viên (ADMIN).");
      return;
    }

    if (!order) return;

    try {
      setIsSimulating(true);
      const res = await fetch("/api/admin/simulate-webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId: order.id,
          gateway: "VIETQR",
          scenario: "SUCCESS",
        }),
      });

      const resData = await res.json();
      if (res.ok && resData.success) {
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        toast.success(
          "Khớp lệnh Webhook thành công!",
          `Đã xác nhận thanh toán thật trong CSDL cho đơn #${order.id}`
        );
        await fetchOrder();
        return;
      } else {
        toast.error(resData.message || resData.response?.message || "Không thể giả lập thanh toán lúc này.");
      }
    } catch {
      toast.error("Lỗi kết nối khi gửi yêu cầu giả lập webhook.");
    } finally {
      setIsSimulating(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order || isCancelling) return;
    setIsCancelling(true);
    try {
      const verifyPhone = phoneInput.trim() || order.delivery.phone || "";
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "CANCELLED",
          phone: verifyPhone,
          note: "Khách hàng chủ động hủy đơn qua website.",
        }),
      });

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        toast.error(
          resData.isLocked ? "Tạm khóa thao tác" : "Không thể hủy đơn hàng",
          resData.message || "Vui lòng kiểm tra lại thông tin."
        );
        return;
      }

      toast.info("Đã hủy đơn hàng thành công.");
      setIsCancelModalOpen(false);
      await fetchOrder();
      return;
    } catch {
      toast.error("Lỗi kết nối", "Không thể liên hệ máy chủ để hủy đơn.");
    } finally {
      setIsCancelling(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-bakery-paper py-8 sm:py-12 print:bg-white print:p-0">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-bakery-pink uppercase tracking-widest">
                Đơn Hàng Trực Tuyến
              </span>
              <span className="text-stone-300">&bull;</span>
              <span className="text-xs text-stone-400">
                {formatDateTime(order.createdAt)}
              </span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 flex items-center gap-3">
              <span>Đơn Hàng #{order.id}</span>
              <span
                className={`text-xs px-3 py-1 rounded-full font-bold border ${badgeStyle.bg} ${badgeStyle.text} ${badgeStyle.border}`}
              >
                {getOrderStatusLabel(order.status)}
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto print:hidden">
            <Link
              href={`/orders/${order.id}/invoice`}
              target="_blank"
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-bakery-chocolate text-white hover:bg-bakery-chocolate-light text-xs font-semibold inline-flex items-center gap-1.5 transition shadow-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              Phiếu Giao Xe Lạnh
            </Link>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              In Hoá Đơn
            </button>
            {order.status === "pending" && (
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
              >
                Huỷ đơn
              </button>
            )}
          </div>
        </div>

        {/* Privacy PII Verification Banner */}
        {requiresPhoneVerification && (
          <div className="bg-amber-50/90 border border-amber-200 rounded-3xl p-6 text-stone-800 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              <span>Bảo Vệ Quyền Riêng Tư (PII Protection)</span>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Để bảo vệ thông tin cá nhân và tránh người lạ tra cứu mã đơn đoán thông tin, một số trường như họ tên và địa chỉ đã được che mờ. Vui lòng nhập chính xác số điện thoại nhận hàng (10 chữ số) để mở khoá toàn bộ đơn hàng.
            </p>
            <form onSubmit={handleVerifyPhone} className="flex flex-wrap items-center gap-2 pt-1">
              <label htmlFor="order-verify-phone" className="sr-only">
                Số điện thoại nhận hàng để xác thực
              </label>
              <input
                id="order-verify-phone"
                type="tel"
                placeholder="Nhập số điện thoại (vd: 0912345678)"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="min-h-[44px] bg-white border border-stone-300 rounded-xl px-4 py-2 text-xs outline-none focus:border-bakery-chocolate w-full sm:w-64 transition"
              />
              <button
                type="submit"
                disabled={isVerifying}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light active:scale-[0.98] transition disabled:opacity-50"
              >
                {isVerifying ? "Đang xác thực..." : "Xác Thực & Mở Khoá"}
              </button>
            </form>
          </div>
        )}

        {/* Real-time Order Progression Stepper */}
        {!isCancelled && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-base text-stone-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-bakery-chocolate" />
                Tiến Trình Làm & Giao Bánh
              </h3>
              <span className="text-xs text-stone-500">
                Giao dự kiến: <strong>{order.delivery.deliveryDate}</strong> ({order.delivery.deliveryTimeSlot})
              </span>
            </div>

            {/* Stepper desktop & mobile */}
            <div className="relative pt-2">
              <div className="hidden sm:block absolute top-5 left-8 right-8 h-1 bg-stone-100 -z-0">
                <div
                  className="bg-bakery-chocolate h-full transition-all duration-700"
                  style={{
                    width: `${Math.max(
                      0,
                      (currentStepIndex / (ORDER_STEPS.length - 1)) * 100
                    )}%`,
                  }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-4 relative z-10">
                {ORDER_STEPS.map((step, idx) => {
                  const isCompleted = idx <= currentStepIndex;
                  const isCurrent = idx === currentStepIndex;

                  return (
                    <div
                      key={step.status}
                      className="flex flex-col sm:items-center text-left sm:text-center"
                    >
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs mb-2 transition-all ${
                          isCompleted
                            ? "bg-bakery-chocolate text-white shadow-sm ring-4 ring-bakery-cream"
                            : "bg-stone-100 text-stone-400"
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <span
                        className={`text-xs font-bold leading-tight ${
                          isCurrent
                            ? "text-bakery-pink"
                            : isCompleted
                            ? "text-stone-900"
                            : "text-stone-400"
                        }`}
                      >
                        {step.label}
                      </span>
                      <span className="text-xs text-stone-500 mt-0.5 leading-snug hidden sm:block">
                        {step.desc}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* VietQR Payment Banner if Unpaid */}
        {order.paymentMethod === "vietqr" &&
          order.paymentStatus === "unpaid" &&
          !isCancelled && (
            <div className="bg-gradient-to-br from-amber-50/90 via-orange-50/60 to-white rounded-3xl p-6 sm:p-8 border border-amber-200/90 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-200/60">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-stone-900">
                      Cổng Thanh Toán VietQR Chuẩn NAPAS 24/7
                    </h3>
                    <p className="text-xs text-stone-500">
                      Quét mã bằng app ngân hàng bất kỳ để xác nhận đơn tự động
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100/80 text-amber-900 border border-amber-200 text-xs font-bold self-start sm:self-auto">
                  <Clock className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
                  <span>Hết hạn sau: {formatCountdown(timeLeft)}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                {/* Left: Transfer details */}
                <div className="md:col-span-7 space-y-3.5 text-xs">
                  <div className="space-y-2.5 bg-white/80 backdrop-blur-xs p-4 rounded-2xl border border-amber-100">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">Ngân hàng thụ hưởng:</span>
                      <strong className="text-stone-900 font-bold">{BAKERY_BANK_CONFIG.bankName}</strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">Chủ tài khoản:</span>
                      <strong className="text-stone-900 font-bold">{BAKERY_BANK_CONFIG.accountName}</strong>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-stone-100">
                      <span className="text-stone-500">Số tài khoản:</span>
                      <div className="flex items-center gap-2">
                        <strong className="font-mono text-sm font-bold text-bakery-chocolate">
                          {BAKERY_BANK_CONFIG.accountNumber}
                        </strong>
                        <button
                          onClick={() => copyToClipboard(BAKERY_BANK_CONFIG.accountNumber, "Số tài khoản")}
                          className="min-w-[44px] min-h-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
                          title="Sao chép STK"
                        >
                          {copiedField === "Số tài khoản" ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-stone-100">
                      <span className="text-stone-500">Số tiền chính xác:</span>
                      <div className="flex items-center gap-2">
                        <strong className="font-serif text-sm font-bold text-rose-600">
                          {formatVND(order.totalAmount)}
                        </strong>
                        <button
                          onClick={() => copyToClipboard(order.totalAmount.toString(), "Số tiền")}
                          className="min-w-[44px] min-h-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
                          title="Sao chép số tiền"
                        >
                          {copiedField === "Số tiền" ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-stone-100">
                      <span className="text-stone-500">Nội dung chuyển khoản:</span>
                      <div className="flex items-center gap-2">
                        <strong className="font-mono text-sm font-bold text-bakery-chocolate bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                          {order.id}
                        </strong>
                        <button
                          onClick={() => copyToClipboard(order.id, "Nội dung chuyển khoản")}
                          className="min-w-[44px] min-h-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
                          title="Sao chép mã đơn"
                        >
                          {copiedField === "Nội dung chuyển khoản" ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-[11px] text-stone-500 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                      Đang lắng nghe biến động số dư tự động...
                    </span>

                    {isAdmin && (
                      <div className="flex flex-col items-end gap-1">
                        <button
                          type="button"
                          onClick={handleSimulatePayment}
                          disabled={isSimulating}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-bakery-chocolate text-white text-xs font-bold hover:bg-bakery-chocolate-light transition shadow-warm flex items-center gap-1.5 disabled:opacity-50"
                          title="Chức năng giả lập dành riêng cho Quản trị viên kiểm tra hệ thống thanh toán tự động"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                          <span>{isSimulating ? "Đang khớp lệnh..." : "[Mô Phỏng Admin] Bắn Webhook Khớp Lệnh"}</span>
                        </button>
                        <span className="text-xs text-stone-400 italic">
                          * Môi trường thử nghiệm an toàn (Sandbox simulation)
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: VietQR Code display */}
                <div className="md:col-span-5 flex flex-col items-center justify-center p-5 bg-white rounded-2xl border border-amber-200 shadow-sm text-center space-y-2">
                  <div className="w-48 h-48 relative overflow-hidden rounded-xl border border-stone-100 bg-white">
                    <Image
                      src={vietQrUrl}
                      alt="VietQR NAPAS 24/7"
                      fill
                      sizes="192px"
                      className="object-contain p-1"
                      unoptimized
                    />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-stone-800">
                      NAPAS 24/7 &bull; VietQR Tự Động
                    </p>
                    <p className="text-xs text-stone-500">
                      Quét mã để điền tự động STK & Nội dung
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        {/* Order Details & Summary Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Items list */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
            <h3 className="font-serif font-bold text-lg text-stone-900 border-b border-stone-100 pb-4">
              Danh Sách Bánh Trong Đơn ({order.items.length})
            </h3>

            <div className="divide-y divide-stone-100">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-4 flex gap-4 items-center">
                  <div className="w-16 h-16 rounded-2xl relative overflow-hidden shrink-0 bg-stone-100">
                    <Image
                      src={item.productImage}
                      alt={item.productName}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>

                  <div className="flex-1 space-y-1">
                    <h4 className="font-serif font-bold text-sm text-stone-900">
                      {item.productName}
                    </h4>
                    <p className="text-xs text-stone-500">
                      {item.variantName} &bull; Độ ngọt: {item.customization.sweetnessLevel}
                    </p>
                    {item.customization.cakeMessage && (
                      <p className="text-xs text-bakery-chocolate font-medium italic">
                        Chữ viết: &ldquo;{item.customization.cakeMessage}&rdquo;
                      </p>
                    )}
                    {item.customization.candleOption && (
                      <p className="text-[11px] text-stone-400">
                        {item.customization.candleOption}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-serif font-bold text-sm text-stone-900 block">
                      {formatVND(item.totalPrice)}
                    </span>
                    <span className="text-[11px] text-stone-400">
                      SL: {item.quantity}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Price Calculations */}
            <div className="pt-4 border-t border-stone-100 space-y-2 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Tạm tính tiền bánh</span>
                <span className="font-semibold text-stone-900">
                  {formatVND(order.subtotal)}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Giảm giá khuyến mãi ({order.couponCode})</span>
                  <span>-{formatVND(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Phí giao xe lạnh</span>
                <span>
                  {order.deliveryFee === 0 ? "Miễn phí" : formatVND(order.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-stone-200 text-stone-900 font-bold">
                <span className="text-sm">Tổng thanh toán</span>
                <span className="font-serif text-xl text-bakery-chocolate">
                  {formatVND(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Shipping & Payment Summary */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-4">
              <h3 className="font-serif font-bold text-base text-stone-900 border-b border-stone-100 pb-3 flex items-center justify-between">
                <span>Địa Chỉ & Thời Gian Nhận Bánh</span>
                {requiresPhoneVerification && (
                  <span className="text-xs text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-lg font-semibold flex items-center gap-1 border border-amber-200/70">
                    <Lock className="w-3 h-3" /> Đã bảo vệ PII
                  </span>
                )}
              </h3>

              <div className="space-y-3 text-xs text-stone-600">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-bakery-chocolate shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-stone-900">{order.delivery.fullName}</p>
                    <p className="mt-0.5">{order.delivery.address}</p>
                    {order.delivery.city && (
                      <p className="text-stone-500">
                        {[order.delivery.ward, order.delivery.district, order.delivery.city].filter(Boolean).join(", ")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-bakery-chocolate shrink-0" />
                  <span>{order.delivery.phone}</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-bakery-chocolate shrink-0" />
                  <span>
                    Ngày giao: <strong>{order.delivery.deliveryDate}</strong> ({order.delivery.deliveryTimeSlot})
                  </span>
                </div>

                {order.delivery.notes && (
                  <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500 italic">
                    Ghi chú: &ldquo;{order.delivery.notes}&rdquo;
                  </div>
                )}
              </div>
            </div>

            {/* Payment & Support Info */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-4">
              <h3 className="font-serif font-bold text-base text-stone-900 border-b border-stone-100 pb-3">
                Thông Tin Thanh Toán
              </h3>

              <div className="space-y-2.5 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Phương thức</span>
                  <span className="font-semibold text-stone-900 uppercase">
                    {order.paymentMethod}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tình trạng</span>
                  <span
                    className={`font-bold ${
                      order.paymentStatus === "paid"
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }`}
                  >
                    {getPaymentStatusLabel(order.paymentStatus)}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100 text-xs text-stone-500 space-y-2">
                <p>Cần hỗ trợ thay đổi khung giờ hoặc ghi chú?</p>
                <div className="flex items-center gap-2 font-bold text-bakery-chocolate">
                  <Phone className="w-4 h-4" />
                  <span>Hotline bếp trưởng: 1900 8888</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isCancelModalOpen}
        title={`Huỷ đơn hàng #${order.id}?`}
        description="Bạn có chắc chắn muốn huỷ đơn hàng này không? Thao tác này không thể hoàn tác sau khi xác nhận."
        confirmLabel="Xác nhận huỷ đơn"
        cancelLabel="Giữ lại đơn hàng"
        variant="danger"
        isLoading={isCancelling}
        onConfirm={handleCancelOrder}
        onCancel={() => setIsCancelModalOpen(false)}
      />
    </div>
  );
}
