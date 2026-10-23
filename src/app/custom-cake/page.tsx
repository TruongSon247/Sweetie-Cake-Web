"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Palette,
  Sparkles,
  Upload,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import confetti from "canvas-confetti";
import { StorageService } from "@/lib/storage";
import { formatVND } from "@/lib/formatters";
import { useToast } from "@/context/ToastContext";

export default function CustomCakePage() {
  const toast = useToast();

  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [occasion, setOccasion] = useState("Sinh nhật");
  const [servingsGuests, setServingsGuests] = useState("10 - 15 người (1 Tầng lớn)");
  const [tiers, setTiers] = useState("1 Tầng");
  const [flavor, setFlavor] = useState("Chocolate Valrhona 70% & Vani");
  const [filling, setFilling] = useState("Dâu tây tươi Đà Lạt & Kem sữa");
  const [frostingStyle, setFrostingStyle] = useState("Kem bơ Hàn Quốc hoa nặn");
  const [messageOnCake, setMessageOnCake] = useState("");
  const [desiredDeliveryDate, setDesiredDeliveryDate] = useState("");
  const [desiredDeliveryTime, setDesiredDeliveryTime] = useState("14:00 - 17:00");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submittedRequestId, setSubmittedRequestId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // AI Assistant states
  const [aiPrompt, setAiPrompt] = useState("");
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [aiBreakdown, setAiBreakdown] = useState<{
    baseTiersCost: number;
    frostingCost: number;
    decorCost: number;
    deliveryFee: number;
  } | null>(null);
  const [aiTechNotes, setAiTechNotes] = useState<string[]>([]);

  // Dynamic estimated price calculation based on user selections
  const baseTiersPrice =
    tiers === "1 Tầng"
      ? 550000
      : tiers === "2 Tầng"
      ? 1450000
      : tiers === "3 Tầng"
      ? 2850000
      : 750000;

  const frostingDelta =
    frostingStyle === "Fondant nghệ thuật 3D"
      ? 300000
      : frostingStyle === "Hoa tươi hữu cơ cao cấp"
      ? 200000
      : frostingStyle === "Tráng gương Mirror Glaze & Dát vàng"
      ? 250000
      : 0;

  const estimatedTotal = baseTiersPrice + frostingDelta;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Ảnh tải lên tối đa 5MB!");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        toast.success("Đã tải lên ảnh mẫu thành công!");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAiSuggest = async () => {
    if (!aiPrompt.trim() && !imagePreview) {
      toast.error("Vui lòng nhập mô tả ý tưởng hoặc tải lên ảnh mẫu bánh!");
      return;
    }

    setIsAiAnalyzing(true);
    try {
      const res = await fetch("/api/ai/custom-cake-suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          imageBase64: imagePreview || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.data) {
        const s = data.data;
        if (s.occasion) setOccasion(s.occasion);
        if (s.servingsGuests) setServingsGuests(s.servingsGuests);
        if (s.tiers) setTiers(s.tiers);
        if (s.flavor) setFlavor(s.flavor);
        if (s.filling) setFilling(s.filling);
        if (s.frostingStyle) setFrostingStyle(s.frostingStyle);
        if (s.messageOnCake) setMessageOnCake(s.messageOnCake);
        if (s.chefAdvice) setAiAdvice(s.chefAdvice);
        if (s.breakdown) setAiBreakdown(s.breakdown);
        if (s.technicalNotes) setAiTechNotes(s.technicalNotes);

        toast.success(
          "AI phân tích thành công!",
          "Đã tự động tính toán kết cấu, dự toán chi phí và điền thông số bánh."
        );
      } else {
        toast.error("Phân tích thất bại", data.message);
      }
    } catch {
      toast.error("Lỗi kết nối khi phân tích ý tưởng bánh.");
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  const triggerSuccessConfetti = () => {
    if (
      typeof window !== "undefined" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      try {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.7 },
          ticks: 85,
          disableForReducedMotion: true,
        });
        setTimeout(() => {
          try {
            confetti.reset();
          } catch {}
        }, 450);
      } catch {}
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (submittingRef.current || isSubmitting) {
      return;
    }

    if (activeStep < 3) {
      setActiveStep((prev) => (prev === 1 ? 2 : 3));
      return;
    }

    if (!customerName.trim() || !customerPhone.trim() || !desiredDeliveryDate) {
      toast.error("Vui lòng điền đầy đủ Họ tên, SĐT và Ngày giao mong muốn!");
      return;
    }

    submittingRef.current = true;
    if (submitBtnRef.current) {
      submitBtnRef.current.disabled = true;
    }
    setIsSubmitting(true);

    const payload = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim() || undefined,
      occasion,
      servingsGuests,
      tiers,
      flavor,
      filling,
      frostingStyle,
      messageOnCake: messageOnCake.trim() || undefined,
      desiredDeliveryDate,
      desiredDeliveryTime,
      referenceImageUrl: imagePreview || undefined,
      budgetEstimate: estimatedTotal,
    };

    try {
      const res = await fetch("/api/custom-cakes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.data?.id) {
        submittingRef.current = false;
        setIsSubmitting(false);
        toast.error(
          "Không thể gửi yêu cầu",
          data.message ||
            "Đã xảy ra lỗi khi gửi yêu cầu làm bánh. Vui lòng kiểm tra lại thông tin và thử lại!"
        );
        return;
      }

      const realId = data.data.id;
      const customReq = {
        id: realId,
        createdAt: data.data.createdAt || new Date().toISOString(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || "khachhang@example.com",
        occasion,
        servingsGuests,
        tiers,
        flavor,
        filling,
        frostingStyle,
        messageOnCake: messageOnCake.trim(),
        desiredDeliveryDate,
        desiredDeliveryTime,
        referenceImageUrl: imagePreview || undefined,
        budgetEstimate: estimatedTotal,
        status: "pending_quote" as const,
        adminNotes: undefined,
      };

      StorageService.saveCustomRequest(customReq);
      triggerSuccessConfetti();
      setSubmittedRequestId(realId);
      setIsSubmitting(false);
      toast.success(
        "Gửi yêu cầu thiết kế bánh thành công!",
        `Mã yêu cầu của bạn là: ${realId}. Thợ bánh Sweetie sẽ gọi lại trong 15 phút!`
      );
    } catch (err) {
      console.error("Custom cake submission error:", err);
      submittingRef.current = false;
      setIsSubmitting(false);
      toast.error(
        "Lỗi kết nối máy chủ",
        "Không thể gửi yêu cầu lúc này. Vui lòng kiểm tra kết nối mạng và thử lại!"
      );
    }
  };

  const steps = [
    { id: 1 as const, title: "1. Quy mô & Dịp", subtitle: "Tầng bánh & Khẩu phần" },
    { id: 2 as const, title: "2. Hương vị & Mẫu", subtitle: "Cốt bánh & Ảnh mẫu" },
    { id: 3 as const, title: "3. Lịch giao & Liên hệ", subtitle: "Ngày nhận & SĐT" },
  ];

  return (
    <div className="min-h-screen bg-bakery-paper py-8 sm:py-12 pb-28 lg:pb-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-stone-500 mb-6"
        >
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] px-1 hover:text-bakery-chocolate transition"
          >
            Trang Chủ
          </Link>
          <span>/</span>
          <span className="text-bakery-chocolate font-semibold">
            Thiết Kế Bánh Riêng Độc Bản
          </span>
        </nav>

        {submittedRequestId ? (
          /* Success Screen */
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-stone-200/80 shadow-warm text-center max-w-2xl mx-auto space-y-6 animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/70 px-3 py-1 rounded-full">
                Yêu Cầu Đã Được Tiếp Nhận
              </span>
              <h2 className="font-serif text-3xl font-bold text-bakery-chocolate mt-3">
                Cảm Ơn Bạn, {customerName}!
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
                Nghệ nhân bánh Sweetie Cake đã nhận được bản thiết kế bánh theo mẫu của bạn với mã số:{" "}
                <strong className="text-stone-900 font-mono text-base">
                  {submittedRequestId}
                </strong>
                . Chúng tôi sẽ liên hệ qua số điện thoại{" "}
                <strong className="text-bakery-chocolate font-semibold">
                  {customerPhone}
                </strong>{" "}
                trong vòng 15 phút để chốt bản phác thảo và gửi báo giá chính xác nhất.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-bakery-cream/70 text-left text-xs space-y-2 border border-bakery-chocolate/10">
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Dịp kỷ niệm:</span>
                <span className="font-semibold text-stone-900 text-right">{occasion}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Kiểu dáng & Tầng:</span>
                <span className="font-semibold text-stone-900 text-right">
                  {tiers} ({servingsGuests})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Hương vị chọn:</span>
                <span className="font-semibold text-stone-900 text-right">{flavor}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Ngày giao mong muốn:</span>
                <span className="font-semibold text-stone-900 text-right">
                  {desiredDeliveryDate} &bull; {desiredDeliveryTime}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200">
                <span className="font-bold text-stone-700">Dự toán ước tính:</span>
                <span className="font-serif font-bold text-bakery-chocolate text-sm tabular-nums">
                  {formatVND(estimatedTotal)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  submittingRef.current = false;
                  setIsSubmitting(false);
                  setSubmittedRequestId(null);
                  setActiveStep(1);
                }}
                className="min-h-[44px] px-6 py-3 rounded-xl border border-stone-300 text-stone-700 text-xs font-semibold hover:bg-stone-50 transition inline-flex items-center justify-center"
              >
                Gửi yêu cầu bánh khác
              </button>
              <Link
                href="/products"
                className="min-h-[44px] px-6 py-3 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition inline-flex items-center justify-center"
              >
                Khám phá thực đơn bánh có sẵn
              </Link>
            </div>
          </div>
        ) : (
          /* Interactive Builder Form */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Form Inputs */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-8 border border-stone-200/80 shadow-sm space-y-6 sm:space-y-8"
            >
              <div>
                <div className="inline-flex items-center gap-1.5 text-bakery-pink text-xs font-bold uppercase tracking-widest mb-1">
                  <Palette className="w-4 h-4" />
                  <span>Dịch Vụ Cá Nhân Hóa</span>
                </div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate">
                  Thiết Kế Bánh Kem Theo Mẫu Độc Bản
                </h1>
                <p className="text-stone-500 text-xs sm:text-sm mt-1">
                  Điền các thông số bạn mong muốn để thợ bánh Sweetie thực hiện chiếc bánh duy nhất dành riêng cho bạn.
                </p>
              </div>

              {/* AI Assistant Generator Panel */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50/90 via-orange-50/50 to-pink-50/60 border border-amber-200/80 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-bakery-chocolate text-bakery-gold flex items-center justify-center shadow-sm shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-serif font-bold text-sm text-stone-900 flex items-center gap-1.5">
                        <span>Trợ Lý Bếp Trưởng AI</span>
                        <span className="bg-bakery-pink text-white text-xs font-bold px-2 py-0.5 rounded-full uppercase">
                          Mới
                        </span>
                      </h2>
                      <p className="text-xs text-stone-600">
                        Nhập mô tả ý tưởng hoặc tải ảnh mẫu — AI sẽ phân tích và tự điền form cho bạn
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label
                    htmlFor="custom-ai-prompt"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Mô tả ý tưởng bánh cho AI
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="custom-ai-prompt"
                      type="text"
                      placeholder="vd: Bánh sinh nhật bạn gái 20 tuổi, màu hồng pastel, mê dâu tây, tiệc 8 người..."
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      className="flex-1 min-h-[44px] bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm outline-none focus:border-bakery-chocolate text-stone-800"
                    />
                    <button
                      type="button"
                      onClick={handleAiSuggest}
                      disabled={isAiAnalyzing || (!aiPrompt.trim() && !imagePreview)}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-bakery-chocolate text-white text-xs font-semibold hover:bg-bakery-chocolate-light transition flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0 shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-bakery-gold" />
                      <span>{isAiAnalyzing ? "Đang phân tích..." : "AI Điền Mẫu Bánh"}</span>
                    </button>
                  </div>
                </div>

                {aiAdvice && (
                  <div className="p-3.5 bg-white/95 rounded-xl border border-amber-200/80 text-xs text-amber-950 space-y-2.5 shadow-sm">
                    <div className="flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <p className="leading-relaxed font-medium">
                        <strong className="text-stone-900">Tư vấn Bếp Trưởng:</strong> {aiAdvice}
                      </p>
                    </div>

                    {aiBreakdown && (
                      <div className="p-3 rounded-lg bg-amber-50/80 border border-amber-200/60 text-xs space-y-1.5">
                        <p className="font-bold text-amber-900 uppercase tracking-wider text-xs mb-1">
                          Bảng Dự Toán Chi Phí Từng Phần (AI Blueprint):
                        </p>
                        <div className="flex justify-between text-stone-600">
                          <span>&bull; Cốt bánh &amp; cấu trúc tầng ({tiers}):</span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {formatVND(aiBreakdown.baseTiersCost)}
                          </span>
                        </div>
                        <div className="flex justify-between text-stone-600">
                          <span>&bull; Kỹ thuật phủ kem &amp; tạo hình ({frostingStyle}):</span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {formatVND(aiBreakdown.frostingCost)}
                          </span>
                        </div>
                        <div className="flex justify-between text-stone-600">
                          <span>&bull; Phụ kiện trang trí &amp; Topper tiệc:</span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {formatVND(aiBreakdown.decorCost)}
                          </span>
                        </div>
                        <div className="flex justify-between text-stone-600">
                          <span>&bull; Vận chuyển xe lạnh thùng giữ nhiệt:</span>
                          <span className="font-semibold text-emerald-700">
                            {aiBreakdown.deliveryFee === 0
                              ? "Miễn Phí"
                              : formatVND(aiBreakdown.deliveryFee)}
                          </span>
                        </div>
                        <div className="flex justify-between pt-1.5 border-t border-amber-200 font-bold text-stone-900 text-xs">
                          <span>Tổng dự toán ước tính:</span>
                          <span className="text-bakery-chocolate tabular-nums">
                            {formatVND(
                              aiBreakdown.baseTiersCost +
                                aiBreakdown.frostingCost +
                                aiBreakdown.decorCost +
                                aiBreakdown.deliveryFee
                            )}
                          </span>
                        </div>
                      </div>
                    )}

                    {aiTechNotes && aiTechNotes.length > 0 && (
                      <div className="text-xs text-stone-600 space-y-1 pt-1.5 border-t border-stone-100">
                        <p className="font-bold text-stone-800 text-xs uppercase tracking-wider">
                          Lưu ý kỹ thuật bánh từ xưởng:
                        </p>
                        {aiTechNotes.map((note, idx) => (
                          <p key={idx} className="flex items-center gap-1.5 text-stone-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block shrink-0" />
                            <span>{note}</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 3-Step Interactive Progress Bar */}
              <div
                role="tablist"
                aria-label="Các bước thiết kế bánh"
                className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-bakery-cream/70 border border-stone-200/70"
              >
                {steps.map((step) => {
                  const isActive = activeStep === step.id;
                  const isCompleted = activeStep > step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveStep(step.id)}
                      className={`min-h-[44px] px-2.5 py-2 rounded-xl text-left transition-all flex flex-col justify-center ${
                        isActive
                          ? "bg-bakery-chocolate text-white shadow-sm"
                          : isCompleted
                          ? "bg-white text-bakery-chocolate border border-bakery-chocolate/20 hover:bg-stone-50"
                          : "text-stone-600 hover:bg-white/70"
                      }`}
                    >
                      <span className="text-xs font-bold leading-tight block">
                        {step.title}
                      </span>
                      <span
                        className={`text-xs leading-tight hidden sm:block mt-0.5 ${
                          isActive ? "text-stone-200" : "text-stone-500"
                        }`}
                      >
                        {step.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Step 1: Occasion & Scale */}
              {activeStep === 1 && (
                <div
                  key="step-1"
                  data-testid="custom-step-1"
                  className="space-y-5 animate-in fade-in slide-in-from-bottom-5 duration-300"
                >
                  <h3 className="font-serif text-base font-bold text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-2.5">
                    <span className="w-6 h-6 rounded-full bg-bakery-chocolate text-white text-xs flex items-center justify-center font-sans font-bold">
                      1
                    </span>
                    <span>Dịp kỷ niệm &amp; Quy mô bánh</span>
                  </h3>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-stone-700">
                      Chọn dịp kỷ niệm
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {[
                        "Sinh nhật",
                        "Tiệc cưới / Đính hôn",
                        "Kỷ niệm ngày cưới",
                        "Thôi nôi / Đầy tháng",
                        "Sự kiện doanh nghiệp",
                        "Lãng mạn & Cầu hôn",
                      ].map((occ) => (
                        <button
                          key={occ}
                          type="button"
                          onClick={() => setOccasion(occ)}
                          className={`min-h-[44px] p-3 rounded-xl border text-xs font-semibold text-center transition ${
                            occasion === occ
                              ? "border-bakery-chocolate bg-bakery-cream text-bakery-chocolate ring-1 ring-bakery-chocolate"
                              : "border-stone-200 text-stone-700 hover:bg-stone-50"
                          }`}
                        >
                          {occ}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <label
                        htmlFor="custom-tiers"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Số tầng bánh
                      </label>
                      <select
                        id="custom-tiers"
                        value={tiers}
                        onChange={(e) => setTiers(e.target.value)}
                        className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate bg-white text-stone-800"
                      >
                        <option value="1 Tầng">1 Tầng (Phổ biến, sinh nhật)</option>
                        <option value="2 Tầng">2 Tầng nghệ thuật (25 - 40 khách)</option>
                        <option value="3 Tầng">3 Tầng đại tiệc (50 - 80+ khách)</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="custom-servings"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Số lượng khách dự kiến
                      </label>
                      <select
                        id="custom-servings"
                        value={servingsGuests}
                        onChange={(e) => setServingsGuests(e.target.value)}
                        className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate bg-white text-stone-800"
                      >
                        <option value="4 - 8 người">4 - 8 người (Gia đình nhỏ)</option>
                        <option value="10 - 15 người (1 Tầng lớn)">
                          10 - 15 người (1 Tầng lớn)
                        </option>
                        <option value="20 - 35 người">20 - 35 người (Tiệc bạn bè)</option>
                        <option value="50 - 80 người">
                          50 - 80 người (Tiệc cưới / Công ty)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end scroll-mb-28">
                    <button
                      type="button"
                      data-testid="step-1-next"
                      onClick={() => setActiveStep(2)}
                      className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light transition shadow-warm flex items-center justify-center gap-2 scroll-mb-28"
                    >
                      <span>Tiếp theo: Hương vị &amp; Trang trí</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Flavor & Decor Style */}
              {activeStep === 2 && (
                <div
                  key="step-2"
                  data-testid="custom-step-2"
                  className="space-y-5 animate-in fade-in slide-in-from-bottom-5 duration-300"
                >
                  <h3 className="font-serif text-base font-bold text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-2.5">
                    <span className="w-6 h-6 rounded-full bg-bakery-chocolate text-white text-xs flex items-center justify-center font-sans font-bold">
                      2
                    </span>
                    <span>Hương vị &amp; Phong cách trang trí</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="custom-flavor"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Cốt bánh &amp; Kem chủ đạo
                      </label>
                      <select
                        id="custom-flavor"
                        value={flavor}
                        onChange={(e) => setFlavor(e.target.value)}
                        className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate bg-white text-stone-800"
                      >
                        <option value="Chocolate Valrhona 70% & Vani">
                          Chocolate Valrhona 70% &amp; Vani Madagascar
                        </option>
                        <option value="Matcha Uji Nhật Bản & Đậu đỏ">
                          Matcha Uji Nhật Bản &amp; Đậu đỏ Azuki
                        </option>
                        <option value="Red Velvet & Cream Cheese Philadelphia">
                          Red Velvet &amp; Cream Cheese Philadelphia
                        </option>
                        <option value="Vani Chiffon & Trái cây tươi nhiệt đới">
                          Vani Chiffon &amp; Trái cây tươi nhiệt đới
                        </option>
                        <option value="Bắp phô mai Hokkaido (Healthy)">
                          Bắp phô mai Hokkaido (Healthy ít ngọt)
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="custom-frosting"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Kiểu trang trí &amp; Phủ ngoài
                      </label>
                      <select
                        id="custom-frosting"
                        value={frostingStyle}
                        onChange={(e) => setFrostingStyle(e.target.value)}
                        className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate bg-white text-stone-800"
                      >
                        <option value="Kem bơ Hàn Quốc hoa nặn">
                          Kem bơ Hàn Quốc hoa nặn thủ công
                        </option>
                        <option value="Fondant nghệ thuật 3D">
                          Fondant tạo hình nghệ thuật 3D cao cấp
                        </option>
                        <option value="Hoa tươi hữu cơ cao cấp">
                          Trang trí hoa tươi hữu cơ &amp; Lá bạch đàn
                        </option>
                        <option value="Tráng gương Mirror Glaze & Dát vàng">
                          Tráng gương Mirror Glaze &amp; Dát vàng 24k
                        </option>
                        <option value="Naked Cake bán khỏa thân mộc mạc">
                          Naked Cake bán khỏa thân mộc mạc
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-message"
                      className="block text-xs font-semibold text-stone-700 mb-1.5"
                    >
                      Chữ viết &amp; Lời chúc lên bánh / Biển tên
                    </label>
                    <input
                      id="custom-message"
                      type="text"
                      placeholder="Ví dụ: Happy 10th Anniversary Sweetie Co., Chúc Mừng Sinh Nhật Công Chúa Nhỏ..."
                      value={messageOnCake}
                      onChange={(e) => setMessageOnCake(e.target.value)}
                      className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate text-stone-800"
                    />
                  </div>

                  {/* Reference Image Upload */}
                  <div>
                    <label
                      htmlFor="custom-reference-image"
                      className="block text-xs font-semibold text-stone-700 mb-1.5 cursor-pointer"
                    >
                      Tải ảnh mẫu tham khảo (Pinterest, Instagram hoặc ảnh bạn thích)
                    </label>
                    <input
                      ref={fileInputRef}
                      id="custom-reference-image"
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="sr-only"
                    />
                    <div className="border-2 border-dashed border-stone-300 rounded-2xl p-4 text-center hover:bg-stone-50/50 transition">
                      {imagePreview ? (
                        <div className="flex flex-col items-center gap-3">
                          <div className="relative w-32 h-32 rounded-xl overflow-hidden shadow-sm border border-stone-200">
                            <Image
                              src={imagePreview}
                              alt="Ảnh mẫu xem trước"
                              fill
                              sizes="128px"
                              className="object-cover"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setImagePreview(null)}
                            className="min-h-[44px] px-4 py-2 rounded-xl text-xs text-rose-600 font-semibold hover:bg-rose-50 transition inline-flex items-center justify-center"
                          >
                            Xoá và chọn ảnh khác
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full min-h-[44px] py-2 cursor-pointer flex flex-col items-center gap-2"
                        >
                          <div className="w-11 h-11 rounded-full bg-bakery-cream flex items-center justify-center text-bakery-chocolate">
                            <Upload className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-semibold text-stone-700">
                            Bấm để tải ảnh lên (JPG, PNG, WebP tối đa 5MB)
                          </span>
                          <span className="text-xs text-stone-500">
                            Hoặc kéo thả file ảnh mẫu vào đây
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col-reverse sm:flex-row justify-between gap-3 scroll-mb-28">
                    <button
                      type="button"
                      data-testid="step-2-prev"
                      onClick={() => setActiveStep(1)}
                      className="min-h-[48px] px-5 py-3 rounded-xl border border-stone-200 text-stone-700 font-semibold text-xs hover:bg-stone-50 transition flex items-center justify-center gap-2 scroll-mb-28"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Quay lại Bước 1</span>
                    </button>
                    <button
                      type="button"
                      data-testid="step-2-next"
                      onClick={() => setActiveStep(3)}
                      className="min-h-[48px] px-6 py-3 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light transition shadow-warm flex items-center justify-center gap-2 scroll-mb-28"
                    >
                      <span>Tiếp theo: Thời gian &amp; Liên hệ</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Delivery schedule & Contact Info */}
              {activeStep === 3 && (
                <div
                  key="step-3"
                  data-testid="custom-step-3"
                  className="space-y-5 animate-in fade-in slide-in-from-bottom-5 duration-300"
                >
                  <h3 className="font-serif text-base font-bold text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-2.5">
                    <span className="w-6 h-6 rounded-full bg-bakery-chocolate text-white text-xs flex items-center justify-center font-sans font-bold">
                      3
                    </span>
                    <span>Thời gian giao &amp; Thông tin liên hệ</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="custom-delivery-date"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Ngày cần nhận bánh *
                      </label>
                      <div className="relative">
                        <input
                          id="custom-delivery-date"
                          type="date"
                          required
                          value={desiredDeliveryDate}
                          onChange={(e) => setDesiredDeliveryDate(e.target.value)}
                          className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate bg-white text-stone-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="custom-delivery-time"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Khung giờ giao
                      </label>
                      <select
                        id="custom-delivery-time"
                        value={desiredDeliveryTime}
                        onChange={(e) => setDesiredDeliveryTime(e.target.value)}
                        className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate bg-white text-stone-800"
                      >
                        <option value="09:00 - 11:00">09:00 - 11:00 (Sáng)</option>
                        <option value="11:00 - 14:00">11:00 - 14:00 (Trưa)</option>
                        <option value="14:00 - 17:00">14:00 - 17:00 (Chiều)</option>
                        <option value="17:00 - 20:00">17:00 - 20:00 (Tối tiệc)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="custom-customer-name"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Họ và tên của bạn *
                      </label>
                      <input
                        id="custom-customer-name"
                        type="text"
                        required
                        placeholder="Nguyễn Văn A"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate text-stone-800"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="custom-customer-phone"
                        className="block text-xs font-semibold text-stone-700 mb-1.5"
                      >
                        Số điện thoại Zalo / Gọi *
                      </label>
                      <input
                        id="custom-customer-phone"
                        type="tel"
                        required
                        placeholder="0912 345 678"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate text-stone-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-customer-email"
                      className="block text-xs font-semibold text-stone-700 mb-1.5"
                    >
                      Email nhận bản phác thảo (không bắt buộc)
                    </label>
                    <input
                      id="custom-customer-email"
                      type="email"
                      placeholder="email@example.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full min-h-[44px] text-xs sm:text-sm border border-stone-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-bakery-chocolate text-stone-800"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="custom-notes"
                      className="block text-xs font-semibold text-stone-700 mb-1.5"
                    >
                      Ghi chú thêm về tone màu, phụ kiện đặc biệt
                    </label>
                    <textarea
                      id="custom-notes"
                      rows={3}
                      placeholder="Ví dụ: Tone màu pastel nhẹ nhàng, thêm vương miện nhỏ hoặc đồ chơi cho bé..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full min-h-[88px] text-xs sm:text-sm border border-stone-200 rounded-xl p-3.5 outline-none focus:border-bakery-chocolate text-stone-800"
                    />
                  </div>

                  <div className="pt-2 flex flex-col-reverse sm:flex-row gap-3 scroll-mb-28">
                    <button
                      type="button"
                      data-testid="step-3-prev"
                      onClick={() => setActiveStep(2)}
                      className="min-h-[48px] px-5 py-3 rounded-xl border border-stone-200 text-stone-700 font-semibold text-xs hover:bg-stone-50 transition flex items-center justify-center gap-2 shrink-0 scroll-mb-28"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Quay lại Bước 2</span>
                    </button>

                    <button
                      ref={submitBtnRef}
                      type="submit"
                      data-testid="custom-cake-submit"
                      disabled={isSubmitting}
                      className="flex-1 min-h-[48px] py-3.5 px-6 rounded-xl bg-bakery-chocolate text-white font-bold text-xs uppercase tracking-wider hover:bg-bakery-chocolate-light transition shadow-warm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed scroll-mb-28"
                    >
                      <Sparkles className="w-4 h-4 text-bakery-gold shrink-0" />
                      <span>
                        {isSubmitting
                          ? "Đang gửi yêu cầu..."
                          : `Gửi Yêu Cầu Thiết Kế Bánh • Dự Toán ${formatVND(estimatedTotal)}`}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </form>

            {/* Right: Real-time Quotation Estimator Card */}
            <aside className="lg:col-span-4 space-y-6">
              <div
                data-testid="custom-config-summary"
                className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-sm sticky top-28 space-y-5"
              >
                <div className="flex items-center gap-2.5 pb-3 border-b border-stone-100">
                  <Sparkles className="w-5 h-5 text-bakery-gold shrink-0" />
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-bakery-pink block">
                      Bản Tóm Tắt &amp; Dự Toán
                    </span>
                    <h3 className="font-serif font-bold text-base text-stone-900">
                      Cấu Hình Đang Chọn
                    </h3>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-stone-600">
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Dịp bánh:</span>
                    <span className="font-semibold text-stone-900 text-right">{occasion}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Kiểu dáng:</span>
                    <span className="font-semibold text-stone-900 text-right">{tiers}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Khẩu phần:</span>
                    <span className="font-semibold text-stone-900 text-right">{servingsGuests}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Hương vị:</span>
                    <span className="font-semibold text-stone-900 text-right max-w-[180px] truncate">
                      {flavor}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">Trang trí:</span>
                    <span className="font-semibold text-stone-900 text-right max-w-[180px] truncate">
                      {frostingStyle}
                    </span>
                  </div>
                  {messageOnCake && (
                    <div className="flex justify-between gap-2">
                      <span className="text-stone-500">Chữ viết:</span>
                      <span className="font-semibold text-bakery-chocolate italic truncate max-w-[180px]">
                        &ldquo;{messageOnCake}&rdquo;
                      </span>
                    </div>
                  )}
                </div>

                {/* Price Estimate Callout */}
                <div className="p-4 rounded-2xl bg-bakery-cream/70 border border-bakery-chocolate/10 text-center">
                  <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block">
                    Chi phí ước tính khởi điểm
                  </span>
                  <span
                    data-testid="config-estimated-total"
                    className="font-serif text-2xl font-bold text-bakery-chocolate mt-1 block tabular-nums"
                  >
                    {formatVND(estimatedTotal)}
                  </span>
                  <span className="text-xs text-stone-500 mt-1 block leading-relaxed">
                    * Giá chính thức sẽ được thợ bánh liên hệ báo cụ thể dựa theo độ phức tạp của mẫu.
                  </span>
                </div>

                <div className="space-y-2 text-xs text-stone-600 pt-2 border-t border-stone-100">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Miễn phí tư vấn và demo mẫu vẽ phác thảo</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Tặng kèm trọn bộ dao, nến &amp; đĩa tiệc sang trọng</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Giao xe lạnh điều hòa an toàn tuyệt đối</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Mobile Fixed Bottom Price Summary Bar (375px / < lg) */}
      {!submittedRequestId && (
        <div
          data-testid="mobile-fixed-price-bar"
          className="fixed inset-x-0 bottom-0 z-30 lg:hidden bg-white/95 backdrop-blur-md border-t border-stone-200/90 px-4 h-16 flex items-center justify-between shadow-warm print:hidden"
        >
          <div className="min-w-0 pr-3">
            <span className="text-xs text-stone-500 font-medium block leading-tight">
              Tạm tính ({tiers})
            </span>
            <span className="text-xs font-semibold text-stone-800 truncate block leading-tight mt-0.5">
              {occasion} &bull; {frostingStyle}
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span
              data-testid="mobile-estimated-total"
              className="font-serif text-lg font-bold text-bakery-chocolate tabular-nums"
            >
              {formatVND(estimatedTotal)}
            </span>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-bakery-cream text-bakery-chocolate border border-bakery-chocolate/15">
              Bước {activeStep}/3
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
