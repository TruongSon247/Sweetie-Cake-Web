"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Tag,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatVND } from "@/lib/formatters";
import { EmptyState } from "@/components/ui/EmptyState";

export default function CartPage() {
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    appliedCoupon,
    discountAmount,
    totalAmount,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = await applyCoupon(couponInput);
    if (!res.success) {
      setCouponError(res.message);
    } else {
      setCouponError("");
      setCouponInput("");
    }
  };

  const freeShipThreshold = 500000;
  const remainingForFreeShip = Math.max(0, freeShipThreshold - subtotal);
  const freeShipProgress = Math.min(
    100,
    Math.round((subtotal / freeShipThreshold) * 100)
  );

  return (
    <div className="min-h-screen bg-bakery-paper py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-stone-500 mb-6">
          <Link href="/" className="hover:text-bakery-chocolate transition">
            Trang Chủ
          </Link>
          <span>/</span>
          <span className="text-bakery-chocolate font-semibold">
            Giỏ Hàng ({itemCount} món)
          </span>
        </nav>

        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-bakery-chocolate mb-8">
          Giỏ Hàng Của Bạn
        </h1>

        {items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="w-8 h-8 text-bakery-chocolate/60" />}
            title="Giỏ hàng của bạn đang trống"
            description="Bạn chưa chọn món bánh nào. Hãy ghé thăm thực đơn bánh ngọt tuyệt hảo của chúng tôi để chọn lựa nhé!"
            action={
              <Link
                href="/products"
                className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light active:scale-[0.98] transition shadow-warm"
              >
                <span>Khám phá thực đơn bánh</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Cart items list */}
            <div className="lg:col-span-8 space-y-4">
              {/* Free shipping bar */}
              <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-2">
                <div className="flex items-center justify-between text-xs">
                  {remainingForFreeShip > 0 ? (
                    <span className="text-stone-700">
                      Mua thêm{" "}
                      <strong className="text-bakery-pink font-bold">
                        {formatVND(remainingForFreeShip)}
                      </strong>{" "}
                      để được <strong className="text-emerald-700">Miễn Phí Giao Hàng Toàn Thành Phố</strong>
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-bakery-gold" />
                      Chúc mừng! Bạn đã đủ điều kiện nhận Miễn Phí Vận Chuyển!
                    </span>
                  )}
                  <span className="font-bold text-stone-600">
                    {freeShipProgress}%
                  </span>
                </div>
                <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-bakery-pink h-full rounded-full transition-all duration-500"
                    style={{ width: `${freeShipProgress}%` }}
                  />
                </div>
              </div>

              {/* Items Table Card */}
              <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs divide-y divide-stone-100">
                <div className="flex items-center justify-between pb-4">
                  <span className="font-serif font-bold text-base text-stone-900">
                    Danh Sách Món Đã Chọn ({itemCount})
                  </span>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="min-h-[36px] px-2.5 py-1 text-xs text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition rounded-lg focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-none"
                  >
                    Xoá tất cả
                  </button>
                </div>

                {items.map((item) => (
                  <div
                    key={item.id}
                    className="py-5 flex flex-col sm:flex-row gap-4 sm:items-center justify-between"
                  >
                    <div className="flex gap-4 items-center">
                      <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-stone-100 shrink-0 border border-stone-100">
                        <Image
                          src={item.product.images[0] || "/images/cakes/hero-cake.jpg"}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                          sizes="80px"
                        />
                      </div>

                      <div className="space-y-1">
                        <Link
                          href={`/products/${item.product.slug}`}
                          className="font-serif font-bold text-base text-stone-900 hover:text-bakery-pink transition"
                        >
                          {item.product.name}
                        </Link>
                        <p className="text-xs text-stone-500">
                          {item.customization.variantName} &bull; Độ ngọt: {item.customization.sweetnessLevel}
                        </p>
                        {item.customization.cakeMessage && (
                          <p className="text-xs text-bakery-chocolate italic">
                            Chữ trên bánh: &ldquo;{item.customization.cakeMessage}&rdquo;
                          </p>
                        )}
                        {item.customization.candleOption && (
                          <p className="text-[11px] text-stone-400">
                            Kèm: {item.customization.candleOption}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Quantity & Price */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 pt-2 sm:pt-0">
                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-stone-200 rounded-xl bg-bakery-paper p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-white transition rounded-lg focus-visible:ring-2 focus-visible:ring-bakery-chocolate focus-visible:outline-none active:scale-[0.95]"
                          aria-label="Giảm số lượng"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="px-3 text-xs font-bold text-stone-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-white transition rounded-lg focus-visible:ring-2 focus-visible:ring-bakery-chocolate focus-visible:outline-none active:scale-[0.95]"
                          aria-label="Tăng số lượng"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="font-serif font-bold text-base text-bakery-chocolate block">
                          {formatVND(item.unitPrice * item.quantity)}
                        </span>
                        {item.quantity > 1 && (
                          <span className="text-[11px] text-stone-400">
                            {formatVND(item.unitPrice)} / cái
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition rounded-xl focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-none active:scale-[0.95]"
                        aria-label="Xoá bánh"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Continue shopping link */}
              <div className="flex justify-between items-center text-xs">
                <Link
                  href="/products"
                  className="font-semibold text-bakery-chocolate hover:underline flex items-center gap-1"
                >
                  &larr; Tiếp tục chọn thêm bánh khác
                </Link>
              </div>
            </div>

            {/* Right: Order Summary Card */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-5 sticky top-28">
                <h3 className="font-serif font-bold text-base text-stone-900 pb-3 border-b border-stone-100">
                  Tóm Tắt Đơn Hàng
                </h3>

                {/* Coupon Code Input */}
                <div className="space-y-2">
                  <label
                    htmlFor="cart-coupon-input"
                    className="block text-xs font-semibold text-stone-700 cursor-pointer"
                  >
                    Mã Ưu Đãi / Voucher Giảm Giá
                  </label>

                  {appliedCoupon ? (
                    <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-emerald-600" />
                        <div>
                          <p className="font-bold">{appliedCoupon}</p>
                          <p className="text-[11px] text-emerald-600">
                            Tiết kiệm {formatVND(discountAmount)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="min-h-[36px] px-2.5 text-stone-500 hover:text-rose-600 font-semibold transition"
                      >
                        Gỡ
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input
                        id="cart-coupon-input"
                        type="text"
                        placeholder="Mã giảm (vd: FREESHIP, SWEETIE50K)"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value);
                          setCouponError("");
                        }}
                        className="flex-1 min-h-[44px] text-xs border border-stone-200 rounded-xl px-3 py-2.5 outline-none focus:border-bakery-chocolate uppercase transition"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] px-4 py-2.5 bg-bakery-chocolate text-white text-xs font-semibold rounded-xl hover:bg-bakery-chocolate-light active:scale-[0.98] transition"
                      >
                        Áp dụng
                      </button>
                    </form>
                  )}
                  {couponError && (
                    <p className="text-xs text-rose-600">{couponError}</p>
                  )}
                </div>

                {/* Pricing Breakdown */}
                <div className="space-y-2.5 text-xs text-stone-600 pt-2 border-t border-stone-100">
                  <div className="flex justify-between">
                    <span>Tạm tính tiền bánh</span>
                    <span className="font-semibold text-stone-900">
                      {formatVND(subtotal)}
                    </span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Khuyến mãi voucher</span>
                      <span>-{formatVND(discountAmount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Phí giao hàng (Nội thành)</span>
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
                    <span className="text-sm">Tổng cộng</span>
                    <span className="font-serif text-2xl text-bakery-chocolate">
                      {formatVND(totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Checkout CTA */}
                <Link
                  href="/checkout"
                  className="w-full py-4 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light transition shadow-warm flex items-center justify-center gap-2 group"
                >
                  <span>Tiến Hành Đặt Hàng</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>

                <div className="pt-2 text-center text-[11px] text-stone-400 space-y-1">
                  <p>&bull; Thanh toán an toàn qua VietQR, Thẻ hoặc COD</p>
                  <p>&bull; Kiểm tra bánh đúng yêu cầu trước khi nhận</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
