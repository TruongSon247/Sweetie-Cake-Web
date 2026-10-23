"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import { Product } from "@/lib/types";
import ProductCard from "@/components/products/ProductCard";
import Reveal from "@/components/ui/Reveal";

interface FeaturedProductsProps {
  products: Product[];
}

export default function FeaturedProducts({ products }: FeaturedProductsProps) {
  const [activeTab, setActiveTab] = useState<
    "all" | "bestseller" | "mousse" | "birthday"
  >("all");

  const filteredProducts = products.filter((p) => {
    if (activeTab === "bestseller") return p.isBestSeller;
    if (activeTab === "mousse") return p.categoryId === "banh-mousse-entremet";
    if (activeTab === "birthday") return p.categoryId === "banh-sinh-nhat";
    return true;
  });

  return (
    <section className="py-16 lg:py-20 bg-bakery-paper">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header wrapped in Reveal; Product Grid kept outside Reveal for E2E selector stability */}
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-bakery-pink text-xs font-bold uppercase tracking-widest mb-1">
                <Flame className="w-4 h-4 text-bakery-pink" />
                <span>Được Yêu Thích Nhất</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-bakery-chocolate">
                Bánh Bán Chạy & Mới Nhất
              </h2>
            </div>

            {/* Filter Tabs */}
            <div
              role="tablist"
              aria-label="Lọc bánh nổi bật"
              className="flex flex-wrap gap-1.5 bg-stone-200/60 p-1.5 rounded-2xl self-start md:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "all"}
                onClick={() => setActiveTab("all")}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition active:scale-[0.98] ${
                  activeTab === "all"
                    ? "bg-white text-bakery-chocolate shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Tất Cả
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "bestseller"}
                onClick={() => setActiveTab("bestseller")}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition active:scale-[0.98] ${
                  activeTab === "bestseller"
                    ? "bg-white text-bakery-chocolate shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Bán Chạy Nhất
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "birthday"}
                onClick={() => setActiveTab("birthday")}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition active:scale-[0.98] ${
                  activeTab === "birthday"
                    ? "bg-white text-bakery-chocolate shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Bánh Sinh Nhật
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "mousse"}
                onClick={() => setActiveTab("mousse")}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition active:scale-[0.98] ${
                  activeTab === "mousse"
                    ? "bg-white text-bakery-chocolate shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Mousse Tráng Gương
              </button>
            </div>
          </div>
        </Reveal>

        {/* Product Grid (kept outside Reveal so a[href^='/products/'] are always immediately actionable) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6 sm:gap-8">
          {filteredProducts.slice(0, 6).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* View all button */}
        <div className="mt-12 text-center">
          <Link
            href="/products"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-bakery-chocolate text-white text-xs font-bold hover:bg-bakery-chocolate-light active:scale-[0.98] transition shadow-warm group"
          >
            <span>Xem Toàn Bộ Thực Đơn {products.length}+ Mẫu Bánh</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}
