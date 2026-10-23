"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  Phone,
  ShieldCheck,
  UserCheck,
  LogIn,
  LogOut,
  User,
  Edit3,
  Store,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { HomepageConfig, DEFAULT_HOMEPAGE_CONFIG } from "@/lib/homepage-config";

export default function AnnouncementBar() {
  const { user, role, isAuthenticated, toggleRole, logout } = useAuth();
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const isDev =
    process.env.NEXT_PUBLIC_APP_ENV !== "production" &&
    process.env.NODE_ENV !== "production";

  const [announcement, setAnnouncement] = useState<
    HomepageConfig["announcement"]
  >(DEFAULT_HOMEPAGE_CONFIG.announcement);

  useEffect(() => {
    let isMounted = true;
    const fetchConfig = async () => {
      try {
        const res = await fetch("/api/settings/homepage");
        const data = await res.json();
        if (isMounted && res.ok && data.success && data.data?.announcement) {
          setAnnouncement(data.data.announcement);
        }
      } catch {}
    };
    fetchConfig();
    return () => {
      isMounted = false;
    };
  }, []);

  // Dedicated single-line Status Bar when inside Admin Panel
  if (isAdminRoute) {
    return (
      <div className="bg-stone-900 text-stone-200 text-xs py-1.5 px-3 sm:px-4 border-b border-stone-800 overflow-x-hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3 flex-nowrap min-w-0">
          {/* Left: Admin Area indicator */}
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 sm:px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider truncate">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden xs:inline">Bảng Quản Trị Sweetie</span>
              <span className="xs:hidden">Quản Trị</span>
            </span>
            <span className="text-stone-400 text-xs truncate hidden md:inline">
              Hệ thống quản lý đơn hàng, live chat & tùy biến trang chủ
            </span>
          </div>

          {/* Right: Quick actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 text-xs">
            {/* Quick link to Storefront */}
            <Link
              href="/"
              className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold transition"
              title="Mở trang chủ cửa hàng"
            >
              <Store className="w-3.5 h-3.5 text-bakery-gold shrink-0" />
              <span className="hidden xs:inline">Về Cửa Hàng &rarr;</span>
              <span className="xs:hidden">Cửa hàng</span>
            </Link>

            {/* Dev Switcher */}
            {isDev && (
              <div className="flex items-center gap-1.5 border-l border-stone-700 pl-2 sm:pl-2.5">
                <span className="hidden lg:inline text-stone-400 text-[11px]">
                  Dev:
                </span>
                <button
                  type="button"
                  onClick={toggleRole}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-amber-500 text-stone-900 shadow-xs cursor-pointer hover:bg-amber-400 transition"
                  title="Chuyển đổi vai trò kiểm thử"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> Admin
                </button>
              </div>
            )}

            {/* User profile & logout */}
            <div className="flex items-center gap-1.5 sm:gap-2 border-l border-stone-700 pl-2 sm:pl-2.5">
              <span className="flex items-center gap-1 text-white font-medium text-xs">
                <User className="w-3.5 h-3.5 text-amber-400 hidden sm:inline shrink-0" />
                <span className="max-w-[120px] truncate hidden sm:inline">
                  {user?.name || "Quản trị viên"}
                </span>
                <span className="bg-amber-400 text-stone-900 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0">
                  ADMIN
                </span>
              </span>
              <button
                type="button"
                onClick={logout}
                aria-label="Đăng xuất tài khoản"
                className="inline-flex items-center gap-1 text-stone-300 hover:text-rose-400 transition px-1.5 py-1 rounded-md cursor-pointer"
                title="Đăng xuất tài khoản"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Thoát</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Storefront Announcement Bar: Single-line, flex-nowrap with text truncation and zero horizontal overflow
  return (
    <div className="bg-bakery-chocolate text-bakery-cream text-xs py-1.5 px-3 sm:px-4 border-b border-bakery-chocolate-light overflow-x-hidden">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3 flex-nowrap min-w-0">
        {/* Promotion highlights */}
        {announcement.enabled ? (
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
            <span className="inline-flex items-center gap-1 bg-bakery-pink text-white px-2 py-0.5 rounded-full font-semibold text-[10px] uppercase tracking-wider shrink-0">
              {announcement.badge || "Ưu đãi"}
            </span>
            <div className="flex items-center gap-1.5 opacity-95 min-w-0 truncate">
              <Sparkles className="w-3.5 h-3.5 text-bakery-gold shrink-0" />
              <span className="truncate">{announcement.text}</span>
              {announcement.couponCode && (
                <span className="shrink-0 hidden xs:inline">
                  &bull; Mã:{" "}
                  <strong className="text-bakery-gold">
                    {announcement.couponCode}
                  </strong>
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-stone-300 text-xs min-w-0 truncate flex-1">
            <span className="truncate">
              ✨ Sweetie Cake &bull; Tiệm Bánh Haute Pâtisserie Thủ Công
            </span>
          </div>
        )}

        {/* User Account / Role switcher / Admin shortcut */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 text-xs">
          <span className="hidden lg:inline-flex items-center gap-1 opacity-90">
            <Phone className="w-3.5 h-3.5 text-bakery-gold" /> Hotline:{" "}
            <strong className="text-white">
              {announcement.hotline || "1900 8888"}
            </strong>
          </span>

          {/* Admin shortcut button to edit homepage */}
          {role === "admin" && (
            <Link
              href="/admin/homepage"
              className="hidden sm:inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold px-2.5 py-1 rounded-md transition shadow-xs"
              title="Chỉnh sửa nội dung trang chủ trực tiếp"
            >
              <Edit3 className="w-3 h-3 text-bakery-gold" />
              <span>Sửa Trang Chủ</span>
            </Link>
          )}

          {/* Role switcher for Dev only */}
          {isDev && (
            <div className="flex items-center gap-1 border-l border-white/20 pl-2">
              <span className="hidden sm:inline text-white/75 text-[11px]">
                Dev:
              </span>
              <button
                type="button"
                onClick={toggleRole}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                  role === "admin"
                    ? "bg-amber-500 text-stone-900 shadow-sm font-semibold"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
                title="Chuyển đổi vai trò nhanh để kiểm thử trong môi trường Development"
              >
                {role === "admin" ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> Admin
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden xs:inline">Khách hàng</span>
                    <span className="xs:hidden">Khách</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Authentication Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 border-l border-white/20 pl-2">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="flex items-center gap-1 text-white font-medium">
                  <User className="w-3.5 h-3.5 text-bakery-gold shrink-0" />
                  <span className="max-w-[90px] sm:max-w-[110px] truncate hidden xs:inline">
                    {user.name}
                  </span>
                  {role === "admin" && (
                    <span className="bg-amber-400 text-stone-900 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0">
                      Admin
                    </span>
                  )}
                </span>
                {role === "admin" && (
                  <Link
                    href="/admin"
                    className="hidden sm:inline-flex items-center gap-1 text-bakery-gold font-medium hover:underline shrink-0"
                  >
                    Dashboard &rarr;
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  aria-label="Đăng xuất tài khoản"
                  className="inline-flex items-center gap-1 text-white/85 hover:text-white transition px-1.5 py-1 rounded-md cursor-pointer"
                  title="Đăng xuất tài khoản"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Thoát</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1 sm:gap-2">
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-1 text-white font-medium hover:text-bakery-gold transition px-1.5 py-1 rounded-md"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Đăng nhập</span>
                </Link>
                <span className="text-white/40" aria-hidden="true">
                  |
                </span>
                <Link
                  href="/auth/register"
                  className="text-white/90 hover:text-white transition font-medium px-1.5 py-1 rounded-md"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
