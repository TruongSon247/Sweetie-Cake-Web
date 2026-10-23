"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Cake,
  Palette,
  Tag,
  ShieldCheck,
  ExternalLink,
  Lock,
  MessageSquare,
  LayoutTemplate,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { role, loginAsAdmin } = useAuth();

  // Role Gatekeeper: If role is not admin, show clear authorization barrier
  if (role !== "admin") {
    return (
      <div className="min-h-screen bg-bakery-paper py-20 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200/80 shadow-warm text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-100/70 px-3 py-1 rounded-full">
              Khu Vực Hạn Chế
            </span>
            <h2 className="font-serif text-2xl font-bold text-stone-900 mt-2">
              Yêu Cầu Quyền Quản Trị Viên
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
              Bạn đang ở chế độ <strong>Khách hàng</strong>. Để truy cập và thử nghiệm Bảng Quản Trị (Admin Panel), vui lòng chuyển đổi vai trò.
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={loginAsAdmin}
              className="w-full min-h-[44px] py-3.5 px-4 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light transition shadow-warm flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-bakery-gold shrink-0" />
              <span>Chuyển Sang Quyền Admin (Thử Nghiệm)</span>
            </button>
            <Link
              href="/"
              className="w-full min-h-[44px] py-3 px-4 rounded-xl border border-stone-200 text-stone-600 font-semibold text-xs hover:bg-stone-50 inline-flex items-center justify-center transition"
            >
              Quay về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navLinks = [
    {
      href: "/admin",
      label: "Tổng Quan Dashboard",
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      exact: true,
    },
    {
      href: "/admin/orders",
      label: "Quản Lý Đơn Hàng",
      icon: <ShoppingBag className="w-4 h-4 shrink-0" />,
    },
    {
      href: "/admin/chats",
      label: "Live Chat & Hỗ Trợ",
      icon: <MessageSquare className="w-4 h-4 shrink-0" />,
    },
    {
      href: "/admin/products",
      label: "Quản Lý Sản Phẩm",
      icon: <Cake className="w-4 h-4 shrink-0" />,
    },
    {
      href: "/admin/homepage",
      label: "Chỉnh Sửa Trang Chủ",
      icon: <LayoutTemplate className="w-4 h-4 shrink-0" />,
    },
    {
      href: "/admin/custom-cakes",
      label: "Yêu Cầu Bánh Theo Mẫu",
      icon: <Palette className="w-4 h-4 shrink-0" />,
    },
    {
      href: "/admin/coupons",
      label: "Mã Giảm Giá & Voucher",
      icon: <Tag className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div className="min-h-screen bg-bakery-paper flex flex-col lg:flex-row">
      {/* Admin Sidebar (Desktop) & Compact Horizontal Nav Bar (<1024px) */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-stone-200/80 p-4 sm:px-6 lg:p-6 flex flex-col justify-between shrink-0">
        <div className="space-y-3 lg:space-y-6">
          <div className="flex items-center justify-between gap-2 pb-3 lg:pb-4 border-b border-stone-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-bakery-chocolate text-bakery-gold flex items-center justify-center font-bold shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif font-bold text-base text-bakery-chocolate leading-tight">
                  Sweetie Admin
                </h2>
                <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Hệ thống hoạt động
                </span>
              </div>
            </div>

            <Link
              href="/"
              className="lg:hidden min-h-[44px] px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:text-bakery-chocolate hover:bg-stone-50 inline-flex items-center gap-1.5 shrink-0 transition"
            >
              <span>Cửa hàng</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <nav
            aria-label="Điều hướng quản trị"
            className="flex lg:flex-col gap-1.5 lg:gap-1 overflow-x-auto pb-1 lg:pb-0 -mx-1 px-1"
          >
            {navLinks.map((link) => {
              const isActive = link.exact
                ? pathname === link.href
                : pathname?.startsWith(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? "bg-bakery-chocolate text-white shadow-sm"
                      : "text-stone-600 bg-stone-50/70 lg:bg-transparent hover:bg-stone-100 lg:hover:bg-stone-50 hover:text-stone-900"
                  }`}
                >
                  {link.icon}
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block pt-6 border-t border-stone-100">
          <Link
            href="/"
            className="min-h-[44px] px-2 flex items-center justify-between text-xs font-semibold text-stone-500 hover:text-bakery-chocolate rounded-xl hover:bg-stone-50 transition"
          >
            <span>Về cửa hàng chính</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
