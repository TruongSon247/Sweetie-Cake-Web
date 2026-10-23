"use client";

import React, { useState, useEffect } from "react";
import { Plus, Check, Copy } from "lucide-react";
import { COUPONS } from "@/data/coupons";
import { Coupon } from "@/lib/types";
import { formatVND } from "@/lib/formatters";
import { useToast } from "@/context/ToastContext";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>(COUPONS);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const toast = useToast();

  const [newCode, setNewCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState(15);
  const [minSpend, setMinSpend] = useState(300000);
  const [desc, setDesc] = useState("");

  const loadCoupons = async () => {
    try {
      const res = await fetch("/api/coupons");
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data) && data.data.length > 0) {
        const mapped = data.data.map((c: any) => ({
          code: c.code,
          discountType: c.discountType.toLowerCase() as any,
          discountValue: c.discountValue,
          minSpend: c.minSpend,
          maxDiscount: c.maxDiscount || undefined,
          description: c.description,
        }));
        setCoupons(mapped);
      }
    } catch {}
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  useEffect(() => {
    if (!isAddOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAddOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAddOpen]);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Đã sao chép mã "${code}"!`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) {
      toast.error("Vui lòng nhập mã code!");
      return;
    }

    const payload = {
      code: newCode.trim().toUpperCase(),
      discountType: discountType.toUpperCase() as "PERCENT" | "FIXED",
      discountValue: Number(discountValue),
      minSpend: Number(minSpend),
      description:
        desc.trim() ||
        (discountType === "percent"
          ? `Giảm ${discountValue}% cho đơn từ ${formatVND(minSpend)}`
          : `Giảm ${formatVND(discountValue)} cho đơn từ ${formatVND(minSpend)}`),
    };

    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Tạo mã ưu đãi thành công!", payload.code);
        loadCoupons();
        setIsAddOpen(false);
        setNewCode("");
        setDesc("");
        return;
      } else {
        toast.error("Không thể tạo mã", data.message);
        return;
      }
    } catch {}

    const created: Coupon = {
      code: newCode.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      minSpend: Number(minSpend),
      description: payload.description,
    };

    setCoupons((prev) => [created, ...prev]);
    setIsAddOpen(false);
    toast.success("Tạo mã ưu đãi thành công!", created.code);

    setNewCode("");
    setDesc("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
            Mã Giảm Giá &amp; Voucher Khuyến Mãi
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Quản lý các chương trình ưu đãi, voucher giảm phần trăm hoặc chiết khấu cố định.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition shadow-warm flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo Mã Mới</span>
        </button>
      </div>

      {/* Coupons Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {coupons.map((coupon) => (
          <div
            key={coupon.code}
            className="p-6 rounded-3xl bg-white border border-stone-200/80 shadow-sm hover:border-bakery-chocolate/30 transition-all flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-base font-bold text-bakery-chocolate bg-bakery-cream px-3 py-1 rounded-xl tracking-wider">
                  {coupon.code}
                </span>
                <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase">
                  Đang hoạt động
                </span>
              </div>

              <p className="font-serif text-lg font-bold text-stone-900">
                {coupon.discountType === "percent"
                  ? `Giảm ${coupon.discountValue}%`
                  : `Giảm ${formatVND(coupon.discountValue)}`}
              </p>

              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                {coupon.description}
              </p>
            </div>

            <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs gap-2">
              <span className="text-stone-500">
                Đơn tối thiểu: <strong className="tabular-nums">{formatVND(coupon.minSpend)}</strong>
              </span>

              <button
                type="button"
                onClick={() => handleCopy(coupon.code)}
                className="min-h-[44px] px-3 py-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-bakery-chocolate hover:text-bakery-pink hover:bg-stone-50 transition"
              >
                {copiedCode === coupon.code ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600">Đã chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Coupon Modal */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-coupon-modal-title"
        >
          <div
            className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm"
            onClick={() => setIsAddOpen(false)}
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <h3
              id="add-coupon-modal-title"
              className="font-serif font-bold text-lg text-stone-900 pb-3 border-b border-stone-100"
            >
              Tạo Mã Ưu Đãi Mới
            </h3>

            <form onSubmit={handleCreateCoupon} className="space-y-4 text-xs">
              <div>
                <label
                  htmlFor="coupon-code-input"
                  className="block font-semibold text-stone-700 mb-1"
                >
                  Mã Voucher (Code) *
                </label>
                <input
                  id="coupon-code-input"
                  type="text"
                  required
                  placeholder="Ví dụ: BANHMOI20, TRIAN50K..."
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  className="w-full min-h-[44px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate font-mono uppercase text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="coupon-type-select"
                    className="block font-semibold text-stone-700 mb-1"
                  >
                    Loại giảm giá
                  </label>
                  <select
                    id="coupon-type-select"
                    value={discountType}
                    onChange={(e) =>
                      setDiscountType(e.target.value as "percent" | "fixed")
                    }
                    className="w-full min-h-[44px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate bg-white"
                  >
                    <option value="percent">Phần trăm (%)</option>
                    <option value="fixed">Số tiền cố định (₫)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="coupon-value-input"
                    className="block font-semibold text-stone-700 mb-1"
                  >
                    Mức giảm *
                  </label>
                  <input
                    id="coupon-value-input"
                    type="number"
                    required
                    min={1}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    className="w-full min-h-[44px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="coupon-minspend-input"
                  className="block font-semibold text-stone-700 mb-1"
                >
                  Đơn hàng tối thiểu (VND)
                </label>
                <input
                  id="coupon-minspend-input"
                  type="number"
                  min={0}
                  step={50000}
                  value={minSpend}
                  onChange={(e) => setMinSpend(Number(e.target.value))}
                  className="w-full min-h-[44px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                />
              </div>

              <div>
                <label
                  htmlFor="coupon-desc-input"
                  className="block font-semibold text-stone-700 mb-1"
                >
                  Mô tả ưu đãi
                </label>
                <input
                  id="coupon-desc-input"
                  type="text"
                  placeholder="Ví dụ: Giảm 15% mừng sinh nhật..."
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full min-h-[44px] border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold hover:bg-stone-50 transition"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-bakery-chocolate text-white font-semibold hover:bg-bakery-chocolate-light transition shadow-sm"
                >
                  Tạo Mã
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
