"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingBag,
  Truck,
  CreditCard,
  QrCode,
  Banknote,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { formatVND } from "@/lib/formatters";
import { StorageService } from "@/lib/storage";
import { PaymentMethod, Order } from "@/lib/types";
import { EmptyState } from "@/components/ui/EmptyState";
import confetti from "canvas-confetti";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, deliveryFee, discountAmount, appliedCoupon, totalAmount, clearCart } =
    useCart();
  const { user } = useAuth();
  const toast = useToast();

  // Form states
  const [fullName, setFullName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [email, setEmail] = useState(user?.email || "");
  const [city, setCity] = useState("TP. Hồ Chí Minh");
  const [district, setDistrict] = useState("Quận 1");
  const [ward, setWard] = useState("Phường Bến Nghé");
  const [address, setAddress] = useState("128 Đường Lê Lợi");
  const [deliveryDate, setDeliveryDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState("14:00 - 17:00");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("vietqr");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If cart is empty (and not currently redirecting after a placed order), redirect or prompt
  if (items.length === 0 && !isSubmitting) {
    return (
      <div className="min-h-screen bg-bakery-paper py-16 px-4">
        <EmptyState
          icon={<ShoppingBag className="w-8 h-8 text-bakery-chocolate/60" />}
          title="Giỏ hàng của bạn đang trống"
          description="Vui lòng chọn ít nhất một chiếc bánh thơm ngon trước khi thanh toán."
          action={
            <Link
              href="/products"
              className="min-h-[44px] inline-flex items-center justify-center px-6 py-3 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light active:scale-[0.98] transition shadow-warm"
            >
              Quay lại thực đơn bánh
            </Link>
          }
        />
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!fullName || !phone || !address || !deliveryDate) {
      toast.error("Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ nhận hàng!");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.customization.selectedVariantId,
          quantity: i.quantity,
          customization: {
            sweetnessLevel: i.customization.sweetnessLevel,
            cakeMessage: i.customization.cakeMessage,
            candleOption: i.customization.candleOption,
            includeGiftCard: i.customization.includeGiftCard,
            giftCardMessage: i.customization.giftCardMessage,
          },
        })),
        delivery: {
          fullName,
          phone,
          email: email || undefined,
          city,
          district,
          ward,
          address,
          deliveryDate,
          deliveryTimeSlot,
          notes: notes.trim() || undefined,
        },
        couponCode: appliedCoupon || undefined,
        paymentMethod:
          paymentMethod === "vietqr"
            ? "VIETQR"
            : paymentMethod === "cod"
            ? "COD"
            : "CARD",
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();

      if (!res.ok || !resData.success) {
        toast.error(
          "Không thể hoàn tất đơn hàng",
          resData.message || "Vui lòng kiểm tra lại thông tin giỏ hàng."
        );
        setIsSubmitting(false);
        return;
      }

      const orderId = resData.data.orderId;

      // Sync to StorageService for smooth local caching
      const newOrder: Order = {
        id: orderId,
        createdAt: new Date().toISOString(),
        customer: {
          fullName,
          phone,
          email: email || "khachhang@example.com",
        },
        delivery: {
          fullName,
          phone,
          email: email || "khachhang@example.com",
          city,
          district,
          ward,
          address,
          deliveryDate,
          deliveryTimeSlot,
          notes: notes.trim() || undefined,
        },
        items: items.map((i) => ({
          productId: i.productId,
          productName: i.product.name,
          productImage: i.product.images[0] || "/images/cakes/hero-cake.jpg",
          variantName: i.customization.variantName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          totalPrice: i.unitPrice * i.quantity,
          customization: i.customization,
        })),
        subtotal: resData.data.subtotal,
        discountAmount: resData.data.discountAmount,
        couponCode: appliedCoupon || undefined,
        deliveryFee: resData.data.deliveryFee,
        totalAmount: resData.data.totalAmount,
        paymentMethod,
        paymentStatus: "unpaid",
        status: "pending",
        statusHistory: [
          {
            status: "pending",
            timestamp: new Date().toISOString(),
            note: "Đơn hàng khởi tạo thành công qua hệ thống trực tuyến.",
          },
        ],
      };

      StorageService.saveOrder(newOrder);
      clearCart();

      toast.success("Đặt hàng thành công!", `Mã đơn hàng của bạn là ${orderId}`);

      if (
        typeof window !== "undefined" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        try {
          confetti({
            particleCount: 45,
            spread: 60,
            origin: { y: 0.7 },
            ticks: 90,
            disableForReducedMotion: true,
          });
          setTimeout(() => {
            try {
              confetti.reset();
            } catch {}
          }, 450);
        } catch {}
      }

      setTimeout(() => {
        router.push(`/orders/${orderId}`);
      }, 600);
    } catch (err) {
      toast.error(
        "Lỗi kết nối",
        "Không thể gửi đơn hàng đến máy chủ. Vui lòng thử lại!"
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bakery-paper py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-stone-500 mb-6">
          <Link href="/" className="hover:text-bakery-chocolate transition">
            Trang Chủ
          </Link>
          <span>/</span>
          <Link href="/cart" className="hover:text-bakery-chocolate transition">
            Giỏ Hàng
          </Link>
          <span>/</span>
          <span className="text-bakery-chocolate font-semibold">
            Thanh Toán & Đặt Bánh
          </span>
        </nav>

        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-bakery-chocolate mb-6 sm:mb-8">
          Thông Tin Giao Hàng & Thanh Toán
        </h1>

        {/* Compact Mobile Order Summary Bar */}
        <div className="lg:hidden mb-6 p-4 rounded-2xl bg-white border border-stone-200/80 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-bakery-cream text-bakery-chocolate flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-stone-900 truncate">
                Đơn hàng ({items.length} món)
              </p>
              <p className="text-[11px] text-stone-500 truncate">
                {deliveryFee === 0 ? "Miễn phí vận chuyển" : `Phí giao: ${formatVND(deliveryFee)}`}
                {appliedCoupon ? ` • Đã áp mã ${appliedCoupon}` : ""}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[11px] text-stone-500 block">Tổng cộng</span>
            <span className="font-serif text-lg font-bold text-bakery-chocolate">
              {formatVND(totalAmount)}
            </span>
          </div>
        </div>

        <form onSubmit={handlePlaceOrder}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Shipping & Payment details */}
            <div className="lg:col-span-7 space-y-6">
              {/* Step 1: Customer details */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
                <h3 className="font-serif text-base font-bold text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-3">
                  <span className="w-6 h-6 rounded-full bg-bakery-chocolate text-white text-xs flex items-center justify-center font-sans font-bold">
                    1
                  </span>
                  Thông tin người nhận bánh
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-fullname"
                      className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                    >
                      Họ và tên người nhận *
                    </label>
                    <input
                      id="checkout-fullname"
                      type="text"
                      required
                      placeholder="Nguyễn Văn A"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                    >
                      Số điện thoại nhận bánh *
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      required
                      placeholder="0912 345 678"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate transition"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-email"
                    className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                  >
                    Email nhận xác nhận đơn hàng
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate transition"
                  />
                </div>
              </div>

              {/* Step 2: Delivery address */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
                <h3 className="font-serif text-base font-bold text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-3">
                  <span className="w-6 h-6 rounded-full bg-bakery-chocolate text-white text-xs flex items-center justify-center font-sans font-bold">
                    2
                  </span>
                  Địa chỉ giao bánh (Xe lạnh điều hòa)
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-city"
                      className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                    >
                      Tỉnh / Thành phố
                    </label>
                    <select
                      id="checkout-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate bg-white transition"
                    >
                      <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                      <option value="Hà Nội">Hà Nội</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-district"
                      className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                    >
                      Quận / Huyện
                    </label>
                    <input
                      id="checkout-district"
                      type="text"
                      required
                      placeholder="Quận 1, Hoàn Kiếm..."
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-ward"
                      className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                    >
                      Phường / Xã
                    </label>
                    <input
                      id="checkout-ward"
                      type="text"
                      required
                      placeholder="Bến Nghé, Hàng Bài..."
                      value={ward}
                      onChange={(e) => setWard(e.target.value)}
                      className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate transition"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                  >
                    Số nhà, tên đường, tên toà nhà *
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    placeholder="Ví dụ: 128 Lê Lợi, Căn hộ 12B Tòa nhà Bitexco..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate transition"
                  />
                </div>
              </div>

              {/* Step 3: Delivery schedule */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
                <h3 className="font-serif text-base font-bold text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-3">
                  <span className="w-6 h-6 rounded-full bg-bakery-chocolate text-white text-xs flex items-center justify-center font-sans font-bold">
                    3
                  </span>
                  Thời gian nhận bánh
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-delivery-date"
                      className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                    >
                      Ngày nhận bánh *
                    </label>
                    <input
                      id="checkout-delivery-date"
                      type="date"
                      required
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate bg-white transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-time-slot"
                      className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                    >
                      Khung giờ giao hàng
                    </label>
                    <select
                      id="checkout-time-slot"
                      value={deliveryTimeSlot}
                      onChange={(e) => setDeliveryTimeSlot(e.target.value)}
                      className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate bg-white transition"
                    >
                      <option value="Hỏa tốc 2 giờ">Giao hỏa tốc 2 giờ (Nội thành)</option>
                      <option value="09:00 - 11:00">09:00 - 11:00 (Sáng)</option>
                      <option value="11:00 - 14:00">11:00 - 14:00 (Trưa tiệc)</option>
                      <option value="14:00 - 17:00">14:00 - 17:00 (Chiều)</option>
                      <option value="17:00 - 20:00">17:00 - 20:00 (Tối sinh nhật)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-notes"
                    className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                  >
                    Ghi chú thêm cho tài xế giao bánh
                  </label>
                  <input
                    id="checkout-notes"
                    type="text"
                    placeholder="Ví dụ: Gọi trước khi giao 10 phút, gửi lễ tân toà nhà..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate transition"
                  />
                </div>
              </div>

              {/* Step 4: Payment method */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
                <h3 className="font-serif text-base font-bold text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-3">
                  <span className="w-6 h-6 rounded-full bg-bakery-chocolate text-white text-xs flex items-center justify-center font-sans font-bold">
                    4
                  </span>
                  Phương thức thanh toán
                </h3>

                <div className="space-y-3">
                  {/* VietQR */}
                  <label
                    htmlFor="payment-vietqr"
                    className={`flex items-start gap-3.5 p-4 rounded-2xl border cursor-pointer transition ${
                      paymentMethod === "vietqr"
                        ? "border-bakery-chocolate bg-bakery-cream/70 ring-1 ring-bakery-chocolate"
                        : "border-stone-200 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      id="payment-vietqr"
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "vietqr"}
                      onChange={() => setPaymentMethod("vietqr")}
                      className="mt-1 text-bakery-chocolate focus:ring-bakery-chocolate"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <QrCode className="w-4 h-4 text-bakery-chocolate shrink-0" />
                        <span className="font-bold text-xs sm:text-sm text-stone-900">
                          Chuyển khoản VietQR tức thì (Khuyên dùng)
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                          Tiện lợi
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                        Quét mã VietQR trên ứng dụng ngân hàng bất kỳ (Vietcombank, MBBank, Techcombank...). Hệ thống tự động ghi nhận thanh toán sau 3 giây.
                      </p>
                    </div>
                  </label>

                  {/* COD */}
                  <label
                    htmlFor="payment-cod"
                    className={`flex items-start gap-3.5 p-4 rounded-2xl border cursor-pointer transition ${
                      paymentMethod === "cod"
                        ? "border-bakery-chocolate bg-bakery-cream/70 ring-1 ring-bakery-chocolate"
                        : "border-stone-200 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      id="payment-cod"
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                      className="mt-1 text-bakery-chocolate focus:ring-bakery-chocolate"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-stone-700 shrink-0" />
                        <span className="font-bold text-xs sm:text-sm text-stone-900">
                          Thanh toán tiền mặt khi nhận bánh (COD)
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                        Bạn có thể kiểm tra hình thức bánh nguyên vẹn rồi thanh toán trực tiếp cho nhân viên giao hàng.
                      </p>
                    </div>
                  </label>

                  {/* Card / E-Wallet */}
                  <label
                    htmlFor="payment-card-ewallet"
                    className={`flex items-start gap-3.5 p-4 rounded-2xl border cursor-pointer transition ${
                      paymentMethod === "card_e_wallet"
                        ? "border-bakery-chocolate bg-bakery-cream/70 ring-1 ring-bakery-chocolate"
                        : "border-stone-200 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      id="payment-card-ewallet"
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "card_e_wallet"}
                      onChange={() => setPaymentMethod("card_e_wallet")}
                      className="mt-1 text-bakery-chocolate focus:ring-bakery-chocolate"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-stone-700 shrink-0" />
                        <span className="font-bold text-xs sm:text-sm text-stone-900">
                          Ví điện tử MoMo / ZaloPay / Thẻ ATM & Quốc tế
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                        Thanh toán bảo mật qua cổng thanh toán liên kết chuẩn PCI-DSS.
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Right: Order Review Sidebar */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs sticky top-28 space-y-5">
                <h3 className="font-serif font-bold text-base text-stone-900 pb-3 border-b border-stone-100 flex items-center justify-between">
                  <span>Kiểm Tra Đơn Hàng</span>
                  <span className="text-xs font-sans font-normal text-stone-500">
                    {items.length} món
                  </span>
                </h3>

                {/* Items snapshot */}
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 text-xs">
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-stone-100 shrink-0 border">
                        <Image
                          src={item.product.images[0] || "/images/cakes/hero-cake.jpg"}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                          sizes="60px"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-stone-900 truncate">
                          {item.product.name}
                        </p>
                        <p className="text-stone-500 text-[11px]">
                          {item.customization.variantName} &times; {item.quantity}
                        </p>
                        {item.customization.cakeMessage && (
                          <p className="text-bakery-chocolate italic text-[11px] truncate">
                            Chữ: &ldquo;{item.customization.cakeMessage}&rdquo;
                          </p>
                        )}
                      </div>
                      <span className="font-bold text-stone-900 shrink-0">
                        {formatVND(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Cost breakdown */}
                <div className="space-y-2 text-xs text-stone-600 pt-3 border-t border-stone-100">
                  <div className="flex justify-between">
                    <span>Tạm tính</span>
                    <span className="font-medium text-stone-900">
                      {formatVND(subtotal)}
                    </span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Voucher ({appliedCoupon})</span>
                      <span>-{formatVND(discountAmount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Phí vận chuyển xe lạnh</span>
                    <span>
                      {deliveryFee === 0 ? (
                        <span className="text-emerald-700 font-semibold">
                          Miễn phí (Free ship)
                        </span>
                      ) : (
                        formatVND(deliveryFee)
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between items-baseline pt-3 border-t border-stone-200 text-stone-900 font-bold">
                    <span className="text-sm">Tổng thanh toán</span>
                    <span className="font-serif text-2xl text-bakery-chocolate">
                      {formatVND(totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] py-4 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light active:scale-[0.99] transition shadow-warm flex items-center justify-center gap-2 group disabled:opacity-70"
                >
                  <Lock className="w-4 h-4 text-bakery-gold" />
                  <span>
                    {isSubmitting ? "Đang xử lý đơn..." : "Xác Nhận & Đặt Hàng"}
                  </span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <div className="text-[11px] text-stone-400 text-center space-y-1">
                  <p>&bull; Thông tin cá nhân được bảo mật tuyệt đối</p>
                  <p>&bull; Hỗ trợ thay đổi địa chỉ trước giờ làm bánh 1 tiếng</p>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
