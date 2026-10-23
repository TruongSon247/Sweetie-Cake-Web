"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, ShoppingBag, Eye, Check, Sparkles } from "lucide-react";
import { Product } from "@/lib/types";
import { formatVND } from "@/lib/formatters";
import { useCart } from "@/context/CartContext";

interface ProductCardProps {
  product: Product;
  matchedReasons?: string[];
}

export default function ProductCard({
  product,
  matchedReasons,
}: ProductCardProps) {
  const { addItem } = useCart();
  const [isAdding, setIsAdding] = useState(false);

  const defaultVariant = product.variants[0];

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsAdding(true);

    addItem(
      product,
      {
        selectedVariantId: defaultVariant.id,
        variantName: defaultVariant.name,
        sweetnessLevel: "50% (Tiêu chuẩn)",
      },
      1
    );

    setTimeout(() => {
      setIsAdding(false);
    }, 1000);
  };

  const discountPercent =
    product.originalPrice && product.originalPrice > product.basePrice
      ? Math.round(
          ((product.originalPrice - product.basePrice) /
            product.originalPrice) *
            100
        )
      : null;

  return (
    <div className="group bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-luxury hover:-translate-y-1 transition-all duration-300 ease-out flex flex-col h-full">
      {/* Image Container */}
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-stone-100"
      >
        <Image
          src={product.images[0] || "/images/cakes/hero-cake.jpg"}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        {/* Left-aligned Badges */}
        <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 flex flex-col gap-1 sm:gap-1.5 z-10 items-start">
          {product.badge && product.badgePosition !== "right" && (
            <span className="bg-amber-600/95 backdrop-blur-xs text-white text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full shadow-sm flex items-center gap-1">
              {product.badge}
            </span>
          )}
          {product.isBestSeller && (
            <span className="bg-bakery-chocolate text-bakery-cream text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full uppercase tracking-wider shadow-sm">
              Bán chạy
            </span>
          )}
          {product.isNewArrival && (
            <span className="bg-bakery-pink text-white text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full uppercase tracking-wider shadow-sm">
              Mới ra mắt
            </span>
          )}
          {discountPercent && (
            <span className="bg-emerald-600 text-white text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full shadow-sm">
              -{discountPercent}%
            </span>
          )}
        </div>

        {/* Right-aligned Badge (if configured on top-right) */}
        {product.badge && product.badgePosition === "right" && (
          <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 flex flex-col gap-1 sm:gap-1.5 z-10 items-end">
            <span className="bg-amber-600/95 backdrop-blur-xs text-white text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full shadow-sm flex items-center gap-1">
              {product.badge}
            </span>
          </div>
        )}

        {/* Quick View Button overlay on desktop */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
          <span className="bg-white/95 backdrop-blur-xs text-stone-900 text-xs font-semibold px-4 py-2 rounded-full shadow-md flex items-center gap-1.5 hover:bg-white transition transform translate-y-2 group-hover:translate-y-0 duration-300">
            <Eye className="w-3.5 h-3.5 text-bakery-chocolate" /> Xem chi tiết
          </span>
        </div>
      </Link>

      {/* Product Details */}
      <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Rating and Reviews */}
          <div className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs text-bakery-muted mb-1 sm:mb-1.5">
            <div className="flex items-center text-amber-500">
              <Star className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400 shrink-0" />
              <span className="font-bold text-stone-800 ml-1">
                {product.rating.toFixed(1)}
              </span>
            </div>
            <span>&bull;</span>
            <span className="truncate">({product.reviewCount} đánh giá)</span>
          </div>

          {/* Title */}
          <Link
            href={`/products/${product.slug}`}
            className="font-serif text-sm sm:text-lg font-bold text-stone-900 group-hover:text-bakery-pink transition line-clamp-2 sm:line-clamp-1 leading-snug"
          >
            {product.name}
          </Link>

          {/* Short description */}
          <p className="text-[11px] sm:text-xs text-stone-600 mt-1 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>

          {/* AI Semantic Matched Reasons */}
          {matchedReasons && matchedReasons.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {matchedReasons.slice(0, 2).map((reason, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs bg-amber-50 text-amber-800 border border-amber-200/60 px-2 py-0.5 rounded-full font-medium"
                >
                  <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />
                  <span className="line-clamp-1">{reason}</span>
                </span>
              ))}
            </div>
          )}

          {/* Variant serving hint */}
          <div className="mt-2 sm:mt-2.5 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs text-bakery-muted">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-bakery-gold shrink-0" />
            <span className="truncate">Từ {defaultVariant?.servings || "2-4 người"}</span>
            <span className="hidden xs:inline">&bull;</span>
            <span className="hidden xs:inline">{product.variants.length} kích thước</span>
          </div>
        </div>

        {/* Pricing and Action */}
        <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-stone-100 flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="min-w-0">
            <span className="font-serif text-base sm:text-lg font-bold text-bakery-chocolate block leading-tight">
              {formatVND(product.basePrice)}
            </span>
            {product.originalPrice &&
              product.originalPrice > product.basePrice && (
                <span className="text-[11px] sm:text-xs text-stone-500 line-through block">
                  {formatVND(product.originalPrice)}
                </span>
              )}
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={isAdding || product.stock === 0}
            className={`min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 py-2.5 rounded-xl transition active:scale-[0.98] inline-flex items-center justify-center gap-1.5 text-xs font-semibold shrink-0 ${
              isAdding
                ? "bg-emerald-600 text-white shadow-xs"
                : product.stock === 0
                ? "bg-stone-200 text-stone-500 cursor-not-allowed"
                : "bg-bakery-cream text-bakery-chocolate hover:bg-bakery-chocolate hover:text-white shadow-2xs"
            }`}
            title="Thêm nhanh kích thước tiêu chuẩn vào giỏ"
            aria-label={`Thêm ${product.name} vào giỏ hàng`}
          >
            {isAdding ? (
              <>
                <Check className="w-4 h-4 shrink-0" />
                <span className="hidden xs:inline">Đã thêm</span>
              </>
            ) : product.stock === 0 ? (
              <span>Hết bánh</span>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="hidden xs:inline">Chọn mua</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
