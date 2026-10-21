"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Search,
  Menu,
  X,
  Cake,
  Palette,
  ClipboardList,
  Sparkles,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const router = useRouter();
  const { itemCount, setIsCartOpen } = useCart();
  const { role } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchInput, setShowSearchInput] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setShowSearchInput(false);
      setMobileMenuOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/80 shadow-xs transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          {/* Mobile menu button */}
          <div className="flex items-center lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-stone-700 hover:text-bakery-chocolate hover:bg-stone-100 transition"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>

          {/* Brand Logo */}
          <div className="flex items-center">
            <Link href="/" className="group flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-bakery-chocolate flex items-center justify-center text-bakery-cream shadow-sm group-hover:scale-105 transition">
                <Cake className="w-6 h-6 text-bakery-gold" />
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-2xl font-bold tracking-tight text-bakery-chocolate group-hover:text-bakery-pink transition">
                  Sweetie Cake
                </span>
                <span className="text-[10px] tracking-widest uppercase font-semibold text-stone-500">
                  Haute Pâtisserie & Bakery
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1 font-medium text-sm text-stone-700">
            <Link
              href="/"
              className="px-3.5 py-2 rounded-lg hover:text-bakery-chocolate hover:bg-bakery-cream transition"
            >
              Trang Chủ
            </Link>
            <Link
              href="/products"
              className="px-3.5 py-2 rounded-lg hover:text-bakery-chocolate hover:bg-bakery-cream transition flex items-center gap-1.5"
            >
              <Cake className="w-4 h-4 text-bakery-pink" />
              Thực Đơn Bánh
            </Link>
            <Link
              href="/custom-cake"
              className="px-3.5 py-2 rounded-lg text-bakery-chocolate hover:bg-bakery-pink-light/60 transition flex items-center gap-1.5 font-semibold"
            >
              <Palette className="w-4 h-4 text-bakery-pink" />
              Đặt Bánh Theo Mẫu
              <span className="bg-bakery-pink text-white text-[10px] px-1.5 py-0.2 rounded-full uppercase">
                Hot
              </span>
            </Link>
            <Link
              href="/account/orders"
              className="px-3.5 py-2 rounded-lg hover:text-bakery-chocolate hover:bg-bakery-cream transition flex items-center gap-1.5"
            >
              <ClipboardList className="w-4 h-4 text-stone-500" />
              Theo Dõi Đơn Hàng
            </Link>
            {role === "admin" && (
              <Link
                href="/admin"
                className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 font-semibold hover:bg-amber-200 transition text-xs flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" /> Quản Trị
              </Link>
            )}
          </nav>

          {/* Action Icons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Search Bar */}
            <div className="relative">
              {showSearchInput ? (
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex items-center absolute right-0 top-1/2 -translate-y-1/2 w-64 sm:w-72 bg-white rounded-full border border-bakery-chocolate shadow-warm px-3 py-1.5 z-20"
                >
                  <input
                    type="text"
                    placeholder="Tìm bánh kem, mousse..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                    className="w-full text-xs outline-none bg-transparent text-stone-800 placeholder-stone-400"
                  />
                  <button
                    type="submit"
                    className="p-1 text-bakery-chocolate hover:text-bakery-pink transition"
                    aria-label="Xác nhận tìm kiếm"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSearchInput(false)}
                    className="p-1 text-stone-400 hover:text-stone-700 transition"
                    aria-label="Đóng tìm kiếm"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => setShowSearchInput(true)}
                  className="p-2.5 rounded-full text-stone-700 hover:bg-bakery-cream hover:text-bakery-chocolate transition"
                  aria-label="Tìm kiếm sản phẩm"
                >
                  <Search className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Shopping Cart Drawer Trigger */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2.5 rounded-full bg-bakery-cream text-bakery-chocolate hover:bg-bakery-pink-light hover:text-bakery-chocolate transition flex items-center gap-2 group"
              aria-label="Xem giỏ hàng"
            >
              <ShoppingBag className="w-5 h-5 group-hover:scale-110 transition-transform" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-bakery-pink text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-sm animate-pulse">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-white px-4 pt-3 pb-6 space-y-2 animate-in slide-in-from-top-2 duration-200">
          <form onSubmit={handleSearchSubmit} className="mb-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Tìm loại bánh bạn thích..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 pl-10 text-sm outline-none focus:border-bakery-chocolate"
              />
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </form>

          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-stone-800 font-medium hover:bg-bakery-cream"
          >
            Trang Chủ
          </Link>
          <Link
            href="/products"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-stone-800 font-medium hover:bg-bakery-cream"
          >
            <Cake className="w-4 h-4 text-bakery-pink" />
            Thực Đơn Bánh
          </Link>
          <Link
            href="/custom-cake"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between px-3 py-2.5 rounded-lg text-bakery-chocolate font-semibold bg-bakery-pink-light/50"
          >
            <span className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-bakery-pink" />
              Đặt Bánh Theo Mẫu
            </span>
            <span className="bg-bakery-pink text-white text-[10px] px-2 py-0.5 rounded-full uppercase">
              Hot
            </span>
          </Link>
          <Link
            href="/account/orders"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-stone-800 font-medium hover:bg-bakery-cream"
          >
            <ClipboardList className="w-4 h-4 text-stone-500" />
            Lịch Sử Đơn Hàng & Tra Cứu
          </Link>
          {role === "admin" && (
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-amber-900 font-semibold bg-amber-100"
            >
              <Sparkles className="w-4 h-4" /> Bảng Quản Trị (Admin Panel)
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
