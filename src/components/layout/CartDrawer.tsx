"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Sparkles,
  Tag,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatVND } from "@/lib/formatters";

export default function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    discountAmount,
    appliedCoupon,
    totalAmount,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");

  useEffect(() => {
    if (!isCartOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCartOpen(false);
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const freeShipThreshold = 500000;
  const remainingForFreeShip = Math.max(0, freeShipThreshold - subtotal);
  const freeShipProgress = Math.min(
    100,
    Math.round((subtotal / freeShipThreshold) * 100)
  );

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

  return (
    <div
      className="fixed inset-0 z-[70] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-md bg-white shadow-luxury-lg flex flex-col animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-stone-200 flex items-center justify-between bg-bakery-cream/60">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-bakery-chocolate" />
              <h2
                id="cart-drawer-title"
                className="font-serif text-lg font-bold text-stone-900"
              >
                Giỏ Hàng Của Bạn
              </h2>
              <span className="bg-bakery-pink text-white text-xs px-2.5 py-0.5 rounded-full font-semibold">
                {itemCount}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-full hover:bg-stone-200/60 text-stone-500 hover:text-stone-800 transition focus-visible:ring-2 focus-visible:ring-bakery-chocolate focus-visible:outline-hidden"
              aria-label="Đóng giỏ hàng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress */}
          <div className="px-5 py-3 bg-bakery-pink-light/35 border-b border-bakery-pink-light">
            <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
              {remainingForFreeShip > 0 ? (
                <span className="text-stone-700">
                  Mua thêm{" "}
                  <strong className="text-bakery-pink font-bold">
                    {formatVND(remainingForFreeShip)}
                  </strong>{" "}
                  để được{" "}
                  <strong className="text-emerald-700">
                    Miễn Phí Giao Hàng
                  </strong>
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-bakery-gold shrink-0" />{" "}
                  Bạn đã đủ điều kiện Miễn Phí Giao Hàng!
                </span>
              )}
              <span className="text-xs font-bold text-stone-600 shrink-0">
                {freeShipProgress}%
              </span>
            </div>
            <div className="w-full bg-stone-200 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-bakery-pink h-full rounded-full transition-all duration-500"
                style={{ width: `${freeShipProgress}%` }}
              />
            </div>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-bakery-cream flex items-center justify-center text-bakery-chocolate border border-bakery-beige">
                  <ShoppingBag className="w-8 h-8 opacity-50" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-stone-800">
                    Giỏ hàng đang trống
                  </h3>
                  <p className="text-xs text-bakery-muted mt-1 max-w-xs leading-relaxed">
                    Hãy lựa chọn những chiếc bánh kem ngọt ngào thơm ngon để thêm vào giỏ nhé!
                  </p>
                </div>
                <Link
                  href="/products"
                  onClick={() => setIsCartOpen(false)}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light active:scale-[0.98] transition shadow-sm"
                >
                  Khám phá thực đơn bánh <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 p-3 rounded-2xl border border-stone-200/80 hover:border-bakery-beige bg-white hover:bg-bakery-paper/50 shadow-2xs transition group"
                >
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                    <Image
                      src={
                        item.product.images[0] || "/images/cakes/hero-cake.jpg"
                      }
                      alt={item.product.name}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <Link
                          href={`/products/${item.product.slug}`}
                          onClick={() => setIsCartOpen(false)}
                          className="font-semibold text-sm text-stone-900 hover:text-bakery-pink transition truncate block"
                        >
                          {item.product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="min-w-[36px] min-h-[36px] -mr-1.5 -mt-1.5 inline-flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition rounded-lg focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-hidden shrink-0"
                          aria-label="Xoá bánh"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-xs text-bakery-muted">
                        {item.customization.variantName} &bull; Độ ngọt:{" "}
                        {item.customization.sweetnessLevel}
                      </p>

                      {item.customization.cakeMessage && (
                        <p className="text-xs text-bakery-chocolate font-medium italic mt-0.5 truncate">
                          Chữ viết: &ldquo;{item.customization.cakeMessage}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-stone-100">
                      <span className="font-bold text-sm text-bakery-chocolate">
                        {formatVND(item.unitPrice * item.quantity)}
                      </span>

                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-stone-200 rounded-xl bg-bakery-paper overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          className="min-w-[36px] min-h-[34px] inline-flex items-center justify-center text-stone-600 hover:bg-stone-200/60 transition focus-visible:ring-2 focus-visible:ring-bakery-chocolate focus-visible:outline-hidden"
                          aria-label="Giảm số lượng"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold text-stone-900 min-w-[24px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          className="min-w-[36px] min-h-[34px] inline-flex items-center justify-center text-stone-600 hover:bg-stone-200/60 transition focus-visible:ring-2 focus-visible:ring-bakery-chocolate focus-visible:outline-hidden"
                          aria-label="Tăng số lượng"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Actions */}
          {items.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-stone-200 bg-bakery-cream/40 space-y-3">
              {/* Coupon input */}
              {appliedCoupon ? (
                <div className="flex items-center justify-between p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
                  <div className="flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Mã: <strong>{appliedCoupon}</strong> (-
                      {formatVND(discountAmount)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="min-h-[32px] px-2 text-stone-500 hover:text-rose-600 font-semibold transition"
                  >
                    Gỡ bỏ
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Mã giảm giá"
                    placeholder="Mã giảm giá (ví dụ: FREESHIP, SWEETIE50K)"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value);
                      setCouponError("");
                    }}
                    className="flex-1 min-h-[42px] text-xs bg-white border border-stone-200 rounded-xl px-3.5 py-2 outline-none focus:border-bakery-chocolate uppercase"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 py-2 bg-bakery-chocolate text-white text-xs font-semibold rounded-xl hover:bg-bakery-chocolate-light active:scale-[0.98] transition shrink-0"
                  >
                    Áp dụng
                  </button>
                </form>
              )}
              {couponError && (
                <p className="text-xs text-rose-600">{couponError}</p>
              )}

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-xs text-stone-600 pt-1">
                <div className="flex justify-between">
                  <span>Tạm tính ({itemCount} món)</span>
                  <span className="font-medium text-stone-800">
                    {formatVND(subtotal)}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Giảm giá khuyến mãi</span>
                    <span>-{formatVND(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Phí giao hàng</span>
                  <span>
                    {deliveryFee === 0 ? (
                      <span className="text-emerald-700 font-medium">
                        Miễn phí
                      </span>
                    ) : (
                      formatVND(deliveryFee)
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-stone-900 pt-2 border-t border-stone-200">
                  <span>Tổng thanh toán</span>
                  <span className="text-bakery-chocolate font-serif text-lg">
                    {formatVND(totalAmount)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <Link
                  href="/cart"
                  onClick={() => setIsCartOpen(false)}
                  className="min-h-[44px] inline-flex items-center justify-center text-center py-2.5 px-4 border border-bakery-chocolate text-bakery-chocolate font-semibold text-xs rounded-xl hover:bg-bakery-cream active:scale-[0.98] transition"
                >
                  Chi tiết giỏ hàng
                </Link>
                <Link
                  href="/checkout"
                  onClick={() => setIsCartOpen(false)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1 text-center py-2.5 px-4 bg-bakery-chocolate text-white font-semibold text-xs rounded-xl hover:bg-bakery-chocolate-light active:scale-[0.98] transition shadow-warm"
                >
                  Đặt hàng ngay <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
