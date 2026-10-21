"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Cake,
  RotateCcw,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Bot,
} from "lucide-react";
import { AIMessage } from "@/lib/ai/types";
import { useToast } from "@/context/ToastContext";
import { formatVND } from "@/lib/formatters";

const CHAT_STORAGE_KEY = "sweetie_chat_history";

const QUICK_PROMPTS = [
  "🎂 Gợi ý bánh sinh nhật 6-8 người ít ngọt",
  "🔍 Tra cứu đơn hàng của tôi",
  "🎟️ Mã giảm giá đang áp dụng?",
  "🌾 Bánh nào an toàn cho người dị ứng gluten?",
  "⏰ Đặt bánh giao gấp trong bao lâu?",
];

const INITIAL_MESSAGE: AIMessage = {
  role: "assistant",
  content:
    "Dạ Sweetie Cake xin chào anh/chị! 🎂✨ Em là Trợ Lý Bếp Bánh AI của tiệm. Em có thể giúp anh/chị chọn mẫu bánh ngon, kiểm tra tồn kho, kiểm tra voucher hoặc tra cứu lộ trình đơn hàng xe lạnh. Anh/chị cần em hỗ trợ gì hôm nay ạ? ❤️",
};

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<AIMessage[]>([INITIAL_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  // Load chat history from sessionStorage
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(CHAT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {}
  }, []);

  // Save chat history to sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (userText?: string) => {
    const textToSend = (userText || input).trim();
    if (!textToSend || isLoading) return;

    const newMessages: AIMessage[] = [
      ...messages,
      { role: "user", content: textToSend },
    ];

    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      const data = await res.json();

      if (res.ok && data.success && data.message) {
        setMessages([...newMessages, data.message]);
        if (!isOpen) setHasUnread(true);
      } else {
        setMessages([
          ...newMessages,
          {
            role: "assistant",
            content:
              data.message ||
              "Dạ hệ thống trợ lý tạm thời bận, anh/chị vui lòng thử lại sau giây lát ạ! 🎂",
          },
        ]);
      }
    } catch {
      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content:
            "Dạ kết nối máy chủ bị gián đoạn, anh/chị vui lòng kiểm tra lại mạng hoặc thử lại nhé ạ! 🍰",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([INITIAL_MESSAGE]);
    try {
      sessionStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {}
    toast.info("Đã đặt lại cuộc trò chuyện mới");
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 print:hidden font-sans">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => {
            setIsOpen(true);
            setHasUnread(false);
          }}
          className="group relative flex items-center gap-2.5 px-4 py-3 bg-bakery-chocolate text-white rounded-full shadow-warm hover:bg-bakery-chocolate-light hover:scale-105 transition-all duration-300"
          aria-label="Mở trợ lý tư vấn bánh AI"
        >
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-bakery-pink flex items-center justify-center text-white shadow-xs group-hover:rotate-12 transition-transform">
              <Sparkles className="w-4 h-4 text-bakery-gold" />
            </div>
            {hasUnread && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full animate-ping" />
            )}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-bold leading-tight flex items-center gap-1">
              <span>Hỏi Bếp Trưởng AI</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
            </p>
            <p className="text-[10px] text-bakery-cream/80">Tư vấn bánh & mã đơn 24/7</p>
          </div>
        </button>
      )}

      {/* Floating Chat Modal */}
      {isOpen && (
        <div className="w-[92vw] sm:w-[400px] h-[580px] max-h-[85vh] bg-white rounded-3xl shadow-2xl border border-stone-200/80 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="p-4 bg-bakery-chocolate text-white flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-bakery-pink flex items-center justify-center shadow-xs">
                <Cake className="w-5 h-5 text-bakery-gold" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-sm tracking-tight flex items-center gap-1.5">
                  <span>Trợ Lý Bếp Bánh Sweetie</span>
                  <span className="bg-amber-400/20 text-bakery-gold text-[9px] font-semibold px-1.5 py-0.2 rounded uppercase">
                    AI
                  </span>
                </h3>
                <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Đang trực tuyến &bull; Kết nối kho thực
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 text-white/80">
              <button
                onClick={handleResetChat}
                className="p-1.5 hover:text-white hover:bg-white/10 rounded-lg transition"
                title="Làm mới đoạn hội thoại"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:text-white hover:bg-white/10 rounded-lg transition"
                title="Thu nhỏ cửa sổ chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Prompts Bar */}
          <div className="p-2.5 bg-stone-50 border-b border-stone-100 flex gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(prompt)}
                disabled={isLoading}
                className="whitespace-nowrap px-3 py-1 rounded-full bg-white border border-stone-200 text-[11px] font-medium text-stone-700 hover:border-bakery-pink hover:text-bakery-chocolate transition shrink-0 shadow-2xs"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Message List */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-[#FAF8F5]/50 text-xs">
            {messages.map((m, idx) => {
              const isUser = m.role === "user";

              return (
                <div
                  key={idx}
                  className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-xl bg-bakery-chocolate text-bakery-gold flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "bg-bakery-chocolate text-white rounded-br-xs shadow-xs"
                        : "bg-white text-stone-800 border border-stone-200/80 rounded-bl-xs shadow-2xs"
                    }`}
                  >
                    <div>{m.content}</div>

                    {/* Rich Product Cards */}
                    {!isUser && m.products && m.products.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-stone-100 space-y-2">
                        <p className="text-[10px] font-bold text-bakery-chocolate flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-bakery-gold" />
                          <span>Mẫu bánh gợi ý từ Bếp Trưởng:</span>
                        </p>
                        <div className="space-y-1.5">
                          {m.products.map((prod) => (
                            <div
                              key={prod.id}
                              className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FAF8F5] border border-stone-200/80 hover:border-bakery-pink/50 transition group"
                            >
                              <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-stone-200 bg-white">
                                <Image
                                  src={prod.image || "/images/cakes/hero-cake.jpg"}
                                  alt={prod.name}
                                  fill
                                  className="object-cover group-hover:scale-105 transition duration-300"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-stone-900 truncate text-[11px] leading-tight">
                                  {prod.name}
                                </h4>
                                <p className="font-bold text-bakery-chocolate text-[11px] mt-0.5">
                                  {formatVND(prod.price)}
                                </p>
                              </div>
                              <Link
                                href={`/products/${prod.slug}`}
                                onClick={() => setIsOpen(false)}
                                className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-bakery-chocolate text-white text-[10px] font-bold hover:bg-bakery-dark transition shrink-0"
                              >
                                <span>Xem</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex gap-2.5 items-center">
                <div className="w-7 h-7 rounded-xl bg-bakery-chocolate text-bakery-gold flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white p-3 rounded-2xl border border-stone-200 rounded-bl-xs flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-bakery-pink animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-bakery-pink animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-bakery-pink animate-bounce [animation-delay:0.4s]" />
                  <span className="text-[11px] text-stone-400 ml-1">Bếp đang tra cứu...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Form */}
          <div className="p-3 bg-white border-t border-stone-100">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Nhập câu hỏi, mã bánh hoặc mã đơn..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
                className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-bakery-chocolate text-stone-800 transition"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="w-10 h-10 rounded-xl bg-bakery-chocolate text-white flex items-center justify-center hover:bg-bakery-chocolate-light transition disabled:opacity-40 shrink-0 shadow-xs"
                aria-label="Gửi tin nhắn"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            <p className="text-[9px] text-center text-stone-400 mt-1.5 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>Tra cứu an toàn &bull; Bảo vệ thông tin đơn hàng PII</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
