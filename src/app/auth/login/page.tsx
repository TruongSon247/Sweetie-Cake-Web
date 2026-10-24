"use client";

import React, { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Cake, Lock, Mail, ArrowRight, ShieldCheck, UserCheck, AlertCircle } from "lucide-react";
import { useToast } from "@/context/ToastContext";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const isDemoMode =
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
    (process.env.NEXT_PUBLIC_APP_ENV !== "production" &&
      process.env.NODE_ENV !== "production");

  React.useEffect(() => {
    const roleParam = searchParams.get("role");
    if (roleParam === "admin" && !email) {
      setEmail("admin@sweetiecake.vn");
      if (isDemoMode) setPassword("Admin@123456");
    } else if (roleParam === "customer" && !email) {
      setEmail("khachhang@sweetiecake.vn");
      if (isDemoMode) setPassword("Khach@123456");
    }
  }, [searchParams, email, isDemoMode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email: email.trim(),
        password,
        callbackUrl,
      });

      if (!res?.ok || res?.error) {
        setErrorMsg("Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.");
        toast.error("Đăng nhập thất bại", "Email hoặc mật khẩu không chính xác.");
      } else {
        toast.success("Đăng nhập thành công!", "Chào mừng bạn quay trở lại Sweetie Cake.");
        router.push(callbackUrl);
        router.refresh();
      }
    } catch (err) {
      setErrorMsg("Đã xảy ra sự cố kết nối. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  // Quick fill demo credentials helper
  const handleQuickFill = (type: "admin" | "customer") => {
    if (type === "admin") {
      setEmail("admin@sweetiecake.vn");
      setPassword("Admin@123456");
    } else {
      setEmail("khachhang@sweetiecake.vn");
      setPassword("Khach@123456");
    }
    setErrorMsg("");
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
            Đăng Nhập Tài Khoản
          </h1>
          <p className="text-xs text-stone-500">
            Theo dõi đơn hàng bánh tươi hoặc quản lý cửa hàng
          </p>
        </div>

        {/* Quick Demo Login Credentials (shown in development or demo mode only) */}
        {isDemoMode && (
          <div className="p-3.5 bg-bakery-cream/70 rounded-2xl border border-bakery-chocolate/10 space-y-2">
            <span className="text-xs font-bold text-bakery-chocolate uppercase tracking-wider block">
              Tài khoản thử nghiệm nhanh (Chế độ Demo):
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickFill("customer")}
                className="min-h-[44px] p-2.5 rounded-xl bg-white border border-stone-200 hover:border-bakery-pink text-stone-700 text-left transition flex items-center gap-2 active:scale-[0.98]"
              >
                <UserCheck className="w-4 h-4 text-bakery-chocolate shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-xs">Khách hàng</p>
                  <p className="text-[11px] text-stone-500 truncate">khachhang@...</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill("admin")}
                className="min-h-[44px] p-2.5 rounded-xl bg-white border border-stone-200 hover:border-amber-500 text-stone-700 text-left transition flex items-center gap-2 active:scale-[0.98]"
              >
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-xs">Quản trị viên</p>
                  <p className="text-[11px] text-stone-500 truncate">admin@...</p>
                </div>
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4 text-xs">
          <div>
            <label
              htmlFor="login-email"
              className="block font-semibold text-stone-700 mb-1.5 cursor-pointer"
            >
              Địa chỉ Email *
            </label>
            <div className="relative">
              <input
                id="login-email"
                type="email"
                required
                placeholder="vd: khachhang@sweetiecake.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-4 py-3 pl-10 outline-none focus:border-bakery-chocolate transition"
              />
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block font-semibold text-stone-700 mb-1.5 cursor-pointer"
            >
              Mật khẩu *
            </label>
            <div className="relative">
              <input
                id="login-password"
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

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[44px] py-3.5 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light active:scale-[0.99] transition shadow-warm flex items-center justify-center gap-2 group disabled:opacity-70"
          >
            <span>{isLoading ? "Đang xác thực..." : "Đăng Nhập"}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </form>

        <div className="text-center text-xs text-stone-500 pt-2 border-t border-stone-100">
          Chưa có tài khoản?{" "}
          <Link
            href="/auth/register"
            className="font-bold text-bakery-pink hover:underline"
          >
            Đăng ký ngay
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-stone-500">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
