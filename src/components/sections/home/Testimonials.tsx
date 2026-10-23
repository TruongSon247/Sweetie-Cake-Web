"use client";

import React from "react";
import { Star, CheckCircle2 } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import Badge from "@/components/ui/Badge";

export default function Testimonials() {
  const reviews = [
    {
      id: 1,
      name: "Chị Minh Thư",
      role: "Khách hàng thân thiết (Quận 2, TP.HCM)",
      cake: "Strawberry Chantilly Crown - Size 18cm",
      text: "Chiếc bánh sinh nhật đẹp xuất sắc ngoài mong đợi! Kem tươi béo ngậy mà không hề ngấy, dâu tây ngọt thơm mọng nước. Cả nhà mình ai cũng tấm tắc khen ngon. Đóng gói hộp kính thắt ruy băng cực kỳ sang trọng.",
      rating: 5,
      date: "14/10/2026",
    },
    {
      id: 2,
      name: "Anh Hoàng Nam & Mai",
      role: "Bánh cưới kỷ niệm (Hoàn Kiếm, Hà Nội)",
      cake: "Royal Ivory Floral Celebration - 3 Tầng",
      text: "Đội ngũ Sweetie Cake hỗ trợ giao bánh tận sảnh tiệc cưới và set up rất cẩn thận, đúng giờ. Khách mời dự tiệc đều hỏi địa chỉ đặt bánh. Vị chocolate Valrhona và cốt red velvet đậm đà khó quên!",
      rating: 5,
      date: "08/10/2026",
    },
    {
      id: 3,
      name: "Bạn Thanh Hằng",
      role: "Khách hàng sinh nhật (Bình Thạnh, TP.HCM)",
      cake: "Pastel Lavender Bento Cake 10cm",
      text: "Bánh bento siêu xinh xắn, viết chữ nắn nót chuẩn chỉnh từng nét. Tặng bạn thân mà bạn ấy thích mê chụp ảnh check-in suốt buổi. Chắc chắn sẽ quay lại ủng hộ tiệm dài dài!",
      rating: 5,
      date: "02/10/2026",
    },
  ];

  return (
    <section className="py-16 lg:py-20 bg-bakery-paper">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-bakery-pink text-xs font-bold uppercase tracking-widest block mb-1">
            Đánh Giá Thực Tế
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-bakery-chocolate">
            Cảm Nhận Từ Khách Hàng
          </h2>
          <p className="text-bakery-muted text-xs sm:text-sm mt-2">
            Hơn 2.500+ khách hàng đã tin tưởng lựa chọn Sweetie Cake cho những ngày kỷ niệm đặc biệt.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.map((rev, idx) => (
            <Reveal key={rev.id} delayMs={idx * 70} className="h-full">
              <div className="p-6 rounded-2xl bg-white border border-stone-200/80 shadow-xs hover:shadow-luxury hover:-translate-y-1 transition-all duration-300 ease-out flex flex-col justify-between h-full">
                <div>
                  {/* Stars and date */}
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className="flex text-amber-400"
                      aria-label={`Đánh giá ${rev.rating} trên 5 sao`}
                    >
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star
                          key={i}
                          className="w-4 h-4 fill-amber-400 stroke-amber-400"
                        />
                      ))}
                    </div>
                    <span className="text-xs text-bakery-muted">{rev.date}</span>
                  </div>

                  {/* Cake purchased tag */}
                  <div className="mb-3">
                    <Badge variant="default">{rev.cake}</Badge>
                  </div>

                  {/* Review body */}
                  <p className="text-stone-600 text-xs sm:text-sm leading-relaxed italic">
                    &ldquo;{rev.text}&rdquo;
                  </p>
                </div>

                {/* Reviewer info */}
                <div className="pt-4 mt-4 border-t border-stone-100 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-xs sm:text-sm text-stone-900">
                      {rev.name}
                    </h3>
                    <p className="text-xs text-bakery-muted">{rev.role}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-emerald-700 font-medium shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Đã mua hàng</span>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
