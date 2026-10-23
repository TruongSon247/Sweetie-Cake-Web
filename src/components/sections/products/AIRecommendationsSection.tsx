"use client";

import React, { useState, useEffect } from "react";
import { Sparkles, Heart, Flame, Compass, RefreshCw, ChefHat } from "lucide-react";
import ProductCard from "@/components/products/ProductCard";
import { Product } from "@/lib/types";

interface RecommendationItem {
  product: Product;
  similarityScore: number;
  reason: string;
  badge?: string;
}

interface AIRecommendationsSectionProps {
  currentProductId: string;
  currentProductName: string;
}

export default function AIRecommendationsSection({
  currentProductId,
  currentProductName,
}: AIRecommendationsSectionProps) {
  const [activeTab, setActiveTab] = useState<"similar" | "pairing" | "personalized">("similar");
  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Track recently viewed products in localStorage
  useEffect(() => {
    if (!currentProductId) return;
    try {
      const stored = localStorage.getItem("sweetie_recently_viewed");
      let list: string[] = stored ? JSON.parse(stored) : [];
      list = [currentProductId, ...list.filter((id) => id !== currentProductId)].slice(0, 8);
      localStorage.setItem("sweetie_recently_viewed", JSON.stringify(list));
    } catch {}
  }, [currentProductId]);

  const fetchRecommendations = React.useCallback(
    async (tab: "similar" | "pairing" | "personalized") => {
      setLoading(true);
      try {
        let url = `/api/recommendations?type=${tab}&productId=${encodeURIComponent(currentProductId)}`;
        if (tab === "personalized") {
          let viewedIds: string[] = [];
          try {
            const stored = localStorage.getItem("sweetie_recently_viewed");
            if (stored) viewedIds = JSON.parse(stored);
          } catch {}
          url = `/api/recommendations?type=personalized&viewedIds=${encodeURIComponent(viewedIds.join(","))}`;
        }

        const res = await fetch(url);
        const data = await res.json();
        if (res.ok && data.success && Array.isArray(data.data)) {
          setItems(data.data);
        } else {
          setItems([]);
        }
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [currentProductId]
  );

  useEffect(() => {
    fetchRecommendations(activeTab);
  }, [activeTab, fetchRecommendations]);

  return (
    <section className="mt-16 sm:mt-20 pt-10 border-t border-stone-200/80">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bakery-pink/10 text-bakery-chocolate text-xs font-semibold mb-2">
            <ChefHat className="w-3.5 h-3.5 text-bakery-chocolate" />
            <span>AI Sommelier &amp; Bakery Recommendation</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
            Gợi Ý Từ Bếp Trưởng Sweetie
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 mt-1 max-w-xl">
            Được tính toán bởi thuật toán Vector tương đồng hương vị và cẩm nang phối vị chuẩn ẩm thực Pháp.
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-1.5 p-1 bg-stone-200/70 rounded-2xl shrink-0">
          <button
            onClick={() => setActiveTab("similar")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeTab === "similar"
                ? "bg-white text-bakery-chocolate shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Vị Tương Đồng</span>
          </button>

          <button
            onClick={() => setActiveTab("pairing")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeTab === "pairing"
                ? "bg-white text-bakery-chocolate shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Phối Hợp Tiệc (Pairing)</span>
          </button>

          <button
            onClick={() => setActiveTab("personalized")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeTab === "personalized"
                ? "bg-white text-bakery-chocolate shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-rose-500" />
            <span>Dành Cho Bạn</span>
          </button>
        </div>
      </div>

      {/* Grid of Recommended Products */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl p-4 border border-stone-100 animate-pulse space-y-3 h-80"
            >
              <div className="w-full h-44 bg-stone-100 rounded-xl" />
              <div className="h-4 bg-stone-100 rounded-md w-3/4" />
              <div className="h-3 bg-stone-100 rounded-md w-1/2" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-3xl border border-stone-200/60 p-8">
          <p className="text-sm text-stone-500">Đang cập nhật các mẫu bánh gợi ý...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div key={item.product.id} className="relative flex flex-col">
              {/* AI Badge Ribbon */}
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-bakery-cream text-bakery-chocolate font-bold border border-bakery-gold/20 shadow-2xs">
                  <Sparkles className="w-3 h-3 text-bakery-gold" />
                  <span>{item.badge || `${item.similarityScore}% Phù Hợp`}</span>
                </span>
                <span className="text-stone-400 font-mono text-[10px]">
                  Match {item.similarityScore}%
                </span>
              </div>

              {/* Product Card */}
              <div className="flex-1">
                <ProductCard product={item.product} matchedReasons={[item.reason]} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
