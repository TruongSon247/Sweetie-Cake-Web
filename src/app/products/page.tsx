"use client";

import React, { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  X,
  Cake,
  Filter,
  ArrowUpDown,
  Sparkles,
} from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { CATEGORIES } from "@/data/categories";
import { Product } from "@/lib/types";
import ProductCard from "@/components/products/ProductCard";

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";
  const initialSearch = searchParams.get("search") || "";

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [priceRange, setPriceRange] = useState<string>("all");
  const [specialFilter, setSpecialFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("featured");
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [semanticResults, setSemanticResults] = useState<Record<string, { score: number; reasons: string[] }>>({});
  const [isSemanticSearching, setIsSemanticSearching] = useState(false);
  const [productsList, setProductsList] = useState<Product[]>(PRODUCTS);

  React.useEffect(() => {
    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setProductsList(data.data);
        }
      })
      .catch(() => {});
  }, []);

  // Debounced semantic search
  React.useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSemanticResults({});
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSemanticSearching(true);
        const res = await fetch(`/api/search/semantic?q=${encodeURIComponent(searchQuery.trim())}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          const map: Record<string, { score: number; reasons: string[] }> = {};
          data.data.forEach((item: any) => {
            map[item.id] = { score: item.score, reasons: item.matchedReasons || [] };
          });
          setSemanticResults(map);
        }
      } catch (err) {
        console.error("Semantic search client error:", err);
      } finally {
        setIsSemanticSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter products logic
  const filteredProducts = useMemo(() => {
    return productsList.filter((product) => {
      // Category filter
      if (selectedCategory !== "all" && product.categoryId !== selectedCategory) {
        return false;
      }

      // Search filter (keyword or semantic)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchName = product.name.toLowerCase().includes(query);
        const matchDesc = product.shortDescription.toLowerCase().includes(query);
        const matchIngr = product.ingredients.some((i) =>
          i.toLowerCase().includes(query)
        );
        const matchSemantic = !!semanticResults[product.id];
        if (!matchName && !matchDesc && !matchIngr && !matchSemantic) return false;
      }

      // Price filter
      if (priceRange === "under-300k" && product.basePrice >= 300000) return false;
      if (
        priceRange === "300k-500k" &&
        (product.basePrice < 300000 || product.basePrice > 500000)
      )
        return false;
      if (
        priceRange === "500k-1m" &&
        (product.basePrice < 500000 || product.basePrice > 1000000)
      )
        return false;
      if (priceRange === "above-1m" && product.basePrice <= 1000000) return false;

      // Special tags filter
      if (specialFilter === "bestseller" && !product.isBestSeller) return false;
      if (specialFilter === "new" && !product.isNewArrival) return false;
      if (
        specialFilter === "healthy" &&
        product.categoryId !== "banh-healthy-diet"
      )
        return false;

      return true;
    }).sort((a, b) => {
      // Prioritize semantic score when search active
      const scoreA = semanticResults[a.id]?.score || 0;
      const scoreB = semanticResults[b.id]?.score || 0;
      if (searchQuery.trim() && (scoreA > 0 || scoreB > 0) && sortBy === "featured") {
        return scoreB - scoreA;
      }

      if (sortBy === "price-asc") return a.basePrice - b.basePrice;
      if (sortBy === "price-desc") return b.basePrice - a.basePrice;
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "reviews") return b.reviewCount - a.reviewCount;
      return 0; // Default
    });
  }, [selectedCategory, searchQuery, priceRange, specialFilter, sortBy, semanticResults, productsList]);

  const resetFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setPriceRange("all");
    setSpecialFilter("all");
    setSortBy("featured");
  };

  const hasActiveFilters =
    selectedCategory !== "all" ||
    searchQuery !== "" ||
    priceRange !== "all" ||
    specialFilter !== "all";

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
            Thực Đơn Bánh
          </span>
          {selectedCategory !== "all" && (
            <>
              <span>/</span>
              <span className="text-bakery-pink font-semibold">
                {CATEGORIES.find((c) => c.slug === selectedCategory)?.name ||
                  selectedCategory}
              </span>
            </>
          )}
        </nav>

        {/* Page Title & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-bakery-chocolate">
              Thực Đơn Bánh Kem Cao Cấp
            </h1>
            <p className="text-stone-500 text-xs sm:text-sm mt-1">
              Thưởng thức những tác phẩm bánh tươi nướng mỗi ngày theo đơn đặt
            </p>
          </div>

          {/* Search Box */}
          <div className="w-full md:w-80">
            <div className="relative">
              <input
                type="text"
                placeholder="Tìm kiếm: 'ít ngọt', 'trẻ em', 'matcha'..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-stone-200 rounded-xl px-4 py-2.5 pl-10 pr-10 text-xs sm:text-sm outline-none focus:border-bakery-chocolate shadow-xs transition"
              />
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              {isSemanticSearching ? (
                <Sparkles className="w-4 h-4 text-bakery-gold absolute right-3 top-1/2 -translate-y-1/2 animate-spin" />
              ) : searchQuery ? (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  aria-label="Xoá từ khoá tìm kiếm"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : null}
            </div>
            {Object.keys(semanticResults).length > 0 && searchQuery && (
              <p className="text-[11px] text-amber-700 flex items-center gap-1 mt-1 font-medium">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Đã tối ưu kết quả bằng AI ngữ nghĩa
              </p>
            )}
          </div>
        </div>

        {/* Layout: Sidebar + Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Filters Sidebar */}
          <aside className="hidden lg:block space-y-6">
            <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <span className="font-serif font-bold text-sm text-stone-900 flex items-center gap-1.5">
                  <Filter className="w-4 h-4 text-bakery-chocolate" />
                  Bộ Lọc Sản Phẩm
                </span>
                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="text-[11px] text-rose-600 hover:underline font-semibold"
                  >
                    Xoá tất cả
                  </button>
                )}
              </div>

              {/* Categories */}
              <div>
                <h4 className="font-semibold text-xs text-stone-700 uppercase tracking-wider mb-2.5">
                  Danh Mục
                </h4>
                <div className="space-y-1">
                  <button
                    onClick={() => setSelectedCategory("all")}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition ${
                      selectedCategory === "all"
                        ? "bg-bakery-cream text-bakery-chocolate font-bold"
                        : "text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    <span>Tất Cả Bánh</span>
                    <span className="text-[10px] text-stone-400">
                      {PRODUCTS.length}
                    </span>
                  </button>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.slug)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition ${
                        selectedCategory === cat.slug
                          ? "bg-bakery-cream text-bakery-chocolate font-bold"
                          : "text-stone-600 hover:bg-stone-50"
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-[10px] text-stone-400">
                        {
                          PRODUCTS.filter((p) => p.categoryId === cat.id)
                            .length
                        }
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="pt-4 border-t border-stone-100">
                <h4 className="font-semibold text-xs text-stone-700 uppercase tracking-wider mb-2.5">
                  Mức Giá
                </h4>
                <div className="space-y-1">
                  {[
                    { id: "all", label: "Tất cả mức giá" },
                    { id: "under-300k", label: "Dưới 300.000 ₫" },
                    { id: "300k-500k", label: "300.000 ₫ - 500.000 ₫" },
                    { id: "500k-1m", label: "500.000 ₫ - 1.000.000 ₫" },
                    { id: "above-1m", label: "Trên 1.000.000 ₫" },
                  ].map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs text-stone-600 hover:bg-stone-50 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="priceRange"
                        checked={priceRange === p.id}
                        onChange={() => setPriceRange(p.id)}
                        className="text-bakery-chocolate focus:ring-bakery-chocolate"
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Special dietary/tags */}
              <div className="pt-4 border-t border-stone-100">
                <h4 className="font-semibold text-xs text-stone-700 uppercase tracking-wider mb-2.5">
                  Đặc Điểm Bánh
                </h4>
                <div className="space-y-1">
                  {[
                    { id: "all", label: "Tất cả" },
                    { id: "bestseller", label: "Bán chạy nhất (Best Seller)" },
                    { id: "new", label: "Mẫu mới ra mắt" },
                    { id: "healthy", label: "Healthy & Giảm đường" },
                  ].map((s) => (
                    <label
                      key={s.id}
                      className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs text-stone-600 hover:bg-stone-50 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="specialFilter"
                        checked={specialFilter === s.id}
                        onChange={() => setSpecialFilter(s.id)}
                        className="text-bakery-chocolate focus:ring-bakery-chocolate"
                      />
                      <span>{s.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Product Grid Area */}
          <main className="lg:col-span-3 space-y-6">
            {/* Control Bar (Mobile filter toggle + Sort + Results count) */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-stone-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsMobileFilterOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 bg-bakery-cream text-bakery-chocolate rounded-xl text-xs font-semibold"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Bộ Lọc ({hasActiveFilters ? "Đang lọc" : "Tất cả"})
                </button>
                <span className="text-xs text-stone-500 font-medium">
                  Tìm thấy{" "}
                  <strong className="text-stone-900 font-bold">
                    {filteredProducts.length}
                  </strong>{" "}
                  mẫu bánh
                </span>
              </div>

              {/* Sort By Dropdown */}
              <div className="flex items-center gap-2 text-xs">
                <span className="text-stone-500 hidden sm:inline">Sắp xếp:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-bakery-paper border border-stone-200 rounded-xl px-3 py-1.5 text-xs text-stone-800 outline-none focus:border-bakery-chocolate cursor-pointer"
                >
                  <option value="featured">Nổi bật nhất</option>
                  <option value="price-asc">Giá: Thấp đến cao</option>
                  <option value="price-desc">Giá: Cao đến thấp</option>
                  <option value="rating">Đánh giá cao nhất</option>
                  <option value="reviews">Nhiều đánh giá nhất</option>
                </select>
              </div>
            </div>

            {/* Active Filter Chips */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-stone-500 text-[11px]">Đang lọc:</span>
                {selectedCategory !== "all" && (
                  <span className="inline-flex items-center gap-1 bg-bakery-cream text-bakery-chocolate px-2.5 py-1 rounded-full font-medium">
                    {CATEGORIES.find((c) => c.slug === selectedCategory)?.name}
                    <button
                      onClick={() => setSelectedCategory("all")}
                      className="hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {searchQuery && (
                  <span className="inline-flex items-center gap-1 bg-bakery-cream text-bakery-chocolate px-2.5 py-1 rounded-full font-medium">
                    &ldquo;{searchQuery}&rdquo;
                    <button
                      onClick={() => setSearchQuery("")}
                      className="hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {priceRange !== "all" && (
                  <span className="inline-flex items-center gap-1 bg-bakery-cream text-bakery-chocolate px-2.5 py-1 rounded-full font-medium">
                    Giá: {priceRange}
                    <button
                      onClick={() => setPriceRange("all")}
                      className="hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                <button
                  onClick={resetFilters}
                  className="text-xs text-rose-600 hover:underline font-semibold ml-2"
                >
                  Xoá lọc
                </button>
              </div>
            )}

            {/* Products Grid */}
            {filteredProducts.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-stone-200 space-y-4">
                <div className="w-16 h-16 rounded-full bg-bakery-cream flex items-center justify-center text-bakery-chocolate mx-auto">
                  <Cake className="w-8 h-8 opacity-40" />
                </div>
                <h3 className="font-serif text-lg font-bold text-stone-800">
                  Không tìm thấy mẫu bánh phù hợp
                </h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  Bạn có thể thử tìm với từ khoá khác hoặc đặt làm bánh theo mẫu riêng độc bản cùng nghệ nhân Sweetie Cake!
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    onClick={resetFilters}
                    className="px-5 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50"
                  >
                    Xem tất cả bánh
                  </button>
                  <Link
                    href="/custom-cake"
                    className="px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light"
                  >
                    Đặt bánh theo mẫu
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    matchedReasons={semanticResults[product.id]?.reasons}
                  />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsMobileFilterOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full p-6 overflow-y-auto space-y-6 shadow-2xl flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                <h3 className="font-serif font-bold text-base text-stone-900">
                  Bộ Lọc Sản Phẩm
                </h3>
                <button
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="p-1 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Categories */}
              <div>
                <h4 className="font-semibold text-xs text-stone-700 uppercase tracking-wider mb-2">
                  Danh Mục
                </h4>
                <div className="space-y-1">
                  <button
                    onClick={() => {
                      setSelectedCategory("all");
                      setIsMobileFilterOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium ${
                      selectedCategory === "all"
                        ? "bg-bakery-cream text-bakery-chocolate font-bold"
                        : "text-stone-600"
                    }`}
                  >
                    Tất Cả Bánh
                  </button>
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setSelectedCategory(c.slug);
                        setIsMobileFilterOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium ${
                        selectedCategory === c.slug
                          ? "bg-bakery-cream text-bakery-chocolate font-bold"
                          : "text-stone-600"
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsMobileFilterOpen(false)}
              className="w-full py-3 bg-bakery-chocolate text-white rounded-xl text-xs font-bold"
            >
              Áp Dụng Bộ Lọc
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-stone-500">
          Đang tải danh sách bánh...
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
