"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Save,
  RotateCcw,
  ExternalLink,
  Sparkles,
  Phone,
  LayoutTemplate,
  Megaphone,
  Eye,
  Camera,
  Check,
  Store,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { HomepageConfig, DEFAULT_HOMEPAGE_CONFIG } from "@/lib/homepage-config";

export default function AdminHomepageCMSPage() {
  const [config, setConfig] = useState<HomepageConfig>(DEFAULT_HOMEPAGE_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [activeTab, setActiveTab] = useState<"announcement" | "hero" | "info">("hero");
  const toast = useToast();

  const loadConfig = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/settings/homepage");
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setConfig(data.data);
      }
    } catch {
      toast.error("Không thể tải cấu hình trang chủ.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const res = await fetch("/api/settings/homepage", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Đã cập nhật nội dung trang chủ thành công!");
      } else {
        toast.error(data.message || "Lưu thất bại.");
      }
    } catch {
      toast.error("Lỗi khi kết nối máy chủ để lưu cấu hình.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (confirm("Bạn có chắc muốn khôi phục toàn bộ nội dung trang chủ về mặc định ban đầu không?")) {
      try {
        setIsResetting(true);
        const res = await fetch("/api/settings/homepage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reset" }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setConfig(data.data || DEFAULT_HOMEPAGE_CONFIG);
          toast.info("Đã khôi phục nội dung về mặc định ban đầu.");
        }
      } catch {
        toast.error("Lỗi khi đặt lại cấu hình.");
      } finally {
        setIsResetting(false);
      }
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
            Chỉnh Sửa Giao Diện & Nội Dung Trang Chủ
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Tự do thay đổi banner quảng cáo, thông báo ưu đãi và hotline hiển thị trực tiếp trên website.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/"
            target="_blank"
            className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-700 text-xs font-semibold hover:bg-stone-50 transition flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
            <span>Xem Trang Chủ</span>
          </Link>
          <button
            onClick={handleReset}
            disabled={isResetting || isLoading}
            className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 bg-rose-50/50 text-xs font-semibold hover:bg-rose-100 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? "animate-spin" : ""}`} />
            <span>Khôi Phục Mặc Định</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-stone-200 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("hero")}
          className={`px-4 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
            activeTab === "hero"
              ? "border-bakery-chocolate text-bakery-chocolate"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <LayoutTemplate className="w-4 h-4" />
          <span>1. Banner Chính (Hero Section)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("announcement")}
          className={`px-4 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
            activeTab === "announcement"
              ? "border-bakery-chocolate text-bakery-chocolate"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Megaphone className="w-4 h-4" />
          <span>2. Thanh Thông Báo Đầu Trang</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("info")}
          className={`px-4 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
            activeTab === "info"
              ? "border-bakery-chocolate text-bakery-chocolate"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Store className="w-4 h-4" />
          <span>3. Giờ Mở Cửa & Cam Kết Tiệm</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* TAB 1: HERO BANNER */}
        {activeTab === "hero" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Form Fields */}
            <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4 text-xs">
              <h3 className="font-bold text-stone-900 text-sm pb-2 border-b">
                Nội dung Banner Quảng Cáo Chính
              </h3>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Dòng chữ nhỏ trên tiêu đề (Badge)
                </label>
                <input
                  type="text"
                  value={config.hero.badge}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      hero: { ...config.hero, badge: e.target.value },
                    })
                  }
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                  placeholder="Ví dụ: Haute Pâtisserie Française..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Tiêu đề chính (Dòng 1) *
                  </label>
                  <input
                    type="text"
                    required
                    value={config.hero.titleLine1}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        hero: { ...config.hero, titleLine1: e.target.value },
                      })
                    }
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate font-serif font-bold text-stone-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Dòng chữ nổi bật (Màu hồng Sweetie) *
                  </label>
                  <input
                    type="text"
                    required
                    value={config.hero.titleHighlight}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        hero: { ...config.hero, titleHighlight: e.target.value },
                      })
                    }
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate font-serif font-bold text-bakery-pink"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Đoạn mô tả giới thiệu phụ *
                </label>
                <textarea
                  rows={3}
                  required
                  value={config.hero.subtitle}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      hero: { ...config.hero, subtitle: e.target.value },
                    })
                  }
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate leading-relaxed text-stone-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Chữ trên nút chính
                  </label>
                  <input
                    type="text"
                    value={config.hero.ctaPrimaryText}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        hero: { ...config.hero, ctaPrimaryText: e.target.value },
                      })
                    }
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Chữ trên nút phụ
                  </label>
                  <input
                    type="text"
                    value={config.hero.ctaSecondaryText}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        hero: { ...config.hero, ctaSecondaryText: e.target.value },
                      })
                    }
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Đường dẫn hình ảnh Banner chính
                </label>
                <input
                  type="text"
                  value={config.hero.imageUrl}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      hero: { ...config.hero, imageUrl: e.target.value },
                    })
                  }
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-[11px]"
                  placeholder="/images/cakes/hero-cake.jpg hoặc đường dẫn ảnh tải lên"
                />
              </div>
            </div>

            {/* Live Preview Card */}
            <div className="lg:col-span-5 bg-bakery-paper p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-stone-500 font-bold text-xs uppercase tracking-wider">
                <Eye className="w-4 h-4 text-bakery-chocolate" />
                <span>Xem Trước Giao Diện Banner (Live Preview)</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-3">
                <div className="inline-block bg-bakery-cream text-bakery-chocolate px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                  {config.hero.badge || "Haute Pâtisserie"}
                </div>
                <h2 className="font-serif text-xl font-bold text-stone-900 leading-snug">
                  {config.hero.titleLine1}{" "}
                  <span className="text-bakery-pink">{config.hero.titleHighlight}</span>
                </h2>
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  {config.hero.subtitle}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <span className="bg-bakery-chocolate text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-xs">
                    {config.hero.ctaPrimaryText}
                  </span>
                  <span className="border border-stone-300 text-stone-700 text-[11px] font-semibold px-3 py-1.5 rounded-xl">
                    {config.hero.ctaSecondaryText}
                  </span>
                </div>
                <div className="relative aspect-video rounded-xl overflow-hidden bg-stone-100 border mt-2">
                  <Image
                    src={config.hero.imageUrl || "/images/cakes/hero-cake.jpg"}
                    alt="Hero preview"
                    fill
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ANNOUNCEMENT BAR */}
        {activeTab === "announcement" && (
          <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-5 text-xs max-w-3xl">
            <h3 className="font-bold text-stone-900 text-sm pb-2 border-b">
              Thanh Thông Báo Ưu Đãi Đầu Trang (Top Announcement Bar)
            </h3>

            <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-2xl border">
              <input
                type="checkbox"
                id="toggle-announcement"
                checked={config.announcement.enabled}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    announcement: {
                      ...config.announcement,
                      enabled: e.target.checked,
                    },
                  })
                }
                className="w-4 h-4 text-bakery-chocolate accent-bakery-chocolate rounded"
              />
              <label htmlFor="toggle-announcement" className="font-semibold text-stone-800 cursor-pointer">
                Bật hiển thị thanh thông báo trên cùng của website
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Huy hiệu nổi bật (Badge)
                </label>
                <input
                  type="text"
                  value={config.announcement.badge}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      announcement: {
                        ...config.announcement,
                        badge: e.target.value,
                      },
                    })
                  }
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                  placeholder="Ví dụ: Ưu đãi tháng 10, Khai trương cơ sở 2..."
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Hotline tư vấn đặt bánh
                </label>
                <input
                  type="text"
                  value={config.announcement.hotline}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      announcement: {
                        ...config.announcement,
                        hotline: e.target.value,
                      },
                    })
                  }
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                  placeholder="1900 8888"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Nội dung dòng chữ thông báo chính *
              </label>
              <textarea
                rows={2}
                value={config.announcement.text}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    announcement: {
                      ...config.announcement,
                      text: e.target.value,
                    },
                  })
                }
                className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate leading-relaxed"
                placeholder="Miễn phí giao hàng hỏa tốc điều hòa cho đơn từ 500.000 ₫..."
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Mã giảm giá kèm theo (nếu có)
              </label>
              <input
                type="text"
                value={config.announcement.couponCode}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    announcement: {
                      ...config.announcement,
                      couponCode: e.target.value.toUpperCase(),
                    },
                  })
                }
                className="w-full max-w-xs border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate font-mono font-bold uppercase"
                placeholder="FREESHIP, BANHMOI10..."
              />
            </div>

            {/* Announcement Preview */}
            <div className="pt-2">
              <span className="block text-stone-400 font-semibold mb-1 text-[11px]">Xem trước thanh thông báo:</span>
              <div className="bg-bakery-chocolate text-bakery-cream text-xs py-2 px-4 rounded-xl flex items-center justify-between gap-2 shadow-xs">
                <div className="flex items-center gap-2 overflow-hidden text-ellipsis whitespace-nowrap">
                  <span className="bg-bakery-pink text-white px-2 py-0.5 rounded-full font-bold text-[10px] uppercase">
                    {config.announcement.badge || "Thông báo"}
                  </span>
                  <span>{config.announcement.text}</span>
                  {config.announcement.couponCode && (
                    <strong className="text-bakery-gold">• Mã: {config.announcement.couponCode}</strong>
                  )}
                </div>
                <div className="text-[11px] font-semibold opacity-90 hidden sm:block">
                  Hotline: {config.announcement.hotline}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: INFO & HOURS */}
        {activeTab === "info" && (
          <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-4 text-xs max-w-3xl">
            <h3 className="font-bold text-stone-900 text-sm pb-2 border-b">
              Thông Tin Giờ Mở Cửa & Địa Chỉ Tiệm Bánh
            </h3>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Khung giờ mở cửa phục vụ
              </label>
              <input
                type="text"
                value={config.bakeryInfo.hours}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    bakeryInfo: { ...config.bakeryInfo, hours: e.target.value },
                  })
                }
                className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                placeholder="08:00 - 21:30 hàng ngày"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Địa chỉ xưởng bánh chính
              </label>
              <input
                type="text"
                value={config.bakeryInfo.address}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    bakeryInfo: { ...config.bakeryInfo, address: e.target.value },
                  })
                }
                className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                placeholder="128 Pasteur, Quận 1, TP. Hồ Chí Minh"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Cam kết vận chuyển & bảo quản lạnh
              </label>
              <input
                type="text"
                value={config.bakeryInfo.shippingPromise}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    bakeryInfo: { ...config.bakeryInfo, shippingPromise: e.target.value },
                  })
                }
                className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                placeholder="Giao hỏa tốc xe lạnh điều hòa bảo quản 2°C - 6°C"
              />
            </div>

            <div className="pt-2 border-t">
              <h4 className="font-bold text-stone-800 mb-2">Tiêu đề mục Bánh Nổi Bật</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Tiêu đề mục</label>
                  <input
                    type="text"
                    value={config.featured.title}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        featured: { ...config.featured, title: e.target.value },
                      })
                    }
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate font-serif font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Mô tả phụ</label>
                  <input
                    type="text"
                    value={config.featured.subtitle}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        featured: { ...config.featured, subtitle: e.target.value },
                      })
                    }
                    className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Submit Bar */}
        <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
          <span className="text-[11px] text-stone-400">
            Mọi thay đổi khi lưu sẽ lập tức hiển thị ngoài trang chủ cho khách hàng.
          </span>
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-3 rounded-2xl bg-bakery-chocolate text-white text-xs font-bold hover:bg-bakery-chocolate-light transition shadow-warm flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className={`w-4 h-4 ${isSaving ? "animate-spin" : ""}`} />
            <span>{isSaving ? "Đang lưu cấu hình..." : "Lưu Thay Đổi Trang Chủ"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
