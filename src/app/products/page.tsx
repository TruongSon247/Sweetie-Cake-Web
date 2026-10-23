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
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";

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
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsList, setProductsList] = useState<Product[]>(PRODUCTS);

  React.useEffect(() => {
    setIsLoadingProducts(true);
    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setProductsList(data.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        setIsLoadingProducts(false);
      });
  }, []);

  // Lock background scroll & close mobile filter drawer on Escape, with guaranteed cleanup
  React.useEffect(() => {
    if (!isMobileFilterOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileFilterOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileFilterOpen]);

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
                aria-label="Tìm kiếm bánh kem"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] bg-white border border-stone-200 rounded-xl px-4 py-2.5 pl-10 pr-10 text-xs sm:text-sm outline-hidden focus:border-bakery-chocolate shadow-xs transition"
              />
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              {isSemanticSearching ? (
                <Sparkles className="w-4 h-4 text-bakery-gold absolute right-3 top-1/2 -translate-y-1/2 animate-spin" />
              ) : searchQuery ? (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition"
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
                  type="button"
                  onClick={() => setIsMobileFilterOpen(true)}
                  aria-expanded={isMobileFilterOpen}
                  aria-label="Mở bộ lọc sản phẩm"
                  className="lg:hidden min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-bakery-cream text-bakery-chocolate rounded-xl text-xs font-semibold hover:bg-bakery-beige/80 transition active:scale-[0.98]"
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
                  aria-label="Sắp xếp danh sách bánh"
                  className="min-h-[44px] bg-bakery-paper border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-800 outline-hidden focus:border-bakery-chocolate cursor-pointer transition"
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
                  <span className="inline-flex items-center gap-1 bg-bakery-cream text-bakery-chocolate pl-3 pr-1.5 py-1 rounded-full font-medium min-h-[36px]">
                    <span>{CATEGORIES.find((c) => c.slug === selectedCategory)?.name}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("all")}
                      aria-label="Xoá bộ lọc danh mục"
                      className="w-7 h-7 inline-flex items-center justify-center rounded-full hover:bg-bakery-chocolate/10 hover:text-rose-600 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
                {searchQuery && (
                  <span className="inline-flex items-center gap-1 bg-bakery-cream text-bakery-chocolate pl-3 pr-1.5 py-1 rounded-full font-medium min-h-[36px]">
                    <span>&ldquo;{searchQuery}&rdquo;</span>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Xoá bộ lọc từ khoá"
                      className="w-7 h-7 inline-flex items-center justify-center rounded-full hover:bg-bakery-chocolate/10 hover:text-rose-600 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
                {priceRange !== "all" && (
                  <span className="inline-flex items-center gap-1 bg-bakery-cream text-bakery-chocolate pl-3 pr-1.5 py-1 rounded-full font-medium min-h-[36px]">
                    <span>Giá: {priceRange}</span>
                    <button
                      type="button"
                      onClick={() => setPriceRange("all")}
                      aria-label="Xoá bộ lọc mức giá"
                      className="w-7 h-7 inline-flex items-center justify-center rounded-full hover:bg-bakery-chocolate/10 hover:text-rose-600 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
                {specialFilter !== "all" && (
                  <span className="inline-flex items-center gap-1 bg-bakery-cream text-bakery-chocolate pl-3 pr-1.5 py-1 rounded-full font-medium min-h-[36px]">
                    <span>Đặc điểm: {specialFilter}</span>
                    <button
                      type="button"
                      onClick={() => setSpecialFilter("all")}
                      aria-label="Xoá bộ lọc đặc điểm"
                      className="w-7 h-7 inline-flex items-center justify-center rounded-full hover:bg-bakery-chocolate/10 hover:text-rose-600 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[36px] px-2 text-xs text-rose-600 hover:underline font-semibold ml-1"
                >
                  Xoá lọc
                </button>
              </div>
            )}

            {/* Products Grid */}
            {isLoadingProducts ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <ProductCardSkeleton key={idx} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <EmptyState
                icon={<Cake className="w-8 h-8 text-bakery-chocolate/60" />}
                title="Không tìm thấy mẫu bánh phù hợp"
                description="Bạn có thể thử tìm với từ khoá khác hoặc đặt làm bánh theo mẫu riêng độc bản cùng nghệ nhân Sweetie Cake!"
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50 transition active:scale-[0.98]"
                    >
                      Xem tất cả bánh
                    </button>
                    <Link
                      href="/custom-cake"
                      className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition active:scale-[0.98]"
                    >
                      Đặt bánh theo mẫu
                    </Link>
                  </div>
                }
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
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
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Bộ lọc sản phẩm"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setIsMobileFilterOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full p-6 overflow-y-auto space-y-6 shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-300">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                <h3 className="font-serif font-bold text-base text-stone-900">
                  Bộ Lọc Sản Phẩm
                </h3>
                <button
                  type="button"
                  onClick={() => setIsMobileFilterOpen(false)}
                  aria-label="Đóng bộ lọc"
                  className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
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
                    type="button"
                    onClick={() => {
                      setSelectedCategory("all");
                      setIsMobileFilterOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium min-h-[40px] ${
                      selectedCategory === "all"
                        ? "bg-bakery-cream text-bakery-chocolate font-bold"
                        : "text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    Tất Cả Bánh
                  </button>
                  {CATEGORIES.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => {
                        setSelectedCategory(c.slug);
                        setIsMobileFilterOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium min-h-[40px] ${
                        selectedCategory === c.slug
                          ? "bg-bakery-cream text-bakery-chocolate font-bold"
                          : "text-stone-600 hover:bg-stone-50"
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(false)}
              className="w-full min-h-[44px] py-3 bg-bakery-chocolate text-white rounded-xl text-xs font-bold hover:bg-bakery-chocolate-light transition active:scale-[0.98]"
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
        <div className="min-h-screen bg-bakery-paper py-8 sm:py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
