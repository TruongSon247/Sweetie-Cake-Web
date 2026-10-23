"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Cake,
  Mail,
  Phone,
  MapPin,
  Clock,
  Sparkles,
  Truck,
  HeartHandshake,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

export default function Footer() {
  const [email, setEmail] = useState("");
  const toast = useToast();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      toast.error("Vui lòng nhập email hợp lệ!");
      return;
    }
    toast.success(
      "Đăng ký thành công!",
      "Cảm ơn bạn! Sweetie Cake đã gửi tặng voucher giảm 10% đến email của bạn."
    );
    setEmail("");
  };

  return (
    <footer className="bg-bakery-chocolate text-bakery-cream pt-16 pb-12 border-t border-bakery-chocolate-light overflow-x-hidden">
      {/* Brand Value Pillars */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-bakery-gold/20 flex items-center justify-center shrink-0 text-bakery-gold">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-sm text-white">
                100% Nguyên Liệu Thượng Hạng
              </h4>
              <p className="text-xs text-bakery-cream/80 mt-1 leading-relaxed">
                Bơ sữa Elle & Vire Pháp, Chocolate Valrhona, dâu tươi VietGAP loại 1.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-bakery-gold/20 flex items-center justify-center shrink-0 text-bakery-gold">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-sm text-white">
                Bánh Mới Nướng Trong Ngày
              </h4>
              <p className="text-xs text-bakery-cream/80 mt-1 leading-relaxed">
                Làm tươi theo đơn đặt, hoàn toàn không sử dụng chất bảo quản hoá học.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-bakery-gold/20 flex items-center justify-center shrink-0 text-bakery-gold">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-sm text-white">
                Giao Xe Lạnh Chuyên Dụng
              </h4>
              <p className="text-xs text-bakery-cream/80 mt-1 leading-relaxed">
                Đảm bảo bánh nguyên vẹn hoàn hảo, nhiệt độ 2-6°C suốt lộ trình.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-bakery-gold/20 flex items-center justify-center shrink-0 text-bakery-gold">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-sm text-white">
                Bảo Hành Hài Lòng 100%
              </h4>
              <p className="text-xs text-bakery-cream/80 mt-1 leading-relaxed">
                Đổi bánh mới hoặc hoàn tiền ngay lập tức nếu bánh lỗi hoặc biến dạng khi giao.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/10">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-bakery-gold flex items-center justify-center text-bakery-chocolate">
                <Cake className="w-5 h-5" />
              </div>
              <span className="font-serif text-2xl font-bold tracking-tight text-white">
                Sweetie Cake
              </span>
            </div>
            <p className="text-xs text-bakery-cream/85 leading-relaxed max-w-sm">
              Tiệm bánh thủ công phong cách Pháp cao cấp tại Việt Nam. Chúng tôi trân quý từng khoảnh khắc sum vầy bằng những chiếc bánh tròn vị yêu thương.
            </p>

            <div className="space-y-2 text-xs text-bakery-cream/85 pt-2">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-bakery-gold shrink-0 mt-0.5" />
                <span>
                  <strong>Hồ Chí Minh:</strong> 128 Lê Lợi, P. Bến Nghé, Quận 1
                </span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-bakery-gold shrink-0 mt-0.5" />
                <span>
                  <strong>Hà Nội:</strong> 45 Lý Thường Kiệt, P. Hàng Bài, Q. Hoàn Kiếm
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-bakery-gold shrink-0" />
                <span>Hotline: 1900 8888 &bull; 028 3822 8888</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-bakery-gold shrink-0" />
                <span>Mở cửa: 07:30 - 22:00 tất cả các ngày trong tuần</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-serif font-bold text-sm text-white mb-4 tracking-wide uppercase">
              Thực Đơn Bánh
            </h4>
            <ul className="space-y-2.5 text-xs text-bakery-cream/85">
              <li>
                <Link
                  href="/products?category=banh-sinh-nhat"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Bánh Sinh Nhật Sang Trọng
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=banh-mousse-entremet"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Mousse & Entremet Tráng Gương
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=banh-cuoi-ky-niem"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Bánh Cưới & Lễ Kỷ Niệm
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=banh-healthy-diet"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Bánh Healthy Ăn Kiêng
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=banh-mini-bento"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Bánh Mini Bento Hàn Quốc
                </Link>
              </li>
              <li>
                <Link
                  href="/custom-cake"
                  className="inline-block py-0.5 hover:text-bakery-gold transition text-bakery-pink font-semibold"
                >
                  Thiết Kế Bánh Riêng Độc Bản
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h4 className="font-serif font-bold text-sm text-white mb-4 tracking-wide uppercase">
              Hỗ Trợ Khách Hàng
            </h4>
            <ul className="space-y-2.5 text-xs text-bakery-cream/85">
              <li>
                <Link
                  href="/account/orders"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Tra Cứu Tiến Độ Đơn Hàng
                </Link>
              </li>
              <li>
                <a
                  href="#faq"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Câu Hỏi Thường Gặp (FAQ)
                </a>
              </li>
              <li>
                <a
                  href="#faq"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Chính Sách Giao Hàng & Bảo Quản
                </a>
              </li>
              <li>
                <a
                  href="#faq"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Chính Sách Hoàn Tiền & Đổi Trả
                </a>
              </li>
              <li>
                <a
                  href="#faq"
                  className="inline-block py-0.5 hover:text-bakery-gold transition"
                >
                  Hóa Đơn Điện Tử VAT Doanh Nghiệp
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter Subscription */}
          <div>
            <h4 className="font-serif font-bold text-sm text-white mb-4 tracking-wide uppercase">
              Nhận Ưu Đãi & Tin Mới
            </h4>
            <p className="text-xs text-bakery-cream/85 mb-3 leading-relaxed">
              Đăng ký để nhận voucher giảm 10% cho đơn hàng đầu tiên và thông tin bánh theo mùa.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2">
              <div className="relative">
                <input
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  aria-label="Địa chỉ email nhận ưu đãi"
                  placeholder="Nhập email của bạn..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] bg-white/10 border border-white/20 rounded-xl px-3.5 py-2.5 pr-9 text-xs text-white placeholder-bakery-cream/60 outline-none focus:border-bakery-gold"
                />
                <Mail className="w-4 h-4 text-bakery-cream/50 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 bg-bakery-gold text-bakery-chocolate font-bold text-xs rounded-xl hover:bg-bakery-gold-light active:scale-[0.98] transition shadow-sm"
              >
                Đăng Ký Ngay
              </button>
            </form>
          </div>
        </div>

        {/* Bottom copyright & payment methods */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-bakery-cream/75 text-center sm:text-left">
          <p>
            &copy; {new Date().getFullYear()} Sweetie Cake Boutique. All rights reserved. GPKD số: 0314892011 do Sở KH&ĐT TP.HCM cấp.
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            <span className="text-xs">Phương thức thanh toán:</span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-[11px] font-bold">
              VietQR
            </span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-[11px] font-bold">
              MoMo
            </span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-[11px] font-bold">
              ZaloPay
            </span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-[11px] font-bold">
              VISA / ATM
            </span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-[11px] font-bold">
              COD
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
