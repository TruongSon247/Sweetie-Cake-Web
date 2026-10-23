"use client";

import React from "react";
import Link from "next/link";
import {
  Cake,
  Heart,
  Sparkles,
  Leaf,
  Gift,
  PartyPopper,
  ArrowRight,
} from "lucide-react";
import { CATEGORIES } from "@/data/categories";
import Reveal from "@/components/ui/Reveal";

const ICON_MAP: Record<string, React.ReactNode> = {
  Cake: <Cake className="w-6 h-6" />,
  Heart: <Heart className="w-6 h-6" />,
  Sparkles: <Sparkles className="w-6 h-6" />,
  Leaf: <Leaf className="w-6 h-6" />,
  Gift: <Gift className="w-6 h-6" />,
  PartyPopper: <PartyPopper className="w-6 h-6" />,
};

export default function CategoryGrid() {
  return (
    <section className="py-16 bg-white border-y border-stone-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <span className="text-bakery-pink text-xs font-bold uppercase tracking-widest block mb-1">
                Khám Phá Hương Vị
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-bakery-chocolate">
                Danh Mục Bánh Nổi Bật
              </h2>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-bakery-chocolate hover:text-bakery-pink transition group py-1"
            >
              <span>Xem tất cả bộ sưu tập</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Categories Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {CATEGORIES.map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${category.slug}`}
                className="group p-5 rounded-2xl bg-bakery-paper border border-stone-200/70 hover:border-bakery-pink/50 hover:bg-white hover:-translate-y-1 active:scale-[0.98] transition-all duration-300 ease-out hover:shadow-warm flex flex-col items-center text-center justify-between"
              >
                <div className="w-14 h-14 rounded-2xl bg-white group-hover:bg-bakery-pink-light/60 flex items-center justify-center text-bakery-chocolate group-hover:text-bakery-pink transition-colors shadow-xs mb-3">
                  {ICON_MAP[category.iconName] || <Cake className="w-6 h-6" />}
                </div>

                <div>
                  <h3 className="font-semibold text-xs sm:text-sm text-stone-900 group-hover:text-bakery-pink transition-colors">
                    {category.name}
                  </h3>
                  <span className="text-xs text-bakery-muted mt-1 block">
                    {category.itemCount} mẫu bánh
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
