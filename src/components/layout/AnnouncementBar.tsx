"use client";

import React, { useState, useEffect } from "react";
import { Sparkles, Phone, ShieldCheck, UserCheck, LogIn, LogOut, User, Edit3 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { HomepageConfig, DEFAULT_HOMEPAGE_CONFIG } from "@/lib/homepage-config";

export default function AnnouncementBar() {
  const { user, role, isAuthenticated, toggleRole, logout } = useAuth();
  const isDev = process.env.NEXT_PUBLIC_APP_ENV !== "production" && process.env.NODE_ENV !== "production";

  const [announcement, setAnnouncement] = useState<HomepageConfig["announcement"]>(
    DEFAULT_HOMEPAGE_CONFIG.announcement
  );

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

  return (
    <div className="bg-bakery-chocolate text-bakery-cream text-xs py-2 px-4 border-b border-bakery-chocolate-light">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        {/* Promotion highlights */}
        {announcement.enabled ? (
          <div className="flex items-center gap-2 overflow-hidden text-ellipsis whitespace-nowrap">
            <span className="inline-flex items-center gap-1 bg-bakery-pink text-white px-2 py-0.5 rounded-full font-semibold text-[10px] uppercase tracking-wider">
              {announcement.badge || "Ưu đãi"}
            </span>
            <span className="flex items-center gap-1.5 opacity-90">
              <Sparkles className="w-3.5 h-3.5 text-bakery-gold" />
              <span>
                {announcement.text}{" "}
                {announcement.couponCode && (
                  <>
                    &bull; Mã: <strong className="text-bakery-gold">{announcement.couponCode}</strong>
                  </>
                )}
              </span>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-stone-300 text-[11px]">
            <span>✨ Sweetie Cake &bull; Tiệm Bánh Haute Pâtisserie Thủ Công</span>
          </div>
        )}

        {/* User Account / Role switcher / Admin shortcut */}
        <div className="flex items-center gap-3 sm:gap-4 text-[11px]">
          <span className="hidden md:inline-flex items-center gap-1 opacity-80">
            <Phone className="w-3 h-3" /> Hotline tư vấn: <strong className="text-white">{announcement.hotline || "1900 8888"}</strong>
          </span>

          {/* Admin shortcut button to edit homepage */}
          {role === "admin" && (
            <Link
              href="/admin/homepage"
              className="inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white text-[10px] font-semibold px-2 py-0.5 rounded transition shadow-xs"
              title="Chỉnh sửa nội dung trang chủ trực tiếp"
            >
              <Edit3 className="w-3 h-3 text-bakery-gold" />
              <span>Sửa Trang Chủ</span>
            </Link>
          )}

          {/* Role switcher for Dev only */}
          {isDev && (
            <div className="flex items-center gap-1.5 border-l border-white/20 pl-3">
              <span className="hidden sm:inline text-white/70 text-[10px]">Dev:</span>
              <button
                type="button"
                onClick={toggleRole}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium transition ${
                  role === "admin"
                    ? "bg-amber-500 text-stone-900 shadow-sm"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
                title="Chuyển đổi vai trò nhanh để kiểm thử trong môi trường Development"
              >
                {role === "admin" ? (
                  <>
                    <ShieldCheck className="w-3 h-3" /> Admin
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3 h-3" /> Khách hàng
                  </>
                )}
              </button>
            </div>
          )}

          {/* Authentication Actions */}
          <div className="flex items-center gap-2 border-l border-white/20 pl-3">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-white font-medium">
                  <User className="w-3 h-3 text-bakery-gold" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  {role === "admin" && (
                    <span className="bg-amber-400 text-stone-900 text-[9px] font-bold px-1.5 py-0.2 rounded uppercase">
                      Admin
                    </span>
                  )}
                </span>
                {role === "admin" && (
                  <Link
                    href="/admin"
                    className="underline hover:text-bakery-gold font-semibold text-white ml-1 hidden sm:inline"
                  >
                    Dashboard &rarr;
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1 text-white/80 hover:text-white transition ml-1"
                  title="Đăng xuất tài khoản"
                >
                  <LogOut className="w-3 h-3" />
                  <span className="hidden sm:inline">Thoát</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-1 text-white font-medium hover:text-bakery-gold transition"
                >
                  <LogIn className="w-3 h-3" />
                  <span>Đăng nhập</span>
                </Link>
                <span className="text-white/40">|</span>
                <Link
                  href="/auth/register"
                  className="text-white/90 hover:text-white transition"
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
