"use client";

import React, { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import Reveal from "@/components/ui/Reveal";

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: "Tôi cần đặt bánh trước bao lâu để đảm bảo bánh tươi ngon nhất?",
      a: "Đối với các dòng bánh tiêu chuẩn (Strawberry Chantilly, Mousse, Bento), tiệm hỗ trợ làm tươi và giao nhanh từ 2 - 4 tiếng. Với bánh cưới nhiều tầng hoặc mẫu thiết kế riêng phức tạp, bạn vui lòng đặt trước 1 - 2 ngày để nghệ nhân chuẩn bị hoa đường và phụ kiện hoàn hảo nhất.",
    },
    {
      q: "Bánh được vận chuyển như thế nào? Có bị chảy kem hoặc biến dạng không?",
      a: "Sweetie Cake sử dụng dịch vụ giao xe lạnh điều hòa chuyên dụng đối với bánh kem tươi và bánh tầng. Tài xế được đào tạo chuyên nghiệp về kỹ năng cố định bánh. Bánh được cam kết nguyên vẹn 100% khi tới tay khách hàng.",
    },
    {
      q: "Tôi có thể yêu cầu viết chữ lên bánh và giảm độ ngọt không?",
      a: "Hoàn toàn miễn phí! Khi chọn bánh vào giỏ hàng, bạn có thể điền nội dung chữ viết lên bánh (tối đa 30 ký tự) và chọn mức độ ngọt mong muốn: 30% (Ít ngọt), 50% (Tiêu chuẩn), hoặc 70% (Đậm đà).",
    },
    {
      q: "Đơn hàng bánh đã bao gồm nến, dao cắt bánh và phụ kiện tiệc chưa?",
      a: "Mỗi chiếc bánh giao đi đều được Sweetie Cake tặng kèm miễn phí 01 bộ dao cắt bánh cao cấp, đĩa ăn bánh, thìa gỗ và nến sinh nhật nghệ thuật xinh xắn. Bạn không cần phải mua thêm bất kỳ phụ kiện nào.",
    },
    {
      q: "Chính sách bảo hành và đổi trả của tiệm như thế nào?",
      a: "Nếu bánh khi giao tới có bất kỳ dấu hiệu bị xô lệch, hỏng phom hoặc không đúng mẫu yêu cầu, bạn có quyền từ chối nhận hàng. Sweetie Cake sẽ làm lại ngay lập tức một chiếc bánh mới trong vòng 90 phút hoặc hoàn tiền 100% không phát sinh chi phí.",
    },
  ];

  return (
    <section
      id="faq"
      className="py-16 lg:py-20 bg-white border-t border-stone-200/60"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-1.5 text-bakery-pink text-xs font-bold uppercase tracking-widest mb-1">
              <HelpCircle className="w-4 h-4" />
              <span>Giải Đáp Thắc Mắc</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-bakery-chocolate">
              Câu Hỏi Thường Gặp
            </h2>
            <p className="text-bakery-muted text-xs sm:text-sm mt-2">
              Mọi thông tin cần biết để bạn an tâm tận hưởng dịch vụ bánh tại Sweetie Cake
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              const btnId = `faq-btn-${idx}`;
              const panelId = `faq-panel-${idx}`;

              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-stone-200/90 overflow-hidden shadow-2xs transition-colors duration-200"
                >
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full min-h-[52px] p-4 sm:p-5 text-left flex items-center justify-between gap-4 bg-bakery-paper hover:bg-bakery-cream/60 transition font-semibold text-sm sm:text-base text-stone-900"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-stone-500 shrink-0 transition-transform duration-300 ${
                        isOpen ? "rotate-180 text-bakery-pink" : ""
                      }`}
                    />
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="p-4 sm:p-5 bg-white text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100">
                        {faq.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
