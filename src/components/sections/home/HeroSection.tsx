"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, Heart } from "lucide-react";
import { HomepageConfig } from "@/lib/homepage-config";

interface HeroSectionProps {
  config?: HomepageConfig["hero"];
}

export default function HeroSection({ config }: HeroSectionProps) {
  const badge = config?.badge || "Tiệm Bánh Haute Pâtisserie Thủ Công Độc Bản";
  const titleLine1 = config?.titleLine1 || "Tuyệt Tác Bánh Kem Cho Khoảnh Khắc";
  const titleHighlight = config?.titleHighlight || "Ngọt Ngào";
  const subtitle =
    config?.subtitle ||
    "Nướng tươi theo yêu cầu từ 100% bơ lạt Pháp Paysan Breton, chocolate Valrhona và dâu tây tươi Đà Lạt. Mang trọn sự sang trọng và tinh tế đến bàn tiệc của bạn.";
  const ctaPrimaryText = config?.ctaPrimaryText || "Khám Phá Thực Đơn Bánh";
  const ctaPrimaryLink = config?.ctaPrimaryLink || "/products";
  const ctaSecondaryText =
    config?.ctaSecondaryText || "Đặt Bánh Thiết Kế Riêng";
  const ctaSecondaryLink = config?.ctaSecondaryLink || "/custom-cake";
  const imageUrl = config?.imageUrl || "/images/cakes/hero-cake.jpg";

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-bakery-cream/70 via-bakery-paper to-bakery-paper pt-8 pb-16 lg:pt-14 lg:pb-24">
      {/* Decorative ambient background blurs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-bakery-pink-light/40 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-bakery-cream rounded-full blur-2xl pointer-events-none -ml-20" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Headlines & Call to Actions (Never wrapped in Reveal to protect LCP) */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-bakery-chocolate/10 shadow-xs text-xs font-semibold text-bakery-chocolate">
              <Sparkles className="w-4 h-4 text-bakery-gold shrink-0" />
              <span>{badge}</span>
            </div>

            <h1 className="font-serif text-3xl xs:text-4xl sm:text-5xl lg:text-6xl font-extrabold text-bakery-chocolate leading-[1.15] tracking-tight">
              {titleLine1}{" "}
              <span className="text-bakery-pink italic font-serif">
                {titleHighlight}
              </span>
            </h1>

            <p className="text-stone-600 text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl mx-auto lg:mx-0">
              {subtitle}
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
              <Link
                href={ctaPrimaryLink}
                className="w-full sm:w-auto min-h-[48px] px-7 py-3.5 rounded-xl bg-bakery-chocolate text-white font-semibold text-sm hover:bg-bakery-chocolate-light active:scale-[0.98] transition shadow-warm flex items-center justify-center gap-2 group"
              >
                <span>{ctaPrimaryText}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href={ctaSecondaryLink}
                className="w-full sm:w-auto min-h-[48px] px-7 py-3.5 rounded-xl bg-white border border-bakery-chocolate/20 text-bakery-chocolate font-semibold text-sm hover:bg-bakery-cream active:scale-[0.98] transition flex items-center justify-center gap-2 shadow-xs"
              >
                <Sparkles className="w-4 h-4 text-bakery-pink shrink-0" />
                <span>{ctaSecondaryText}</span>
              </Link>
            </div>

            {/* Trust Highlights */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-6 border-t border-stone-200/70 max-w-lg mx-auto lg:mx-0">
              <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
                <span className="font-serif text-lg sm:text-2xl font-bold text-bakery-chocolate">
                  2 Giờ
                </span>
                <span className="text-xs text-bakery-muted mt-0.5">
                  Giao nhanh điều hòa
                </span>
              </div>
              <div className="flex flex-col items-center lg:items-start text-center lg:text-left border-x border-stone-200 px-2">
                <span className="font-serif text-lg sm:text-2xl font-bold text-bakery-chocolate">
                  100%
                </span>
                <span className="text-xs text-bakery-muted mt-0.5">
                  Bơ sữa tươi nhập khẩu
                </span>
              </div>
              <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
                <span className="font-serif text-lg sm:text-2xl font-bold text-bakery-chocolate">
                  4.95 ★
                </span>
                <span className="text-xs text-bakery-muted mt-0.5">
                  Hơn 2.500+ đơn hài lòng
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Visual */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[4/3] sm:aspect-square rounded-3xl overflow-hidden shadow-luxury-lg border-4 border-white">
              <Image
                src={imageUrl}
                alt="Bánh sinh nhật cao cấp Sweetie Cake"
                fill
                priority
                className="object-cover hover:scale-105 transition-transform duration-700"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />

              {/* Floating review badge */}
              <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-xs bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-warm border border-stone-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-bakery-pink-light flex items-center justify-center shrink-0 text-bakery-pink">
                  <Heart className="w-5 h-5 fill-bakery-pink text-bakery-pink" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-stone-900 line-clamp-1">
                    &ldquo;Bánh mềm thơm, vị ngọt thanh cực sang!&rdquo;
                  </p>
                  <p className="text-xs text-bakery-muted mt-0.5 truncate">
                    Chị Mai Anh &bull; Đã đặt mẫu Strawberry Crown
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
