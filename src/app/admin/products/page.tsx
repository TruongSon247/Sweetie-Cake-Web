"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, Trash2, Edit2, Check, X, Cake, Sparkles, Upload, Camera, ImageIcon } from "lucide-react";
import { StorageService } from "@/lib/storage";
import { Product, CategoryId } from "@/lib/types";
import { formatVND, slugifyVietnamese } from "@/lib/formatters";
import { CATEGORIES } from "@/data/categories";
import { useToast } from "@/context/ToastContext";

const PRESET_IMAGES = [
  { label: "Dâu tây Shortcake", url: "/images/cakes/cake-strawberry-shortcake.jpg" },
  { label: "Chocolate Valrhona", url: "/images/cakes/cake-valrhona-chocolate.jpg" },
  { label: "Uji Matcha Zen", url: "/images/cakes/cake-uji-matcha.jpg" },
  { label: "Mango Passion Cheesecake", url: "/images/cakes/cake-mango-passion.jpg" },
  { label: "Korean Bento Cake", url: "/images/cakes/cake-korean-bento.jpg" },
  { label: "Hero Signature Cake", url: "/images/cakes/hero-cake.jpg" },
];

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const toast = useToast();

  // Form states
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<CategoryId>("banh-sinh-nhat");
  const [newPrice, setNewPrice] = useState(380000);
  const [newStock, setNewStock] = useState(20);
  const [newDesc, setNewDesc] = useState("");
  const [newImage, setNewImage] = useState("/images/cakes/cake-strawberry-shortcake.jpg");
  const [newBadge, setNewBadge] = useState("");
  const [newBadgePosition, setNewBadgePosition] = useState<"left" | "right">("left");
  const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isRealPhoto = newImage.startsWith("/uploads/");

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

  const handleUploadRealPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingImage(true);
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/products/upload-image", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success && data.data?.url) {
        setNewImage(data.data.url);
        toast.success("Đã tải ảnh chụp thật của bánh thành công!");
      } else {
        toast.error(data.message || "Tải ảnh thất bại.");
      }
    } catch {
      toast.error("Lỗi khi kết nối đến máy chủ tải ảnh.");
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "archived">("all");

  const loadProducts = async () => {
    try {
      const res = await fetch("/api/products?includeArchived=true");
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

  const handleRestore = async (productId: string, productName: string) => {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isActive: true, stock: 10 }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Đã khôi phục sản phẩm thành công!", productName);
        await loadProducts();
      } else {
        toast.error(data.message || "Không thể khôi phục sản phẩm lúc này.");
      }
    } catch {
      toast.error("Lỗi kết nối khi khôi phục sản phẩm.");
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setNewName("");
    setNewCategory("banh-sinh-nhat");
    setNewPrice(380000);
    setNewStock(20);
    setNewDesc("");
    setNewImage("/images/cakes/cake-strawberry-shortcake.jpg");
    setNewBadge("");
    setNewBadgePosition("left");
    setIsModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setNewName(p.name);
    setNewCategory(p.categoryId as CategoryId);
    setNewPrice(p.basePrice);
    setNewStock(p.stock);
    setNewDesc(p.description || p.shortDescription || "");
    setNewImage(p.images[0] || "/images/cakes/cake-strawberry-shortcake.jpg");
    setNewBadge(p.badge || "");
    setNewBadgePosition(p.badgePosition || "left");
    setIsModalOpen(true);
  };

  const handleDelete = async (productId: string, productName: string) => {
    if (confirm(`Bạn có chắc muốn chuyển sản phẩm "${productName}" vào danh sách ngừng kinh doanh không?`)) {
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
        });
        const data = await res.json();
        if (res.ok && data.success) {
          toast.info(data.message || "Đã chuyển sản phẩm vào danh sách ngừng bán", productName);
          await loadProducts();
          return;
        } else {
          toast.error(data.message || "Không thể xoá sản phẩm lúc này.");
        }
      } catch {
        toast.error("Lỗi kết nối máy chủ khi xoá sản phẩm.");
      }
    }
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newPrice) {
      toast.error("Vui lòng điền tên bánh và giá bán!");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingProduct) {
        // UPDATE EXISTING PRODUCT
        const res = await fetch(`/api/products/${editingProduct.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: newName.trim(),
            categoryId: newCategory,
            basePrice: Number(newPrice),
            stock: Number(newStock),
            description: newDesc.trim() || editingProduct.description,
            shortDescription: newDesc.trim() || editingProduct.shortDescription,
            images: [newImage],
            badge: newBadge.trim() || null,
            badgePosition: newBadgePosition,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success) {
          toast.success("Cập nhật bánh thành công!", newName);
          await loadProducts();
          setIsModalOpen(false);
          return;
        } else {
          toast.error(data.message || "Không thể cập nhật lúc này.");
          return;
        }
      }

      // CREATE NEW PRODUCT
      const newCakePayload = {
        name: newName.trim(),
        categoryId: newCategory,
        basePrice: Number(newPrice),
        images: [newImage],
        badge: newBadge.trim() || null,
        badgePosition: newBadgePosition,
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

      const res = await fetch("/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newCakePayload),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        toast.success("Thêm bánh mới thành công!", newName);
        await loadProducts();
        setIsModalOpen(false);
        return;
      } else {
        toast.error(data.message || "Không thể tạo bánh mới lúc này. Vui lòng kiểm tra lại thông tin.");
        return;
      }
    } catch {
      toast.error("Lỗi kết nối khi gửi yêu cầu lưu sản phẩm. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
            Quản Lý Sản Phẩm Bánh
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Chỉnh sửa giá, cập nhật tồn kho, thay ảnh chụp thực tế hoặc bổ sung mẫu bánh mới.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition shadow-warm flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Mẫu Bánh Mới</span>
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setStatusFilter("all")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            statusFilter === "all"
              ? "bg-bakery-chocolate text-white shadow-xs"
              : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
          }`}
        >
          Tất cả ({products.length})
        </button>
        <button
          onClick={() => setStatusFilter("active")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            statusFilter === "active"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
          }`}
        >
          Đang bán ({products.filter((p) => p.isActive !== false).length})
        </button>
        <button
          onClick={() => setStatusFilter("archived")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            statusFilter === "archived"
              ? "bg-rose-600 text-white shadow-xs"
              : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
          }`}
        >
          Đã ngừng bán ({products.filter((p) => p.isActive === false).length})
        </button>
      </div>

      {/* Products Table Card */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-bakery-paper border-b border-stone-200 text-stone-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-4">Hình Ảnh & Tên Bánh</th>
                <th className="p-4">Trạng Thái</th>
                <th className="p-4">Loại Ảnh</th>
                <th className="p-4">Danh Mục</th>
                <th className="p-4">Giá Cơ Bản</th>
                <th className="p-4">Tồn Kho (Bánh)</th>
                <th className="p-4">Đánh Giá</th>
                <th className="p-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products
                .filter((p) => {
                  if (statusFilter === "active") return p.isActive !== false;
                  if (statusFilter === "archived") return p.isActive === false;
                  return true;
                })
                .map((p) => {
                  const cat = CATEGORIES.find((c) => c.id === p.categoryId);
                  const isItemRealPhoto = p.images[0]?.startsWith("/uploads/");
                  const isActive = p.isActive !== false;
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-stone-50/60 transition ${
                        !isActive ? "bg-stone-50/40 opacity-75" : ""
                      }`}
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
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
                              className={`font-bold transition ${
                                isActive
                                  ? "text-stone-900 hover:text-bakery-pink"
                                  : "text-stone-500 line-through"
                              }`}
                            >
                              {p.name}
                            </Link>
                            <p className="text-[11px] text-stone-400">
                              {p.variants?.length || 1} biến thể size
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Đang bán</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            <X className="w-3 h-3 text-rose-600" />
                            <span>Đã ngừng bán</span>
                          </span>
                        )}
                      </td>

                      <td className="p-4">
                        {isItemRealPhoto ? (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            <Camera className="w-3 h-3 text-amber-600" />
                            <span>Ảnh thật tại tiệm</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-600 text-[10px] font-medium px-2 py-0.5 rounded-full">
                            <ImageIcon className="w-3 h-3 text-stone-400" />
                            <span>Ảnh minh họa</span>
                          </span>
                        )}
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
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 rounded-lg text-stone-500 hover:text-bakery-chocolate hover:bg-stone-100 transition cursor-pointer"
                            title="Chỉnh sửa bánh & ảnh thực tế"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {!isActive ? (
                            <button
                              onClick={() => handleRestore(p.id, p.name)}
                              className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                              title="Khôi phục kinh doanh bánh này"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleDelete(p.id, p.name)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              title="Ngừng bán bánh này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-900/50 backdrop-blur-xs"
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative w-full max-w-xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h3 className="font-serif font-bold text-lg text-stone-900">
                  {editingProduct ? "Chỉnh Sửa Thông Tin & Ảnh Bánh" : "Thêm Mẫu Bánh Mới Vào Thực Đơn"}
                </h3>
                <p className="text-[11px] text-stone-500">
                  {editingProduct ? `Cập nhật thông số cho #${editingProduct.id}` : "Nhập thông tin và tải ảnh chụp thực tế tại tiệm."}
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Tên sản phẩm bánh *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Strawberry Chantilly Crown, Valrhona Mousse..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-xs"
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
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Số lượng bánh tồn trong kho
                </label>
                <input
                  type="number"
                  min={0}
                  value={newStock}
                  onChange={(e) => setNewStock(Number(e.target.value))}
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-xs"
                />
              </div>

              {/* Real Photo Upload & Selection Section */}
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-stone-800 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-bakery-chocolate" />
                    <span>Hình ảnh sản phẩm bánh</span>
                  </label>
                  {isRealPhoto && (
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                      📸 Ảnh thật tại tiệm
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-center">
                  {/* Image Preview */}
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-white border-2 border-stone-200 shrink-0 shadow-xs">
                    <Image
                      src={newImage}
                      alt="Xem trước ảnh bánh"
                      fill
                      className="object-cover"
                    />
                    {isUploadingImage && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-[10px] font-medium backdrop-blur-2xs">
                        Đang tải...
                      </div>
                    )}
                  </div>

                  {/* Upload Controls */}
                  <div className="flex-1 space-y-2 w-full">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadRealPhoto}
                      className="hidden"
                      id="real-cake-file-upload"
                    />

                    <label
                      htmlFor="real-cake-file-upload"
                      className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition cursor-pointer shadow-xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingImage ? "Đang xử lý ảnh..." : "Tải ảnh chụp thực tế từ máy / điện thoại"}</span>
                    </label>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-stone-400 shrink-0">Hoặc chọn ảnh mẫu:</span>
                      <select
                        value={PRESET_IMAGES.some((p) => p.url === newImage) ? newImage : ""}
                        onChange={(e) => {
                          if (e.target.value) setNewImage(e.target.value);
                        }}
                        className="flex-1 border border-stone-200 rounded-lg p-1.5 outline-none focus:border-bakery-chocolate bg-white text-[11px] truncate"
                      >
                        <option value="" disabled>
                          -- Danh sách ảnh mẫu có sẵn --
                        </option>
                        {PRESET_IMAGES.map((preset) => (
                          <option key={preset.url} value={preset.url}>
                            {preset.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Badge Customization */}
              <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-stone-800 flex items-center gap-1.5">
                    <span>🏷️ Nhãn / Huy hiệu sản phẩm (Badge)</span>
                  </label>
                  <span className="text-[10px] text-stone-500">Tùy biến nhãn hiển thị trên ảnh bánh</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="VD: Bánh mới nướng, Ảnh thật, Bán chạy, Hot... (để trống nếu không gắn)"
                      value={newBadge}
                      onChange={(e) => setNewBadge(e.target.value)}
                      className="w-full border border-stone-200 rounded-xl p-2.5 outline-none focus:border-bakery-chocolate bg-white text-xs"
                    />
                  </div>
                  <div>
                    <select
                      value={newBadgePosition}
                      onChange={(e) => setNewBadgePosition(e.target.value as "left" | "right")}
                      className="w-full border border-stone-200 rounded-xl p-2.5 outline-none focus:border-bakery-chocolate bg-white text-xs"
                    >
                      <option value="left">Góc trên bên trái</option>
                      <option value="right">Góc trên bên phải</option>
                    </select>
                  </div>
                </div>

                {newBadge.trim() && (
                  <div className="flex items-center gap-2 pt-1 text-[11px] text-stone-600">
                    <span className="text-stone-400">Xem trước nhãn:</span>
                    <span className="bg-amber-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                      {newBadge.trim()}
                    </span>
                    <span className="text-stone-400">({newBadgePosition === "right" ? "hiện góc phải" : "hiện góc trái"})</span>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-stone-700">
                    Mô tả hương vị & nguyên liệu
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateAIDesc}
                    disabled={isGeneratingDesc}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-semibold hover:bg-amber-100 transition disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className={`w-3.5 h-3.5 text-amber-600 ${isGeneratingDesc ? "animate-spin" : ""}`} />
                    <span>{isGeneratingDesc ? "Đang viết..." : "✨ AI Viết Mô Tả"}</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  placeholder="Cốt bánh xốp mịn, lớp kem tươi nhập khẩu, trang trí quả mọng tươi..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-xs leading-relaxed"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-bakery-chocolate text-white font-semibold hover:bg-bakery-chocolate-light transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Đang xử lý..." : editingProduct ? "Lưu Thay Đổi" : "Lưu Sản Phẩm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
