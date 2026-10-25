"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Printer,
  ArrowLeft,
  Cake,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Truck,
  Sparkles,
} from "lucide-react";
import { formatVND, formatDate, formatDateTime, getPaymentStatusLabel } from "@/lib/formatters";

export default function OrderInvoicePage() {
  const params = useParams();
  const router = useRouter();
  const orderId = (params.id as string)?.toUpperCase();

  const [order, setOrder] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        const data = await res.json();
        if (res.ok && data.success && data.data) {
          setOrder(data.data);
        }
      } catch (err) {
        console.error("Error fetching invoice order:", err);
      } finally {
        setIsLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6 text-stone-500 text-sm">
        Đang tải phiếu xuất xưởng và hóa đơn...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h2 className="font-serif text-xl font-bold text-stone-800">
          Không tìm thấy đơn hàng #{orderId}
        </h2>
        <Link
          href="/"
          className="text-xs font-semibold px-4 py-2 bg-stone-800 text-white rounded-xl"
        >
          Trở về trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bakery-ivory py-8 sm:py-12 print:bg-white print:p-0 print:m-0 text-stone-800 font-sans">
      {/* Action Bar (Hidden on print) */}
      <div className="max-w-3xl mx-auto px-4 mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/orders/${order.id}`}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 transition bg-white px-4 py-2.5 rounded-xl border border-stone-200 shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Theo dõi lộ trình đơn</span>
        </Link>

        <button
          type="button"
          onClick={handlePrint}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-bold hover:bg-bakery-chocolate-light transition shadow-warm"
        >
          <Printer className="w-4 h-4" />
          <span>In Hóa Đơn & Phiếu Giao</span>
        </button>
      </div>

      {/* Invoice Printable Sheet */}
      <div className="max-w-3xl mx-4 sm:mx-auto bg-white rounded-3xl p-5 sm:p-12 border border-stone-200/90 shadow-sm print:shadow-none print:border-none print:p-0 print:m-0 space-y-6 sm:space-y-8">
        {/* Bakery Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-stone-200">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-bakery-chocolate text-bakery-cream flex items-center justify-center font-serif text-xl font-bold shadow-xs">
                S
              </div>
              <div>
                <span className="font-serif text-2xl font-bold tracking-tight text-bakery-chocolate block">
                  Sweetie Cake
                </span>
                <span className="text-[11px] uppercase tracking-widest text-bakery-pink font-semibold">
                  Boutique Pâtisserie Française
                </span>
              </div>
            </div>
            <div className="text-xs text-stone-500 mt-3 space-y-0.5">
              <p>Số 18 Tràng Tiền, Quận Hoàn Kiếm, TP. Hà Nội</p>
              <p>Hotline Đặt Bánh: <strong>1900 8888</strong> &bull; CSKH: <strong>024 3938 8888</strong></p>
              <p>Website: sweetiecake.vn &bull; Email: cskh@sweetiecake.vn</p>
            </div>
          </div>

          <div className="sm:text-right space-y-1">
            <span className="inline-block bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              Phiếu Giao Bánh Xe Lạnh
            </span>
            <h2 className="font-mono text-2xl font-bold text-stone-900 tracking-tight">
              #{order.id}
            </h2>
            <p className="text-xs text-stone-500">
              Ngày lập: {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>

        {/* Customer & Delivery Information Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-bakery-paper p-5 rounded-2xl border border-stone-200/70 text-xs">
          <div className="space-y-1.5">
            <h3 className="font-semibold text-stone-500 uppercase tracking-wider text-xs">
              Thông Tin Khách Nhận Bánh
            </h3>
            <p className="font-bold text-sm text-stone-900">
              {order.customerName}
            </p>
            <p className="text-stone-600">
              <strong>Số điện thoại:</strong> {order.customerPhone}
            </p>
            <p className="text-stone-600 leading-relaxed">
              <strong>Địa chỉ:</strong> {[order.address, order.ward, order.district, order.city].filter(Boolean).join(", ")}
            </p>
          </div>

          <div className="space-y-1.5 sm:border-l sm:border-stone-200/80 sm:pl-6">
            <h3 className="font-semibold text-stone-500 uppercase tracking-wider text-xs">
              Thời Gian Giao & Bảo Quản
            </h3>
            <p className="text-stone-800">
              <strong>Khung giờ hẹn giao:</strong>{" "}
              <span className="font-bold text-bakery-chocolate">
                {order.deliveryTimeSlot}
              </span>
            </p>
            <p className="text-stone-800">
              <strong>Ngày giao:</strong> {order.deliveryDate}
            </p>
            <p className="text-stone-600">
              <strong>Ghi chú giao:</strong> {order.notes || "Giao nguyên vẹn, cẩn thận giữ lạnh"}
            </p>
            <p className="text-stone-600">
              <strong>Phương thức thanh toán:</strong> {order.paymentMethod} (
              <span className="font-semibold text-emerald-700">
                {getPaymentStatusLabel(order.paymentStatus.toLowerCase())}
              </span>
              )
            </p>
          </div>
        </div>

        {/* Order Items Table */}
        <div className="overflow-x-auto print:overflow-visible -mx-2 px-2 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[520px] sm:min-w-0 print:min-w-0 text-left text-xs">
            <thead>
              <tr className="border-b-2 border-stone-800 pb-2 text-stone-700 font-bold uppercase tracking-wider text-xs">
                <th className="py-2.5 pr-2">Sản Phẩm & Quy Cách</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap">Độ Ngọt</th>
                <th className="py-2.5 px-2 text-center whitespace-nowrap">SL</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Đơn Giá</th>
                <th className="py-2.5 pl-2 text-right whitespace-nowrap">Thành Tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {order.items.map((item: any, idx: number) => {
                let cust: any = {};
                try {
                  cust =
                    typeof item.customization === "string"
                      ? JSON.parse(item.customization)
                      : item.customization || {};
                } catch {}

                return (
                  <tr key={idx} className="align-top">
                    <td className="py-3 pr-2">
                      <p className="font-bold text-stone-900">{item.productName}</p>
                      <p className="text-xs text-stone-500 font-medium">
                        Kích thước: {item.variantName}
                      </p>
                      {cust.cakeMessage && (
                        <p className="text-xs text-bakery-chocolate font-semibold italic mt-0.5">
                          Lời chúc: &ldquo;{cust.cakeMessage}&rdquo;
                        </p>
                      )}
                      {cust.candleOption && (
                        <p className="text-xs text-stone-400">
                          Phụ kiện nến: {cust.candleOption}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-2 text-center text-stone-600 whitespace-nowrap">
                      {cust.sweetnessLevel || "50% Tiêu chuẩn"}
                    </td>
                    <td className="py-3 px-2 text-center font-bold text-stone-900 whitespace-nowrap">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-2 text-right text-stone-600 whitespace-nowrap">
                      {formatVND(item.unitPrice)}
                    </td>
                    <td className="py-3 pl-2 text-right font-bold text-stone-900 whitespace-nowrap">
                      {formatVND(item.totalPrice)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pricing Summary */}
        <div className="pt-4 border-t border-stone-200 flex justify-end text-xs">
          <div className="w-full sm:w-72 space-y-2">
            <div className="flex justify-between text-stone-600">
              <span>Tạm tính bánh tươi:</span>
              <span>{formatVND(order.subtotal)}</span>
            </div>

            {order.discountAmount > 0 && (
              <div className="flex justify-between text-rose-600 font-medium">
                <span>Ưu đãi voucher ({order.couponCode || "Giảm giá"}):</span>
                <span>-{formatVND(order.discountAmount)}</span>
              </div>
            )}

            <div className="flex justify-between text-stone-600">
              <span>Phí vận chuyển xe lạnh:</span>
              <span>
                {order.deliveryFee === 0 ? "Miễn phí (Freeship)" : formatVND(order.deliveryFee)}
              </span>
            </div>

            <div className="pt-2 border-t border-stone-800 flex justify-between items-center text-sm">
              <span className="font-bold text-stone-900">Tổng thanh toán:</span>
              <span className="font-serif text-lg font-bold text-bakery-chocolate">
                {formatVND(order.totalAmount)}
              </span>
            </div>

            <div className="text-xs text-stone-400 text-right">
              Đã bao gồm thuế GTGT & hộp bánh mica cao cấp
            </div>
          </div>
        </div>

        {/* Cold-chain & Preservation Notice */}
        <div className="bg-stone-50 border border-stone-200 p-4 rounded-xl text-stone-600 text-xs leading-relaxed flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-stone-800">
              Quy chuẩn bảo quản bánh kem tươi động vật cao cấp:
            </p>
            <p>
              Bánh được nướng và hoàn thiện tươi mới trong ngày. Quý khách vui lòng bảo quản ngăn mát
              tủ lạnh ở nhiệt độ từ <strong>2°C - 6°C</strong> ngay khi nhận bánh để giữ trọn vẹn hương vị
              và cấu trúc kem tươi. Bánh dùng ngon nhất trong vòng <strong>48 giờ</strong>.
            </p>
          </div>
        </div>

        {/* Signatures */}
        <div className="pt-8 border-t border-dashed border-stone-300 grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-6 sm:gap-4 text-center text-xs text-stone-600">
          <div>
            <p className="font-bold text-stone-800">Người Lập Phiếu</p>
            <p className="text-xs text-stone-400 italic">(Ký, họ tên)</p>
            <div className="h-14 sm:h-16" />
          </div>
          <div>
            <p className="font-bold text-stone-800">Nghệ Nhân Bếp</p>
            <p className="text-xs text-stone-400 italic">(Xác nhận mẻ bánh)</p>
            <div className="h-14 sm:h-16" />
          </div>
          <div>
            <p className="font-bold text-stone-800">Tài Xế Xe Lạnh</p>
            <p className="text-xs text-stone-400 italic">(Đảm bảo form bánh)</p>
            <div className="h-14 sm:h-16" />
          </div>
          <div>
            <p className="font-bold text-stone-800">Khách Hàng Ký Nhận</p>
            <p className="text-xs text-stone-400 italic">(Đã nhận đủ & nguyên vẹn)</p>
            <div className="h-14 sm:h-16" />
          </div>
        </div>
      </div>
    </div>
  );
}
