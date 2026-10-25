"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Sparkles,
  Upload,
  Camera,
  ImageIcon,
} from "lucide-react";
import { StorageService } from "@/lib/storage";
import { Product, CategoryId } from "@/lib/types";
import { formatVND } from "@/lib/formatters";
import { CATEGORIES } from "@/data/categories";
import { useToast } from "@/context/ToastContext";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { getLowStockProducts, LOW_STOCK_THRESHOLD } from "@/lib/stock-alerts";
import LowStockAlertBanner from "@/components/admin/LowStockAlertBanner";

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
  const [pendingArchiveProduct, setPendingArchiveProduct] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);
  const toast = useToast();

  const lowStockProducts = useMemo(
    () => getLowStockProducts(products, LOW_STOCK_THRESHOLD),
    [products]
  );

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

  const handleDelete = (productId: string, productName: string) => {
    setPendingArchiveProduct({ id: productId, name: productName });
  };

  const confirmArchiveProduct = async () => {
    if (!pendingArchiveProduct || isArchiving) return;
    const { id: productId, name: productName } = pendingArchiveProduct;
    try {
      setIsArchiving(true);
      const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.info(data.message || "Đã chuyển sản phẩm vào danh sách ngừng bán", productName);
        setPendingArchiveProduct(null);
        await loadProducts();
        return;
      } else {
        toast.error(data.message || "Không thể xoá sản phẩm lúc này.");
      }
    } catch {
      toast.error("Lỗi kết nối máy chủ khi xoá sản phẩm.");
    } finally {
      setIsArchiving(false);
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
        toast.error(
          data.message ||
            "Không thể tạo bánh mới lúc này. Vui lòng kiểm tra lại thông tin."
        );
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
          type="button"
          onClick={openAddModal}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition shadow-warm flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Mẫu Bánh Mới</span>
        </button>
      </div>

      {/* Low Stock Warning Banner (Feature B3) */}
      <LowStockAlertBanner
        lowStockItems={lowStockProducts}
        showSafeState={true}
      />

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            statusFilter === "all"
              ? "bg-bakery-chocolate text-white shadow-sm"
              : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
          }`}
        >
          Tất cả ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter("active")}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            statusFilter === "active"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
          }`}
        >
          Đang bán ({products.filter((p) => p.isActive !== false).length})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter("archived")}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            statusFilter === "archived"
              ? "bg-rose-600 text-white shadow-sm"
              : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
          }`}
        >
          Đã ngừng bán ({products.filter((p) => p.isActive === false).length})
        </button>
      </div>

      {/* Products Table Card */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-xs">
            <thead>
              <tr className="bg-bakery-paper border-b border-stone-200 text-stone-500 font-semibold uppercase tracking-wider text-xs">
                <th className="p-4">Hình Ảnh &amp; Tên Bánh</th>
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
                      id={`product-${p.id}`}
                      className={`hover:bg-stone-50/60 transition scroll-mt-24 ${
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
                            <p className="text-xs text-stone-500">
                              {p.variants?.length || 1} biến thể size
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Đang bán</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                            <X className="w-3 h-3 text-rose-600" />
                            <span>Đã ngừng bán</span>
                          </span>
                        )}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {isItemRealPhoto ? (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                            <Camera className="w-3 h-3 text-amber-600" />
                            <span>Ảnh thật tại tiệm</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-600 text-xs font-medium px-2.5 py-0.5 rounded-full">
                            <ImageIcon className="w-3 h-3 text-stone-400" />
                            <span>Ảnh minh họa</span>
                          </span>
                        )}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <span className="bg-bakery-cream text-bakery-chocolate px-2.5 py-1 rounded-full text-xs font-semibold">
                          {cat?.name || p.categoryId}
                        </span>
                      </td>

                      <td className="p-4 font-bold text-bakery-chocolate whitespace-nowrap tabular-nums">
                        {formatVND(p.basePrice)}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <div className="space-y-0.5">
                          <span
                            className={`font-semibold ${
                              p.stock === 0
                                ? "text-rose-700 font-bold"
                                : p.stock <= LOW_STOCK_THRESHOLD
                                ? "text-amber-700 font-bold"
                                : "text-stone-700"
                            }`}
                          >
                            {p.stock} cái
                          </span>
                          {isActive && p.stock === 0 && (
                            <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              Hết hàng
                            </span>
                          )}
                          {isActive && p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD && (
                            <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              Sắp hết
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-4 text-stone-600 whitespace-nowrap">
                        ★ {p.rating} ({p.reviewCount})
                      </td>

                      <td className="p-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            aria-label={`Chỉnh sửa ${p.name}`}
                            title="Chỉnh sửa bánh & ảnh thực tế"
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-stone-500 hover:text-bakery-chocolate hover:bg-stone-100 transition cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {!isActive ? (
                            <button
                              type="button"
                              onClick={() => handleRestore(p.id, p.name)}
                              aria-label={`Khôi phục ${p.name}`}
                              title="Khôi phục kinh doanh bánh này"
                              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDelete(p.id, p.name)}
                              aria-label={`Ngừng bán ${p.name}`}
                              title="Ngừng bán bánh này"
                              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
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

      {/* Archive / Soft-Delete Confirm Modal */}
      <ConfirmModal
        isOpen={!!pendingArchiveProduct}
        title="Ngừng kinh doanh sản phẩm?"
        description={
          pendingArchiveProduct
            ? `Bạn có chắc muốn chuyển sản phẩm "${pendingArchiveProduct.name}" vào danh sách ngừng kinh doanh không? Sản phẩm sẽ ẩn khỏi cửa hàng khách nhưng các đơn hàng cũ vẫn được giữ nguyên.`
            : ""
        }
        confirmLabel="Xác nhận ngừng bán"
        cancelLabel="Hủy"
        variant="danger"
        isLoading={isArchiving}
        onConfirm={confirmArchiveProduct}
        onCancel={() => {
          if (!isArchiving) setPendingArchiveProduct(null);
        }}
      />

      {/* Product Add / Edit Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <div
            className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative w-full max-w-xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h3
                  id="product-modal-title"
                  className="font-serif font-bold text-lg text-stone-900"
                >
                  {editingProduct
                    ? "Chỉnh Sửa Thông Tin & Ảnh Bánh"
                    : "Thêm Mẫu Bánh Mới Vào Thực Đơn"}
                </h3>
                <p className="text-xs text-stone-500">
                  {editingProduct
                    ? `Cập nhật thông số cho #${editingProduct.id}`
                    : "Nhập thông tin và tải ảnh chụp thực tế tại tiệm."}
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại sản phẩm"
                onClick={() => setIsModalOpen(false)}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="space-y-4 text-xs">
              <div>
                <label
                  htmlFor="prod-name-input"
                  className="block font-semibold text-stone-700 mb-1"
                >
                  Tên sản phẩm bánh *
                </label>
                <input
                  id="prod-name-input"
                  type="text"
                  required
                  placeholder="Ví dụ: Strawberry Chantilly Crown, Valrhona Mousse..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full min-h-[44px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="prod-category-select"
                    className="block font-semibold text-stone-700 mb-1"
                  >
                    Danh mục bánh
                  </label>
                  <select
                    id="prod-category-select"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CategoryId)}
                    className="w-full min-h-[44px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="prod-price-input"
                    className="block font-semibold text-stone-700 mb-1"
                  >
                    Giá bán khởi điểm (VND) *
                  </label>
                  <input
                    id="prod-price-input"
                    type="number"
                    required
                    min={50000}
                    step={10000}
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full min-h-[44px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-xs"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="prod-stock-input"
                  className="block font-semibold text-stone-700 mb-1"
                >
                  Số lượng bánh tồn trong kho
                </label>
                <input
                  id="prod-stock-input"
                  type="number"
                  min={0}
                  value={newStock}
                  onChange={(e) => setNewStock(Number(e.target.value))}
                  className="w-full min-h-[44px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-xs"
                />
              </div>

              {/* Real Photo Upload & Selection Section */}
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-800 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-bakery-chocolate" />
                    <span>Hình ảnh sản phẩm bánh</span>
                  </span>
                  {isRealPhoto && (
                    <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      📸 Ảnh thật tại tiệm
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-center">
                  {/* Image Preview */}
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-white border-2 border-stone-200 shrink-0 shadow-sm">
                    <Image
                      src={newImage}
                      alt="Xem trước ảnh bánh"
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                    {isUploadingImage && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-xs font-medium backdrop-blur-sm">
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
                      className="sr-only"
                      id="real-cake-file-upload"
                    />

                    <label
                      htmlFor="real-cake-file-upload"
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition cursor-pointer shadow-sm"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {isUploadingImage
                          ? "Đang xử lý ảnh..."
                          : "Tải ảnh chụp thực tế từ máy / điện thoại"}
                      </span>
                    </label>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="prod-preset-image"
                        className="text-xs text-stone-500 shrink-0"
                      >
                        Hoặc chọn ảnh mẫu:
                      </label>
                      <select
                        id="prod-preset-image"
                        value={PRESET_IMAGES.some((p) => p.url === newImage) ? newImage : ""}
                        onChange={(e) => {
                          if (e.target.value) setNewImage(e.target.value);
                        }}
                        className="flex-1 min-h-[44px] border border-stone-200 rounded-xl px-2.5 py-2 outline-none focus:border-bakery-chocolate bg-white text-xs truncate"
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
                  <label
                    htmlFor="prod-badge-input"
                    className="font-semibold text-stone-800 flex items-center gap-1.5"
                  >
                    <span>🏷️ Nhãn / Huy hiệu sản phẩm (Badge)</span>
                  </label>
                  <span className="text-xs text-stone-500">
                    Tùy biến nhãn hiển thị trên ảnh bánh
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <input
                      id="prod-badge-input"
                      type="text"
                      placeholder="VD: Bánh mới nướng, Ảnh thật, Bán chạy, Hot... (để trống nếu không gắn)"
                      value={newBadge}
                      onChange={(e) => setNewBadge(e.target.value)}
                      className="w-full min-h-[44px] border border-stone-200 rounded-xl p-2.5 outline-none focus:border-bakery-chocolate bg-white text-xs"
                    />
                  </div>
                  <div>
                    <select
                      aria-label="Vị trí nhãn sản phẩm"
                      value={newBadgePosition}
                      onChange={(e) =>
                        setNewBadgePosition(e.target.value as "left" | "right")
                      }
                      className="w-full min-h-[44px] border border-stone-200 rounded-xl p-2.5 outline-none focus:border-bakery-chocolate bg-white text-xs"
                    >
                      <option value="left">Góc trên bên trái</option>
                      <option value="right">Góc trên bên phải</option>
                    </select>
                  </div>
                </div>

                {newBadge.trim() && (
                  <div className="flex items-center gap-2 pt-1 text-xs text-stone-600">
                    <span className="text-stone-500">Xem trước nhãn:</span>
                    <span className="bg-amber-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                      {newBadge.trim()}
                    </span>
                    <span className="text-stone-500">
                      ({newBadgePosition === "right" ? "hiện góc phải" : "hiện góc trái"})
                    </span>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="prod-desc-textarea"
                    className="font-semibold text-stone-700"
                  >
                    Mô tả hương vị &amp; nguyên liệu
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateAIDesc}
                    disabled={isGeneratingDesc}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-semibold hover:bg-amber-100 transition disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles
                      className={`w-3.5 h-3.5 text-amber-600 ${
                        isGeneratingDesc ? "animate-spin" : ""
                      }`}
                    />
                    <span>{isGeneratingDesc ? "Đang viết..." : "✨ AI Viết Mô Tả"}</span>
                  </button>
                </div>
                <textarea
                  id="prod-desc-textarea"
                  rows={3}
                  placeholder="Cốt bánh xốp mịn, lớp kem tươi nhập khẩu, trang trí quả mọng tươi..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full min-h-[80px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-xs leading-relaxed"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold cursor-pointer hover:bg-stone-50 transition"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-bakery-chocolate text-white font-semibold hover:bg-bakery-chocolate-light transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Đang xử lý..."
                    : editingProduct
                    ? "Lưu Thay Đổi"
                    : "Lưu Sản Phẩm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
