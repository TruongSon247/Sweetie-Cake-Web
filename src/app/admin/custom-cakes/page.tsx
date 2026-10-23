"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  Palette,
  Phone,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Edit,
  X,
} from "lucide-react";
import { StorageService } from "@/lib/storage";
import { CustomCakeRequest } from "@/lib/types";
import { formatVND, formatDate } from "@/lib/formatters";
import { useToast } from "@/context/ToastContext";

export default function AdminCustomCakesPage() {
  const [requests, setRequests] = useState<CustomCakeRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState<CustomCakeRequest | null>(null);
  const [quotePrice, setQuotePrice] = useState<number>(0);
  const [quoteStatus, setQuoteStatus] = useState<CustomCakeRequest["status"]>("quoted");
  const [adminNote, setAdminNote] = useState<string>("");
  const toast = useToast();

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/custom-cakes");
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        const mapped = data.data.map((r: any) => ({
          ...r,
          status: (r.status?.toLowerCase() || "pending_quote") as any,
          createdAt: typeof r.createdAt === "string" ? r.createdAt : new Date(r.createdAt).toISOString(),
        }));
        setRequests(mapped);
      } else {
        toast.error(
          "Không thể tải danh sách yêu cầu",
          data.message || "Vui lòng đăng nhập với tài khoản Quản trị viên."
        );
        setRequests([]);
      }
    } catch (err) {
      console.error("Error loading custom cake requests:", err);
      toast.error("Lỗi kết nối", "Không thể tải danh sách yêu cầu từ máy chủ.");
      setRequests([]);
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const openQuoteModal = (req: CustomCakeRequest) => {
    setSelectedReq(req);
    setQuotePrice(req.quotedPrice || req.budgetEstimate);
    setQuoteStatus(req.status === "pending_quote" ? "quoted" : req.status);
    setAdminNote(req.adminNotes || "");
  };

  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;

    try {
      const res = await fetch(`/api/custom-cakes/${selectedReq.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quotedPrice: Number(quotePrice),
          status: quoteStatus.toUpperCase(),
          adminNotes: adminNote,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(
          "Cập nhật báo giá thành công!",
          `Mã yêu cầu #${selectedReq.id} đã cập nhật giá: ${formatVND(quotePrice)}`
        );
        await loadRequests();
        StorageService.updateCustomRequestQuote(
          selectedReq.id,
          Number(quotePrice),
          quoteStatus,
          adminNote
        );
        setSelectedReq(null);
      } else {
        toast.error("Cập nhật thất bại", data.message || "Lỗi máy chủ khi cập nhật báo giá.");
      }
    } catch (err) {
      console.error("Error saving custom cake quote:", err);
      toast.error("Lỗi kết nối máy chủ", "Không thể cập nhật báo giá lúc này.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
          Yêu Cầu Thiết Kế Bánh Riêng
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">
          Duyệt các mẫu bánh độc bản do khách hàng đặt, kiểm tra ảnh tham khảo và gửi báo giá chính thức.
        </p>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-bakery-paper border-b border-stone-200 text-stone-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="p-4">Mã & Ngày Gửi</th>
                <th className="p-4">Khách Hàng & Liên Hệ</th>
                <th className="p-4">Dịp & Quy Mô Bánh</th>
                <th className="p-4">Hương Vị & Kiểu Dáng</th>
                <th className="p-4">Ảnh Mẫu</th>
                <th className="p-4">Dự Toán / Báo Giá</th>
                <th className="p-4">Trạng Thái</th>
                <th className="p-4 text-right">Hành Động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-stone-400">
                    Đang tải danh sách yêu cầu từ máy chủ...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-stone-400">
                    Chưa có yêu cầu làm bánh nào từ khách hàng.
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr key={req.id} className="hover:bg-stone-50/60 transition">
                    <td className="p-4">
                      <span className="font-mono font-bold text-bakery-chocolate text-sm">
                        #{req.id}
                      </span>
                      <span className="text-[11px] text-stone-400 block mt-0.5">
                        {formatDate(req.createdAt)}
                      </span>
                    </td>

                    <td className="p-4">
                      <p className="font-semibold text-stone-900">
                        {req.customerName}
                      </p>
                      <a
                        href={`tel:${req.customerPhone}`}
                        className="text-stone-500 hover:text-bakery-pink flex items-center gap-1 mt-0.5"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{req.customerPhone}</span>
                      </a>
                    </td>

                    <td className="p-4">
                      <p className="font-bold text-stone-800">{req.occasion}</p>
                      <p className="text-stone-500">{req.tiers} ({req.servingsGuests})</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        Ngày nhận: {req.desiredDeliveryDate}
                      </p>
                    </td>

                    <td className="p-4 max-w-xs">
                      <p className="font-medium text-stone-800 truncate">
                        {req.flavor}
                      </p>
                      <p className="text-stone-500 truncate">{req.frostingStyle}</p>
                      {req.messageOnCake && (
                        <p className="text-[11px] text-bakery-chocolate italic truncate">
                          Chữ: &ldquo;{req.messageOnCake}&rdquo;
                        </p>
                      )}
                    </td>

                    <td className="p-4">
                      {req.referenceImageUrl ? (
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden border">
                          <Image
                            src={req.referenceImageUrl}
                            alt="Ảnh mẫu"
                            fill
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <span className="text-stone-400 text-[11px]">Không có</span>
                      )}
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      <p className="text-stone-500 text-[11px]">
                        Dự toán: {formatVND(req.budgetEstimate)}
                      </p>
                      {req.quotedPrice ? (
                        <p className="font-bold text-emerald-700 text-sm">
                          Giá báo: {formatVND(req.quotedPrice)}
                        </p>
                      ) : (
                        <span className="text-amber-600 font-semibold text-[11px]">
                          Chưa báo giá
                        </span>
                      )}
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          req.status === "confirmed"
                            ? "bg-emerald-100 text-emerald-800"
                            : req.status === "quoted"
                            ? "bg-blue-100 text-blue-800"
                            : req.status === "rejected"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {req.status === "confirmed"
                          ? "Đã chốt đơn"
                          : req.status === "quoted"
                          ? "Đã báo giá"
                          : req.status === "rejected"
                          ? "Từ chối"
                          : "Chờ báo giá"}
                      </span>
                    </td>

                    <td className="p-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => openQuoteModal(req)}
                        className="px-3 py-1.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition shadow-xs"
                      >
                        Báo giá & Note
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quote & Review Modal */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-900/50 backdrop-blur-xs"
            onClick={() => setSelectedReq(null)}
          />
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="font-serif font-bold text-lg text-stone-900">
                Xử Lý Yêu Cầu #{selectedReq.id}
              </h3>
              <button
                onClick={() => setSelectedReq(null)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuote} className="space-y-4 text-xs">
              <div className="p-3 rounded-2xl bg-bakery-paper border space-y-1.5 text-stone-600">
                <p>
                  Khách hàng: <strong>{selectedReq.customerName}</strong> &bull; SĐT:{" "}
                  <strong>{selectedReq.customerPhone}</strong>
                </p>
                <p>
                  Dịp kỷ niệm: <strong>{selectedReq.occasion}</strong> ({selectedReq.tiers})
                </p>
                <p>
                  Hương vị: <strong>{selectedReq.flavor}</strong>
                </p>
                {selectedReq.messageOnCake && (
                  <p>
                    Chữ viết: <em>&ldquo;{selectedReq.messageOnCake}&rdquo;</em>
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Giá báo chính thức cho khách (VND) *
                </label>
                <input
                  type="number"
                  required
                  min={100000}
                  step={50000}
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(Number(e.target.value))}
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate text-sm font-bold text-bakery-chocolate"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Cập nhật trạng thái yêu cầu
                </label>
                <select
                  value={quoteStatus}
                  onChange={(e) =>
                    setQuoteStatus(e.target.value as CustomCakeRequest["status"])
                  }
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate bg-white font-medium"
                >
                  <option value="pending_quote">Chờ báo giá</option>
                  <option value="quoted">Đã báo giá qua Zalo/Điện thoại</option>
                  <option value="confirmed">Khách đã chốt đơn & cọc</option>
                  <option value="rejected">Từ chối / Khách huỷ yêu cầu</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Ghi chú nội bộ của thợ bánh
                </label>
                <textarea
                  rows={2}
                  placeholder="Ghi chú màu sắc hoa, phụ kiện, thỏa thuận với khách..."
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  className="w-full border border-stone-200 rounded-xl p-3 outline-none focus:border-bakery-chocolate"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setSelectedReq(null)}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-bakery-chocolate text-white font-semibold hover:bg-bakery-chocolate-light transition shadow-sm"
                >
                  Lưu & Cập Nhật
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
