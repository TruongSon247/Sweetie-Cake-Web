"use client";

import React, { useState } from "react";
import { notFound, useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Star,
  ShoppingBag,
  Sparkles,
  Clock,
  ShieldCheck,
  Truck,
  Heart,
  Check,
  Plus,
  Minus,
  AlertCircle,
  Share2,
} from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { formatVND } from "@/lib/formatters";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import ProductCard from "@/components/products/ProductCard";

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const product = PRODUCTS.find((p) => p.slug === slug);
  if (!product) {
    notFound();
  }

  const { addItem } = useCart();
  const toast = useToast();

  const [activeImage, setActiveImage] = useState(product.images[0]);
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id || ""
  );
  const [sweetnessLevel, setSweetnessLevel] = useState<
    "30% (Ít ngọt)" | "50% (Tiêu chuẩn)" | "70% (Đậm đà)"
  >("50% (Tiêu chuẩn)");
  const [cakeMessage, setCakeMessage] = useState("");
  const [candleOption, setCandleOption] = useState("Nến sinh nhật pastel");
  const [includeGiftCard, setIncludeGiftCard] = useState(false);
  const [giftCardMessage, setGiftCardMessage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isCopied, setIsCopied] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ||
    product.variants[0];

  const currentUnitPrice = product.basePrice + (selectedVariant?.priceDelta || 0);
  const totalPrice = currentUnitPrice * quantity;

  const handleAddToCart = () => {
    addItem(
      product,
      {
        selectedVariantId: selectedVariant.id,
        variantName: selectedVariant.name,
        sweetnessLevel,
        cakeMessage: cakeMessage.trim() || undefined,
        candleOption,
        includeGiftCard,
        giftCardMessage: includeGiftCard ? giftCardMessage.trim() : undefined,
      },
      quantity
    );
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setIsCopied(true);
      toast.success("Đã sao chép link bánh vào bộ nhớ tạm!");
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const relatedProducts = PRODUCTS.filter(
    (p) => p.categoryId === product.categoryId && p.id !== product.id
  ).slice(0, 3);

  return (
    <div className="min-h-screen bg-[#FAF8F5] py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-stone-500 mb-8">
          <Link href="/" className="hover:text-bakery-chocolate transition">
            Trang Chủ
          </Link>
          <span>/</span>
          <Link
            href="/products"
            className="hover:text-bakery-chocolate transition"
          >
            Thực Đơn Bánh
          </Link>
          <span>/</span>
          <span className="text-bakery-chocolate font-semibold truncate max-w-xs sm:max-w-none">
            {product.name}
          </span>
        </nav>

        {/* Main Product Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 bg-white rounded-3xl p-6 sm:p-10 border border-stone-200/80 shadow-xs mb-16">
          {/* Left Column: Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-stone-100 border border-stone-100 shadow-xs">
              <Image
                src={activeImage || product.images[0]}
                alt={product.name}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              {product.isBestSeller && (
                <span className="absolute top-4 left-4 bg-bakery-chocolate text-bakery-cream text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                  Bán chạy nhất
                </span>
              )}
            </div>

            {/* Thumbnails */}
            {product.images.length > 1 && (
              <div className="flex gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(img)}
                    className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 transition ${
                      activeImage === img
                        ? "border-bakery-pink shadow-xs"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`Hình ảnh ${idx + 1}`}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Delivery & Storage Highlights */}
            <div className="p-4 rounded-2xl bg-bakery-cream/60 border border-bakery-chocolate/10 space-y-2.5 text-xs text-stone-700">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-bakery-gold shrink-0" />
                <span>
                  <strong>Thời gian chuẩn bị:</strong> {product.preparationHours} tiếng kể từ khi đặt đơn.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-bakery-gold shrink-0" />
                <span>
                  <strong>Giao xe lạnh điều hòa:</strong> Giữ bánh chuẩn nhiệt độ 2 - 6°C.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-bakery-gold shrink-0" />
                <span>
                  <strong>Bảo hành phom dáng:</strong> Đổi mới 100% nếu xô lệch khi vận chuyển.
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Customization & Purchasing */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              {/* Rating & Share */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 text-xs">
                  <div className="flex items-center text-amber-500">
                    <Star className="w-4 h-4 fill-amber-400 stroke-amber-400" />
                    <span className="font-bold text-stone-800 ml-1">
                      {product.rating.toFixed(2)}
                    </span>
                  </div>
                  <span className="text-stone-400">&bull;</span>
                  <span className="text-stone-500">
                    {product.reviewCount} đánh giá từ khách hàng
                  </span>
                </div>

                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-bakery-chocolate transition"
                  title="Chia sẻ bánh"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{isCopied ? "Đã copy link" : "Chia sẻ"}</span>
                </button>
              </div>

              {/* Title */}
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 leading-tight">
                {product.name}
              </h1>

              {/* Price */}
              <div className="mt-3 flex items-baseline gap-3">
                <span className="font-serif text-3xl font-bold text-bakery-chocolate">
                  {formatVND(currentUnitPrice)}
                </span>
                {product.originalPrice && product.originalPrice > currentUnitPrice && (
                  <span className="text-sm text-stone-400 line-through">
                    {formatVND(product.originalPrice)}
                  </span>
                )}
              </div>
            </div>

            {/* Short description */}
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-4">
              {product.description}
            </p>

            {/* Customization 1: Size / Variant */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-stone-800 uppercase tracking-wider">
                1. Chọn kích thước bánh (Size)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {product.variants.map((v) => {
                  const isSelected = selectedVariantId === v.id;
                  const price = product.basePrice + v.priceDelta;

                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        isSelected
                          ? "border-bakery-chocolate bg-bakery-cream text-bakery-chocolate ring-1 ring-bakery-chocolate"
                          : "border-stone-200 hover:border-stone-300 text-stone-700 bg-white"
                      }`}
                    >
                      <p className="text-xs font-bold">{v.name}</p>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        {v.servings}
                      </p>
                      <p className="text-xs font-bold text-bakery-chocolate mt-1">
                        {formatVND(price)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Customization 2: Sweetness level */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-stone-800 uppercase tracking-wider">
                2. Mức độ ngọt theo yêu cầu
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    "30% (Ít ngọt)",
                    "50% (Tiêu chuẩn)",
                    "70% (Đậm đà)",
                  ] as const
                ).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSweetnessLevel(lvl)}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold text-center transition ${
                      sweetnessLevel === lvl
                        ? "border-bakery-pink bg-bakery-pink-light text-bakery-pink-dark"
                        : "border-stone-200 text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Customization 3: Message written on cake */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <label className="font-bold text-stone-800 uppercase tracking-wider">
                  3. Chữ viết lên bánh (Miễn phí)
                </label>
                <span className="text-[11px] text-stone-400">
                  {cakeMessage.length}/30 ký tự
                </span>
              </div>
              <input
                type="text"
                maxLength={30}
                placeholder="Ví dụ: Chúc mừng sinh nhật Mẹ yêu, Happy Birthday Linh..."
                value={cakeMessage}
                onChange={(e) => setCakeMessage(e.target.value)}
                className="w-full text-xs sm:text-sm border border-stone-200 rounded-xl px-4 py-2.5 outline-none focus:border-bakery-chocolate transition"
              />
            </div>

            {/* Customization 4: Complimentary Candles */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-800 uppercase tracking-wider">
                4. Nến sinh nhật tặng kèm
              </label>
              <select
                value={candleOption}
                onChange={(e) => setCandleOption(e.target.value)}
                className="w-full text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate bg-white"
              >
                <option value="Nến sinh nhật pastel">
                  Nến tăm pastel thanh lịch (Tặng kèm)
                </option>
                <option value="Nến nghệ thuật cao cấp">
                  Nến xoắn nghệ thuật lấp lánh (Tặng kèm)
                </option>
                <option value="Nến số tuổi (ghi chú ở bước thanh toán)">
                  Nến số tuổi (Ghi số tuổi vào ghi chú)
                </option>
              </select>
            </div>

            {/* Customization 5: Handwritten Gift Card */}
            <div className="pt-2">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-stone-800">
                <input
                  type="checkbox"
                  checked={includeGiftCard}
                  onChange={(e) => setIncludeGiftCard(e.target.checked)}
                  className="rounded text-bakery-chocolate focus:ring-bakery-chocolate w-4 h-4"
                />
                <span>Tặng thiệp viết tay đính kèm bánh (Miễn phí)</span>
              </label>

              {includeGiftCard && (
                <div className="mt-2 animate-in fade-in duration-200">
                  <textarea
                    rows={2}
                    placeholder="Nhập lời chúc bạn muốn Sweetie Cake nắn nót viết lên thiệp gửi người thương..."
                    value={giftCardMessage}
                    onChange={(e) => setGiftCardMessage(e.target.value)}
                    className="w-full text-xs border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                  />
                </div>
              )}
            </div>

            {/* Quantity Stepper & Add to Cart button */}
            <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex items-center justify-between border border-stone-200 rounded-xl bg-white px-3 py-2 w-full sm:w-36">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-1 text-stone-500 hover:text-stone-900"
                  aria-label="Giảm số lượng"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-bold text-sm text-stone-800">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  className="p-1 text-stone-500 hover:text-stone-900"
                  aria-label="Tăng số lượng"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                className="flex-1 py-3.5 px-6 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light transition shadow-warm flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  Thêm Vào Giỏ &bull; {formatVND(totalPrice)}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Detailed Tabs: Ingredients & Allergens */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200/80 shadow-xs mb-16 space-y-6">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-bakery-chocolate pb-3 border-b border-stone-100">
            Thông Tin Nguyên Liệu & Bảo Quản
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm text-stone-600">
            <div>
              <h4 className="font-bold text-stone-900 mb-2">Thành Phần Chọn Lọc:</h4>
              <ul className="list-disc list-inside space-y-1">
                {product.ingredients.map((ing, i) => (
                  <li key={i}>{ing}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-stone-900 mb-2">Thông Tin Dị Ứng:</h4>
              <div className="flex flex-wrap gap-1.5">
                {product.allergens.map((all, i) => (
                  <span
                    key={i}
                    className="bg-stone-100 text-stone-700 px-2.5 py-1 rounded-lg text-xs font-medium"
                  >
                    {all}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-stone-900 mb-2">Hướng Dẫn Bảo Quản:</h4>
              <p className="leading-relaxed">{product.storageInstructions}</p>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="space-y-6">
            <h2 className="font-serif text-2xl font-bold text-bakery-chocolate">
              Gợi Ý Cùng Danh Mục
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
