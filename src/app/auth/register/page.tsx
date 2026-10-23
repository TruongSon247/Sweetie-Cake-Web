"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Cake, Lock, Mail, User, Phone, ArrowRight, AlertCircle } from "lucide-react";
import { useToast } from "@/context/ToastContext";

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (password !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không trùng khớp.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data.message || "Đăng ký thất bại. Vui lòng thử lại.");
        toast.error("Đăng ký thất bại", data.message);
      } else {
        toast.success("Tạo tài khoản thành công!", "Đang tự động đăng nhập...");
        // Auto sign in
        const signInRes = await signIn("credentials", {
          redirect: false,
          email: email.trim(),
          password,
        });

        if (signInRes?.ok) {
          router.push("/");
          router.refresh();
        } else {
          router.push("/auth/login");
        }
      }
    } catch (err) {
      setErrorMsg("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bakery-paper py-12 sm:py-20 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-10 border border-stone-200/80 shadow-warm space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-bakery-chocolate flex items-center justify-center text-bakery-cream shadow-xs">
              <Cake className="w-6 h-6 text-bakery-gold" />
            </div>
            <span className="font-serif text-2xl font-bold tracking-tight text-bakery-chocolate">
              Sweetie Cake
            </span>
          </Link>
          <h1 className="font-serif text-2xl font-bold text-stone-900 pt-2">
            Đăng Ký Tài Khoản Mới
          </h1>
          <p className="text-xs text-stone-500">
            Trải nghiệm đặt bánh tươi, lưu địa chỉ và nhận voucher ưu đãi
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4 text-xs">
          <div>
            <label
              htmlFor="register-name"
              className="block font-semibold text-stone-700 mb-1.5 cursor-pointer"
            >
              Họ và tên *
            </label>
            <div className="relative">
              <input
                id="register-name"
                type="text"
                required
                placeholder="Nguyễn Văn A"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-4 py-3 pl-10 outline-none focus:border-bakery-chocolate transition"
              />
              <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block font-semibold text-stone-700 mb-1.5 cursor-pointer"
            >
              Địa chỉ Email *
            </label>
            <div className="relative">
              <input
                id="register-email"
                type="email"
                required
                placeholder="email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-4 py-3 pl-10 outline-none focus:border-bakery-chocolate transition"
              />
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-phone"
              className="block font-semibold text-stone-700 mb-1.5 cursor-pointer"
            >
              Số điện thoại *
            </label>
            <div className="relative">
              <input
                id="register-phone"
                type="tel"
                required
                placeholder="0912 345 678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-4 py-3 pl-10 outline-none focus:border-bakery-chocolate transition"
              />
              <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block font-semibold text-stone-700 mb-1.5 cursor-pointer"
            >
              Mật khẩu (ít nhất 6 ký tự) *
            </label>
            <div className="relative">
              <input
                id="register-password"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-4 py-3 pl-10 outline-none focus:border-bakery-chocolate transition"
              />
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-confirm-password"
              className="block font-semibold text-stone-700 mb-1.5 cursor-pointer"
            >
              Xác nhận mật khẩu *
            </label>
            <div className="relative">
              <input
                id="register-confirm-password"
                type="password"
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-4 py-3 pl-10 outline-none focus:border-bakery-chocolate transition"
              />
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[44px] py-3.5 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light active:scale-[0.99] transition shadow-warm flex items-center justify-center gap-2 group disabled:opacity-70"
          >
            <span>{isLoading ? "Đang tạo tài khoản..." : "Đăng Ký Tài Khoản"}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </form>

        <div className="text-center text-xs text-stone-500 pt-2 border-t border-stone-100">
          Đã có tài khoản?{" "}
          <Link
            href="/auth/login"
            className="font-bold text-bakery-chocolate hover:underline"
          >
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
