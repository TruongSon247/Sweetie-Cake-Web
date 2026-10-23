"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, LogIn } from "lucide-react";
import { signOut } from "next-auth/react";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-bakery-paper py-20 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200/80 shadow-warm text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-800 bg-rose-100/70 px-3 py-1 rounded-full">
            Lỗi 403 - Quyền Truy Cập Bị Từ Chối
          </span>
          <h1 className="font-serif text-2xl font-bold text-stone-900 mt-3">
            Khu Vực Dành Riêng Cho Quản Trị Viên
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
            Tài khoản hiện tại của bạn không có vai trò <strong>ADMIN</strong> để truy cập bảng quản trị hệ thống Sweetie Cake.
          </p>
        </div>

        <div className="pt-2 flex flex-col gap-2.5">
          <button
            onClick={() => signOut({ callbackUrl: "/auth/login?role=admin" })}
            className="w-full py-3.5 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light transition shadow-warm flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4 text-bakery-gold" />
            <span>Đăng Nhập Bằng Tài Khoản Admin</span>
          </button>

          <Link
            href="/"
            className="w-full py-3 rounded-xl border border-stone-200 text-stone-600 font-semibold text-xs hover:bg-stone-50 flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay về trang chủ</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
