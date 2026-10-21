"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, Trash2, Edit2, Check, X, Cake, Sparkles } from "lucide-react";
import { StorageService } from "@/lib/storage";
import { Product, CategoryId } from "@/lib/types";
import { formatVND } from "@/lib/formatters";
import { CATEGORIES } from "@/data/categories";
import { useToast } from "@/context/ToastContext";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const toast = useToast();

  // Form states for new product
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<CategoryId>("banh-sinh-nhat");
  const [newPrice, setNewPrice] = useState(380000);
  const [newStock, setNewStock] = useState(20);
  const [newDesc, setNewDesc] = useState("");
  const [newImage, setNewImage] = useState("/images/cakes/cake-strawberry-shortcake.jpg");
  const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);

  const handleGenerateAIDesc = async () => {
    if (!newName.trim()) {
      toast.error("Vui lòng nhập tên bánh trước khi sinh mô tả bằng AI!");
      return;
    }

    try {
      setIsGeneratingDesc(true);
      const res = await fetch("/api/ai/admin-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate-description",
          productName: newName.trim(),
          category: CATEGORIES.find((c) => c.id === newCategory)?.name || "Bánh kem tươi",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.data?.description) {
        setNewDesc(data.data.description);
        toast.success("AI đã tạo mô tả hương vị thành công!", newName);
      } else {
        toast.error(data.message || "Không thể tạo mô tả lúc này.");
      }
    } catch {
      toast.error("Lỗi khi kết nối với Trợ lý AI.");
    } finally {
      setIsGeneratingDesc(false);
    }
  };

  const loadProducts = async () => {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data) && data.data.length > 0) {
        setProducts(data.data);
        return;
      }
    } catch {}
    setProducts(StorageService.getProducts());
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleDelete = async (productId: string, productName: string) => {
    if (confirm(`Bạn có chắc muốn xoá sản phẩm "${productName}" không?`)) {
      try {
        const res = await fetch(`/api/products/${productId}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (res.ok && data.success) {
          toast.info(data.message || "Đã xoá bánh khỏi hệ thống", productName);
          loadProducts();
          StorageService.deleteProduct(productId);
          return;
        }
      } catch {}

      StorageService.deleteProduct(productId);
      loadProducts();
      toast.info("Đã xoá bánh khỏi hệ thống", productName);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newPrice) {
      toast.error("Vui lòng điền tên bánh và giá bán!");
      return;
    }

    const slug = newName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const newCakePayload = {
      name: newName.trim(),
      categoryId: newCategory,
      basePrice: Number(newPrice),
      images: [newImage],
      shortDescription: newDesc.trim() || "Bánh kem tươi thủ công cao cấp nướng mỗi ngày.",
      description: newDesc.trim() || "Bánh kem tươi hảo hạng của Sweetie Cake.",
      ingredients: ["Bơ Pháp", "Kem tươi", "Trứng hữu cơ", "Bột mì thượng hạng"],
      allergens: ["Sữa", "Trứng", "Gluten"],
      storageInstructions: "Bảo quản ngăn mát 2°C - 6°C.",
      preparationHours: 2,
      stock: Number(newStock),
      variants: [
        {
          name: "Size 14cm (2-4 người)",
          sizeCm: 14,
          servings: "2-4 người",
          priceDelta: 0,
        },
        {
          name: "Size 18cm (6-8 người)",
          sizeCm: 18,
          servings: "6-8 người",
          priceDelta: 120000,
        },
      ],
    };

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCakePayload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Thêm bánh mới thành công!", newName);
        loadProducts();
        setIsAddModalOpen(false);
        setNewName("");
        setNewPrice(380000);
        setNewDesc("");
        return;
      }
    } catch {}

    const newCake: Product = {
      id: `cake-${Date.now()}`,
      name: newName,
      slug: slug || `cake-${Date.now()}`,
      categoryId: newCategory,
      basePrice: Number(newPrice),
      images: [newImage],
      shortDescription: newDesc || "Bánh kem tươi thủ công cao cấp nướng mỗi ngày.",
      description: newDesc || "Bánh kem tươi hảo hạng của Sweetie Cake.",
      ingredients: ["Bơ Pháp", "Kem tươi", "Trứng hữu cơ", "Bột mì thượng hạng"],
      allergens: ["Sữa", "Trứng", "Gluten"],
      storageInstructions: "Bảo quản ngăn mát 2°C - 6°C.",
      preparationHours: 2,
      rating: 5.0,
      reviewCount: 1,
      stock: Number(newStock),
      variants: [
        {
          id: `var-${Date.now()}-14`,
          name: "Size 14cm (2-4 người)",
          sizeCm: 14,
          servings: "2-4 người",
          priceDelta: 0,
        },
        {
          id: `var-${Date.now()}-18`,
          name: "Size 18cm (6-8 người)",
          sizeCm: 18,
          servings: "6-8 người",
          priceDelta: 120000,
        },
      ],
    };

    StorageService.saveProduct(newCake);
    loadProducts();
    setIsAddModalOpen(false);
    toast.success("Thêm bánh mới thành công!", newName);

    setNewName("");
    setNewPrice(380000);
    setNewDesc("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
            Quản Lý Sản Phẩm Bánh
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Chỉnh sửa giá, cập nhật tồn kho hoặc bổ sung mẫu bánh mới vào thực đơn.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition shadow-warm flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Mẫu Bánh Mới</span>
        </button>
      </div>

      {/* Products Table Card */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-stone-200 text-stone-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-4">Hình Ảnh & Tên Bánh</th>
                <th className="p-4">Danh Mục</th>
                <th className="p-4">Giá Cơ Bản</th>
                <th className="p-4">Tồn Kho (Bánh)</th>
                <th className="p-4">Đánh Giá</th>
                <th className="p-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.map((p) => {
                const cat = CATEGORIES.find((c) => c.id === p.categoryId);
                return (
                  <tr key={p.id} className="hover:bg-stone-50/60 transition">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-stone-100 shrink-0 border">
                          <Image
                            src={p.images[0] || "/images/cakes/hero-cake.jpg"}
                            alt={p.name}
                            fill
                            className="object-cover"
                            sizes="48px"
                          />
                        </div>
                        <div>
                          <Link
                            href={`/products/${p.slug}`}
                            className="font-bold text-stone-900 hover:text-bakery-pink transition"
                          >
                            {p.name}
                          </Link>
                          <p className="text-[11px] text-stone-400">
                            {p.variants.length} biến thể size
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <span className="bg-bakery-cream text-bakery-chocolate px-2.5 py-1 rounded-full text-[11px] font-semibold">
                        {cat?.name || p.categoryId}
                      </span>
                    </td>

                    <td className="p-4 font-bold text-bakery-chocolate">
                      {formatVND(p.basePrice)}
                    </td>

                    <td className="p-4">
                      <span
                        className={`font-semibold ${
                          p.stock < 10 ? "text-rose-600 font-bold" : "text-stone-700"
                        }`}
                      >
                        {p.stock} cái
                      </span>
                      {p.stock < 10 && (
                        <span className="text-[10px] text-rose-500 block">
                          Sắp hết bánh
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-stone-600">
                      ★ {p.rating} ({p.reviewCount})
                    </td>

                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleDelete(p.id, p.name)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        title="Xoá bánh"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-900/50 backdrop-blur-xs"
            onClick={() => setIsAddModalOpen(false)}
          />
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="font-serif font-bold text-lg text-stone-900">
                Thêm Mẫu Bánh Mới Vào Thực Đơn
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Tên bánh kem *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Tiramisu Kahlúa Cổ Điển"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Danh mục bánh
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CategoryId)}
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Giá bán khởi điểm (VND) *
                  </label>
                  <input
                    type="number"
                    required
                    min={50000}
                    step={10000}
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Số lượng bánh trong kho
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newStock}
                    onChange={(e) => setNewStock(Number(e.target.value))}
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Chọn hình ảnh minh hoạ
                  </label>
                  <select
                    value={newImage}
                    onChange={(e) => setNewImage(e.target.value)}
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate bg-white truncate"
                  >
                    <option value="/images/cakes/cake-strawberry-shortcake.jpg">
                      Dâu tây Shortcake
                    </option>
                    <option value="/images/cakes/cake-valrhona-chocolate.jpg">
                      Chocolate Valrhona
                    </option>
                    <option value="/images/cakes/cake-uji-matcha.jpg">
                      Uji Matcha Zen
                    </option>
                    <option value="/images/cakes/cake-mango-passion.jpg">
                      Mango Passion Cheesecake
                    </option>
                    <option value="/images/cakes/cake-korean-bento.jpg">
                      Korean Bento Cake
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-stone-700">
                    Mô tả hương vị
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateAIDesc}
                    disabled={isGeneratingDesc}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-semibold hover:bg-amber-100 transition disabled:opacity-50"
                  >
                    <Sparkles className={`w-3.5 h-3.5 text-amber-600 ${isGeneratingDesc ? "animate-spin" : ""}`} />
                    <span>{isGeneratingDesc ? "Đang viết..." : "✨ AI Viết Mô Tả"}</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  placeholder="Cốt bánh xốp mịn, lớp kem tươi nhập khẩu..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-xs leading-relaxed"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-bakery-chocolate text-white font-semibold hover:bg-bakery-chocolate-light transition shadow-sm"
                >
                  Lưu Sản Phẩm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
