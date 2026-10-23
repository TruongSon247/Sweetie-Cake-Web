"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Palette, ArrowRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";

export default function CustomCakeCta() {
  const steps = [
    {
      step: "01",
      title: "Chọn kiểu dáng & khẩu phần",
      desc: "Từ mini bento 10cm xinh xắn đến bánh cưới 3 tầng hoành tráng cho 100+ khách.",
    },
    {
      step: "02",
      title: "Chọn cốt bánh & nhân kem",
      desc: "Chocolate Valrhona, Matcha Nhật, dâu tây tươi, hoặc dòng bánh Healthy ít ngọt.",
    },
    {
      step: "03",
      title: "Tải ảnh mẫu & chữ viết riêng",
      desc: "Thêm ảnh tham khảo Pinterest, tông màu mong muốn và thông điệp ý nghĩa.",
    },
    {
      step: "04",
      title: "Báo giá nhanh & Giao tận nơi",
      desc: "Đội ngũ thợ làm bánh tư vấn báo giá ngay trong 15 phút và giao xe lạnh an toàn.",
    },
  ];

  return (
    <section className="py-16 lg:py-24 bg-bakery-chocolate text-bakery-cream relative overflow-hidden">
      {/* Decorative ambient lights */}
      <div className="absolute top-1/2 left-0 -translate-y-1/2 w-96 h-96 bg-bakery-gold/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Image of pastry chef */}
          <Reveal className="lg:col-span-5 order-2 lg:order-1">
            <div className="relative aspect-[4/3] sm:aspect-square rounded-3xl overflow-hidden shadow-2xl border-4 border-white/10 group">
              <Image
                src="/images/cakes/custom-chef-banner.jpg"
                alt="Nghệ nhân làm bánh thủ công Sweetie Cake"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-700"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-6">
                <div className="text-white">
                  <p className="font-serif text-lg font-bold">
                    Chef Pastry Studio
                  </p>
                  <p className="text-xs text-stone-200 mt-0.5 leading-relaxed">
                    Hơn 10 năm kinh nghiệm làm bánh thủ công phong cách Pháp & Hàn Quốc
                  </p>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Right Column: Workflow & Call to Action */}
          <Reveal delayMs={80} className="lg:col-span-7 order-1 lg:order-2 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-bakery-pink/20 text-bakery-pink-light text-xs font-bold border border-bakery-pink/35">
              <Palette className="w-4 h-4 text-bakery-pink shrink-0" />
              <span>Dịch Vụ Thiết Kế Bánh Riêng Biệt</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
              Biến Mọi Ý Tưởng Thành Chiếc Bánh Sinh Nhật{" "}
              <span className="text-bakery-gold italic font-serif">
                Độc Bản
              </span>
            </h2>

            <p className="text-bakery-cream/85 text-sm sm:text-base leading-relaxed">
              Dù là tiệc cưới sang trọng, thôi nôi ấm cúng hay sự kiện kỷ niệm công ty, đội ngũ nghệ nhân tại Sweetie Cake sẵn sàng hiện thực hóa thiết kế trong mơ của bạn.
            </p>

            {/* Steps grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {steps.map((s) => (
                <div
                  key={s.step}
                  className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-bakery-gold/40 hover:bg-white/10 transition"
                >
                  <span className="font-mono text-xs font-bold text-bakery-gold">
                    {s.step}
                  </span>
                  <h3 className="font-semibold text-sm text-white mt-1">
                    {s.title}
                  </h3>
                  <p className="text-xs text-bakery-cream/80 mt-1 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="pt-4 flex flex-col sm:flex-row items-center gap-4">
              <Link
                href="/custom-cake"
                className="w-full sm:w-auto min-h-[48px] px-8 py-4 rounded-xl bg-bakery-gold text-bakery-chocolate font-bold text-xs uppercase tracking-wider hover:bg-bakery-gold-light active:scale-[0.98] transition shadow-warm flex items-center justify-center gap-2 group"
              >
                <span>Gửi Yêu Cầu Thiết Kế Bánh Ngay</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <span className="text-xs text-bakery-cream/80">
                &bull; Báo giá miễn phí &bull; Hỗ trợ tư vấn Zalo 24/7
              </span>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
