"use client";

import React from "react";
import { Sparkles, Phone, ShieldCheck, UserCheck, LogIn, LogOut, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

export default function AnnouncementBar() {
  const { user, role, isAuthenticated, toggleRole, logout } = useAuth();
  const isDev = process.env.NEXT_PUBLIC_APP_ENV !== "production" && process.env.NODE_ENV !== "production";

  return (
    <div className="bg-bakery-chocolate text-bakery-cream text-xs py-2 px-4 border-b border-bakery-chocolate-light">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        {/* Promotion highlights */}
        <div className="flex items-center gap-2 overflow-hidden text-ellipsis whitespace-nowrap">
          <span className="inline-flex items-center gap-1 bg-bakery-pink text-white px-2 py-0.5 rounded-full font-semibold text-[10px] uppercase tracking-wider">
            Ưu đãi tháng 10
          </span>
          <span className="flex items-center gap-1.5 opacity-90">
            <Sparkles className="w-3.5 h-3.5 text-bakery-gold" />
            <span>
              Miễn phí giao hàng hỏa tốc điều hòa cho đơn từ 500.000 ₫ &bull; Mã: <strong className="text-bakery-gold">FREESHIP</strong>
            </span>
          </span>
        </div>

        {/* User Account / Role switcher */}
        <div className="flex items-center gap-3 sm:gap-4 text-[11px]">
          <span className="hidden md:inline-flex items-center gap-1 opacity-80">
            <Phone className="w-3 h-3" /> Hotline tư vấn: <strong className="text-white">1900 8888</strong>
          </span>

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
