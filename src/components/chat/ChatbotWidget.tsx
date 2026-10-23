"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  UserCheck,
  User,
  Headphones,
} from "lucide-react";
import { AIMessage } from "@/lib/ai/types";
import { useToast } from "@/context/ToastContext";
import { useCart } from "@/context/CartContext";
import { formatVND } from "@/lib/formatters";

const SESSION_STORAGE_KEY = "sweetie_chat_session_id";
const TOKEN_STORAGE_KEY = "sweetie_chat_session_token";

const QUICK_PROMPTS = [
  "🎂 Gợi ý bánh sinh nhật 6-8 người ít ngọt",
  "👨‍🍳 Tôi muốn gặp Quản lý tiệm tư vấn",
  "🔍 Tra cứu đơn hàng của tôi",
  "🎟️ Mã giảm giá đang áp dụng?",
  "⏰ Đặt bánh giao gấp trong bao lâu?",
];

interface ChatMessageDisplay {
  id?: string;
  sender?: "USER" | "AI" | "ADMIN";
  senderName?: string;
  role: "user" | "assistant";
  content: string;
  products?: any[];
  createdAt?: string;
}

export default function ChatbotWidget() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const { isCartOpen } = useCart();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessageDisplay[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionStatus, setSessionStatus] = useState<"AI_ACTIVE" | "WAITING_STAFF" | "STAFF_ACTIVE" | "CLOSED">("AI_ACTIVE");
  const [isLoading, setIsLoading] = useState(false);
  const [isRequestingStaff, setIsRequestingStaff] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const toast = useToast();

  const handleMessagesScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    isNearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  };

  const scrollToBottom = (smooth = true) => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  };

  // Load or initialize chat session
  const initSession = async () => {
    try {
      let savedSessionId: string | null = null;
      let savedToken: string | null = null;
      if (typeof window !== "undefined") {
        savedSessionId = localStorage.getItem(SESSION_STORAGE_KEY);
        savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      }

      const url = savedSessionId && savedToken
        ? `/api/chat/session?sessionId=${encodeURIComponent(savedSessionId)}`
        : "/api/chat/session";

      const headers: Record<string, string> = {};
      if (savedSessionId && savedToken) {
        headers["x-chat-token"] = savedToken;
      }

      const res = await fetch(url, { headers });
      const data = await res.json();

      if (res.ok && data.success && data.data?.session) {
        const s = data.data.session;
        setSessionId(s.id);
        setSessionStatus(s.status);
        if (typeof window !== "undefined") {
          localStorage.setItem(SESSION_STORAGE_KEY, s.id);
          if (data.data.token) {
            localStorage.setItem(TOKEN_STORAGE_KEY, data.data.token);
          }
        }

        if (Array.isArray(data.data.messages) && data.data.messages.length > 0) {
          setMessages(
            data.data.messages.map((m: any) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              role: m.sender === "USER" ? "user" : "assistant",
              content: m.content,
              products: m.products,
              createdAt: m.createdAt,
            }))
          );
        }
      } else if (res.status === 403 || res.status === 404) {
        if (typeof window !== "undefined") {
          localStorage.removeItem(SESSION_STORAGE_KEY);
          localStorage.removeItem(TOKEN_STORAGE_KEY);
        }
        const freshRes = await fetch("/api/chat/session");
        const freshData = await freshRes.json();
        if (freshRes.ok && freshData.success && freshData.data?.session) {
          const s = freshData.data.session;
          setSessionId(s.id);
          setSessionStatus(s.status);
          if (typeof window !== "undefined") {
            localStorage.setItem(SESSION_STORAGE_KEY, s.id);
            if (freshData.data.token) {
              localStorage.setItem(TOKEN_STORAGE_KEY, freshData.data.token);
            }
          }
          if (Array.isArray(freshData.data.messages)) {
            setMessages(
              freshData.data.messages.map((m: any) => ({
                id: m.id,
                sender: m.sender,
                senderName: m.senderName,
                role: m.sender === "USER" ? "user" : "assistant",
                content: m.content,
                products: m.products,
                createdAt: m.createdAt,
              }))
            );
          }
        }
      }
    } catch (err) {
      console.error("Error initializing chat session:", err);
    }
  };

  useEffect(() => {
    if (!isAdminRoute) {
      initSession();
    }
  }, [isAdminRoute]);

  // Poll for messages when waiting for staff or staff is active
  useEffect(() => {
    if (!sessionId || !isOpen || isAdminRoute) return;

    const interval = setInterval(async () => {
      try {
        const savedToken = typeof window !== "undefined" ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
        const headers: Record<string, string> = {};
        if (savedToken) {
          headers["x-chat-token"] = savedToken;
        }
        const res = await fetch(
          `/api/chat/session?sessionId=${encodeURIComponent(sessionId)}`,
          { headers }
        );
        const data = await res.json();
        if (res.ok && data.success && data.data?.session) {
          const s = data.data.session;
          setSessionStatus(s.status);
          if (Array.isArray(data.data.messages)) {
            const incoming: ChatMessageDisplay[] = data.data.messages.map((m: any) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              role: m.sender === "USER" ? "user" : "assistant",
              content: m.content,
              products: m.products,
              createdAt: m.createdAt,
            }));

            setMessages((prev) => {
              if (
                prev.length === incoming.length &&
                prev[prev.length - 1]?.id === incoming[incoming.length - 1]?.id
              ) {
                return prev;
              }
              return incoming;
            });
          }
        }
      } catch {}
    }, 4000);

    return () => clearInterval(interval);
  }, [sessionId, isOpen, sessionStatus, isAdminRoute]);

  // Scroll to bottom only within container and only if user is already at bottom
  useEffect(() => {
    if (isOpen && isNearBottomRef.current) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Close chat window on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSendMessage = async (userText?: string) => {
    const textToSend = (userText || input).trim();
    if (!textToSend || isLoading) return;

    // Check if user clicked quick prompt to meet manager
    if (textToSend.includes("Quản lý tiệm") && !userText?.startsWith("gặp")) {
      handleRequestStaff();
      return;
    }

    const optimisticMsg: ChatMessageDisplay = {
      role: "user",
      sender: "USER",
      senderName: "Khách hàng",
      content: textToSend,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setInput("");
    setIsLoading(true);

    try {
      // Ensure session exists
      let curSessionId = sessionId;
      if (!curSessionId) {
        const sessionRes = await fetch("/api/chat/session");
        const sessionData = await sessionRes.json();
        if (sessionRes.ok && sessionData.data?.session?.id) {
          curSessionId = sessionData.data.session.id;
          setSessionId(curSessionId);
          if (typeof window !== "undefined") {
            localStorage.setItem(SESSION_STORAGE_KEY, curSessionId!);
          }
        }
      }

      const savedToken = typeof window !== "undefined" ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (savedToken) {
        headers["x-chat-token"] = savedToken;
      }
      const res = await fetch("/api/chat/message", {
        method: "POST",
        headers,
        body: JSON.stringify({
          sessionId: curSessionId,
          token: savedToken,
          content: textToSend,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success && data.data) {
        if (data.data.sessionStatus) {
          setSessionStatus(data.data.sessionStatus);
        }

        if (data.data.aiMessage) {
          const ai = data.data.aiMessage;
          setMessages((prev) => [
            ...prev,
            {
              id: ai.id,
              sender: ai.sender || "AI",
              senderName: ai.senderName || "Trợ lý AI Bếp Bánh",
              role: "assistant",
              content: ai.content,
              products: ai.products,
              createdAt: ai.createdAt,
            },
          ]);
        }
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            sender: "AI",
            senderName: "Trợ lý AI",
            content:
              data.message ||
              "Dạ hệ thống trợ lý tạm thời bận, anh/chị vui lòng thử lại sau giây lát ạ! 🎂",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          sender: "AI",
          senderName: "Trợ lý AI",
          content:
            "Dạ kết nối máy chủ bị gián đoạn, anh/chị vui lòng kiểm tra lại mạng hoặc thử lại nhé ạ! 🍰",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestStaff = async () => {
    if (!sessionId || isRequestingStaff) return;

    try {
      setIsRequestingStaff(true);
      const savedToken = typeof window !== "undefined" ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (savedToken) {
        headers["x-chat-token"] = savedToken;
      }
      const res = await fetch("/api/chat/request-staff", {
        method: "POST",
        headers,
        body: JSON.stringify({ sessionId, token: savedToken }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSessionStatus("WAITING_STAFF");
        if (data.data?.aiMessage) {
          setMessages((prev) => [
            ...prev,
            {
              id: data.data.aiMessage.id,
              sender: "AI",
              senderName: "Trợ lý AI Bếp Bánh",
              role: "assistant",
              content: data.data.aiMessage.content,
              createdAt: data.data.aiMessage.createdAt,
            },
          ]);
        }
        toast.success("Đã gửi yêu cầu kết nối Quản lý tiệm!", "Vui lòng đợi trong giây lát");
      }
    } catch {
      toast.error("Không thể kết nối đến Quản lý lúc này.");
    } finally {
      setIsRequestingStaff(false);
    }
  };

  const handleResetChat = async () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
      setSessionId(null);
      setSessionStatus("AI_ACTIVE");
      setMessages([]);
      await initSession();
      toast.info("Đã đặt lại cuộc trò chuyện mới");
    } catch {}
  };

  if (isAdminRoute || isCartOpen) return null;

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-40 print:hidden font-sans">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setHasUnread(false);
          }}
          className="group relative flex items-center gap-2.5 min-h-[44px] min-w-[44px] px-4 py-3 bg-bakery-chocolate text-white rounded-full shadow-warm hover:bg-bakery-chocolate-light hover:scale-105 active:scale-[0.98] transition-all duration-300 cursor-pointer"
          aria-label="Mở trợ lý tư vấn bánh AI & Quản lý tiệm"
        >
          <div className="relative">
            <Cake className="w-6 h-6 text-bakery-gold group-hover:rotate-12 transition-transform duration-300" />
            {hasUnread && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full animate-ping" />
            )}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-bold leading-tight flex items-center gap-1">
              <span>Tư Vấn Bánh & Quản Lý</span>
              <span
                className={`w-2 h-2 rounded-full inline-block ${
                  sessionStatus === "WAITING_STAFF"
                    ? "bg-amber-400 animate-ping"
                    : sessionStatus === "STAFF_ACTIVE"
                    ? "bg-emerald-400 animate-pulse"
                    : "bg-emerald-400"
                }`}
              />
            </p>
            <p className="text-[10px] text-bakery-cream/80">AI Bếp Trưởng & Quản Lý 24/7</p>
          </div>
        </button>
      )}

      {/* Floating Chat Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Trợ lý tư vấn bánh Sweetie Cake"
          className="w-[92vw] sm:w-[420px] h-[560px] sm:h-[600px] max-h-[75vh] sm:max-h-[85vh] bg-white rounded-3xl shadow-2xl border border-stone-200/80 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-200"
        >
          {/* Header */}
          <div className="p-3.5 bg-bakery-chocolate text-white flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-bakery-pink flex items-center justify-center shadow-xs">
                {sessionStatus === "STAFF_ACTIVE" ? "👨‍🍳" : <Cake className="w-5 h-5 text-bakery-gold" />}
              </div>
              <div>
                <h3 className="font-serif font-bold text-xs sm:text-sm tracking-tight flex items-center gap-1.5">
                  <span>{sessionStatus === "STAFF_ACTIVE" ? "Quản Lý Sweetie Cake" : "Trợ Lý Bếp Bánh Sweetie"}</span>
                  <span className="bg-amber-400/20 text-bakery-gold text-[9px] font-semibold px-1.5 py-0.5 rounded uppercase">
                    {sessionStatus === "STAFF_ACTIVE" ? "Trực tiếp" : "AI"}
                  </span>
                </h3>
                <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      sessionStatus === "WAITING_STAFF"
                        ? "bg-amber-400 animate-ping"
                        : "bg-emerald-400 animate-pulse"
                    }`}
                  />
                  {sessionStatus === "WAITING_STAFF"
                    ? "Đang kết nối Quản lý tiệm..."
                    : sessionStatus === "STAFF_ACTIVE"
                    ? "Quản lý đang trực tiếp hỗ trợ"
                    : "Đang trực tuyến • Kết nối kho thực"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 text-white/80">
              {/* Handover to Staff button */}
              {sessionStatus === "AI_ACTIVE" && (
                <button
                  onClick={handleRequestStaff}
                  disabled={isRequestingStaff}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-amber-200 transition flex items-center gap-1 cursor-pointer"
                  title="Gặp trực tiếp Quản lý tiệm"
                >
                  <Headphones className="w-3 h-3" />
                  <span className="hidden sm:inline">Gặp Quản lý</span>
                </button>
              )}

              <button
                onClick={handleResetChat}
                className="p-1.5 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer focus-visible:ring-2 focus-visible:ring-white"
                title="Làm mới đoạn hội thoại"
                aria-label="Làm mới đoạn hội thoại"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer focus-visible:ring-2 focus-visible:ring-white"
                title="Thu nhỏ cửa sổ chat"
                aria-label="Thu nhỏ cửa sổ chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Prompts Bar */}
          <div className="p-2 bg-stone-50 border-b border-stone-100 flex gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(prompt)}
                disabled={isLoading}
                className="whitespace-nowrap px-3 py-1 rounded-full bg-white border border-stone-200 text-[11px] font-medium text-stone-700 hover:border-bakery-pink hover:text-bakery-chocolate transition shrink-0 shadow-2xs cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Message List */}
          <div
            ref={messagesContainerRef}
            onScroll={handleMessagesScroll}
            className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-bakery-paper/50 text-xs"
          >
            {messages.map((m, idx) => {
              const isUser = m.role === "user" || m.sender === "USER";
              const isStaff = m.sender === "ADMIN";

              return (
                <div
                  key={idx}
                  className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-2xs text-xs ${
                        isStaff
                          ? "bg-bakery-chocolate text-white"
                          : "bg-bakery-chocolate text-bakery-gold"
                      }`}
                    >
                      {isStaff ? "👨‍🍳" : <Bot className="w-4 h-4" />}
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] p-3 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "bg-bakery-chocolate text-white rounded-br-xs shadow-xs"
                        : isStaff
                        ? "bg-white text-stone-900 border-2 border-bakery-chocolate/60 rounded-bl-xs shadow-xs"
                        : "bg-white text-stone-800 border border-stone-200/80 rounded-bl-xs shadow-2xs"
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-stone-400 mb-1">
                        <span className={isStaff ? "text-bakery-chocolate" : "text-stone-600"}>
                          {m.senderName || (isStaff ? "Quản lý Sweetie Cake" : "Trợ lý AI")}
                        </span>
                        {isStaff && (
                          <span className="bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded text-[9px]">
                            Nhân sự tiệm
                          </span>
                        )}
                      </div>
                    )}

                    <div>{m.content}</div>

                    {/* Rich Product Cards */}
                    {!isUser && m.products && m.products.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-stone-100 space-y-2">
                        <p className="text-[10px] font-bold text-bakery-chocolate flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-bakery-gold" />
                          <span>Mẫu bánh gợi ý từ Bếp Trưởng:</span>
                        </p>
                        <div className="space-y-1.5">
                          {m.products.map((product: any, pIdx: number) => (
                            <Link
                              key={product.id || pIdx}
                              href={`/products/${product.slug}`}
                              className="group flex items-center justify-between p-2 rounded-xl bg-stone-50 hover:bg-bakery-cream/40 border border-stone-100 transition"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="relative w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-stone-200">
                                  <Image
                                    src={product.image || "/images/cakes/hero-cake.jpg"}
                                    alt={product.name}
                                    fill
                                    sizes="36px"
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-stone-800 text-[11px] truncate group-hover:text-bakery-pink transition">
                                    {product.name}
                                  </p>
                                  <p className="text-[10px] text-stone-500 font-bold">
                                    {formatVND(product.price)}
                                  </p>
                                </div>
                              </div>
                              <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0 text-stone-400 group-hover:text-bakery-chocolate group-hover:bg-bakery-pink-light transition">
                                <ChevronRight className="w-3.5 h-3.5" />
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex gap-2 justify-start items-center">
                <div className="w-7 h-7 rounded-xl bg-bakery-chocolate text-bakery-gold flex items-center justify-center shrink-0 text-xs">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="p-2.5 rounded-2xl bg-white border border-stone-200 text-stone-400 text-xs flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-bakery-chocolate animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-bakery-chocolate animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-bakery-chocolate animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}
          </div>

          {/* Input Box */}
          <div className="p-3 bg-white border-t border-stone-200">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                aria-label="Nhập nội dung tin nhắn tư vấn"
                placeholder={
                  sessionStatus === "WAITING_STAFF"
                    ? "Nhập câu hỏi để Quản lý tiệm trả lời..."
                    : sessionStatus === "STAFF_ACTIVE"
                    ? "Đang chat trực tiếp với Quản lý..."
                    : "Hỏi về vị bánh, dị ứng, mã giảm giá, đơn hàng..."
                }
                maxLength={500}
                className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-2xl border border-stone-200 text-xs outline-hidden focus:border-bakery-chocolate focus:ring-1 focus:ring-bakery-chocolate/20 transition"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="min-w-[44px] min-h-[44px] p-2.5 rounded-2xl bg-bakery-chocolate text-white hover:bg-bakery-chocolate-light transition disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer inline-flex items-center justify-center"
                aria-label="Gửi tin nhắn"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
