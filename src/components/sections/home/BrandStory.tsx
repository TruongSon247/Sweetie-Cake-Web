"use client";

import React from "react";
import Image from "next/image";
import { Check, Award, Heart } from "lucide-react";
import Reveal from "@/components/ui/Reveal";

export default function BrandStory() {
  const highlights = [
    "100% bơ lạt động vật Paysan Breton & Elle & Vire nhập khẩu từ Pháp.",
    "Trái cây tươi chọn lọc hằng ngày từ nông trại VietGAP Đà Lạt.",
    "Sô-cô-la nguyên chất Valrhona & Callebaut danh tiếng thế giới.",
    "Công thức giảm ngọt 30-50% phù hợp khẩu vị người Việt hiện đại.",
    "Không phụ gia bảo quản, không chất làm xốp công nghiệp hoá học.",
  ];

  return (
    <section className="py-16 lg:py-24 bg-white border-b border-stone-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Story text */}
          <Reveal className="lg:col-span-7 space-y-6">
            <div>
              <span className="text-bakery-pink text-xs font-bold uppercase tracking-widest block mb-1">
                Câu Chuyện Thương Hiệu
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-bakery-chocolate leading-tight">
                Hành Trình Tạo Nên Những Chiếc Bánh Tròn Vị Hạnh Phúc
              </h2>
            </div>

            <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
              Khởi nguồn từ niềm đam mê cháy bỏng với nghệ thuật làm bánh Pháp truyền thống, Sweetie Cake ra đời với sứ mệnh mang tới những tác phẩm bánh tươi chuẩn vị châu Âu nhưng vẫn thanh tao, nhẹ nhàng cho người Việt.
            </p>

            <p className="text-stone-600 text-sm leading-relaxed">
              Chúng tôi tin rằng, mỗi chiếc bánh sinh nhật hay bánh cưới không chỉ là món tráng miệng, mà là tâm điểm lưu giữ những nụ cười, lời chúc phúc và ký ức vô giá của bạn cùng những người thân yêu nhất.
            </p>

            {/* Checklist */}
            <div className="space-y-3 pt-2">
              {highlights.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 text-emerald-700 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-stone-700">
                    {item}
                  </span>
                </div>
              ))}
            </div>

            {/* Chef signature quote */}
            <div className="p-4 sm:p-5 rounded-2xl bg-bakery-cream/60 border border-bakery-chocolate/10 flex items-center gap-4 mt-6">
              <div className="w-12 h-12 rounded-full bg-bakery-chocolate flex items-center justify-center text-bakery-gold font-serif font-bold text-lg shrink-0">
                SC
              </div>
              <div>
                <p className="font-serif italic text-xs sm:text-sm text-stone-800 leading-relaxed">
                  &ldquo;Chúng tôi không chỉ nướng bánh, chúng tôi gói ghém cả sự chăm chút và tình yêu vào từng lát cắt ngọt ngào.&rdquo;
                </p>
                <p className="text-xs font-bold text-bakery-chocolate mt-1">
                  — Bếp Trưởng Sáng Lập Sweetie Cake
                </p>
              </div>
            </div>
          </Reveal>

          {/* Right Column: Visual Collages */}
          <Reveal delayMs={80} className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-warm">
                <Image
                  src="/images/cakes/cake-strawberry-shortcake.jpg"
                  alt="Dâu tây tươi nguyên chất"
                  fill
                  className="object-cover hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 1024px) 50vw, 25vw"
                />
              </div>
              <div className="p-4 rounded-2xl bg-bakery-pink-light/60 text-center">
                <Heart className="w-6 h-6 text-bakery-pink mx-auto mb-1" />
                <span className="font-serif font-bold text-sm text-stone-800 block">
                  100% Tươi Mới
                </span>
                <span className="text-xs text-bakery-muted">
                  Nướng tươi trong ngày
                </span>
              </div>
            </div>

            <div className="space-y-4 pt-6">
              <div className="p-4 rounded-2xl bg-bakery-cream text-center">
                <Award className="w-6 h-6 text-bakery-chocolate mx-auto mb-1" />
                <span className="font-serif font-bold text-sm text-stone-800 block">
                  Bơ Sữa Pháp
                </span>
                <span className="text-xs text-bakery-muted">
                  Chuẩn vị nguyên bản
                </span>
              </div>
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-warm">
                <Image
                  src="/images/cakes/cake-valrhona-chocolate.jpg"
                  alt="Sô cô la hảo hạng"
                  fill
                  className="object-cover hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 1024px) 50vw, 25vw"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
