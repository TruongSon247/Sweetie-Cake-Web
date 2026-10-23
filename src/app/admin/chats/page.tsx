"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  MessageSquare,
  Bot,
  User,
  Send,
  Bell,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { formatVND } from "@/lib/formatters";

interface ChatSessionItem {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
  status: "AI_ACTIVE" | "WAITING_STAFF" | "STAFF_ACTIVE" | "CLOSED";
  lastMessage: string | null;
  unreadAdminCount: number;
  unreadCustomerCount: number;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
}

interface MessageItem {
  id: string;
  sender: "USER" | "AI" | "ADMIN";
  senderName: string;
  content: string;
  products?: any[];
  createdAt: string;
}

export default function AdminLiveChatPage() {
  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [currentSession, setCurrentSession] = useState<ChatSessionItem | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [replyText, setReplyText] = useState("");
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [mobilePanel, setMobilePanel] = useState<"list" | "chat">("chat");

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const toast = useToast();
  const prevWaitingCountRef = useRef(0);

  const handleMessagesScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    // If within 80px from bottom, allow auto-scroll. Otherwise user is reading history!
    const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    shouldAutoScrollRef.current = isAtBottom;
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

  // Play gentle bakery bell chime using Web Audio API
  const playChimeSound = () => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();

      // Two pleasant harmonics like a boutique shop door bell
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.15, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };

      playTone(880, 0, 0.4); // A5
      playTone(1320, 0.15, 0.6); // E6
    } catch {}
  };

  // Fetch all chat sessions
  const loadSessions = async (isSilent = false) => {
    try {
      if (!isSilent) setIsLoadingList(true);
      const res = await fetch("/api/admin/chats");
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        const fetchedSessions: ChatSessionItem[] = data.data;
        setSessions(fetchedSessions);

        // Check if there are newly waiting sessions requiring staff
        const waitingCount = fetchedSessions.filter((s) => s.status === "WAITING_STAFF").length;
        if (waitingCount > prevWaitingCountRef.current) {
          playChimeSound();
          toast.info("🛎️ Có khách hàng yêu cầu gặp Quản lý!", "Phiên chat mới");
        }
        prevWaitingCountRef.current = waitingCount;

        // Auto select first session if none selected
        if (!selectedSessionId && fetchedSessions.length > 0) {
          setSelectedSessionId(fetchedSessions[0].id);
        }
      }
    } catch {
      if (!isSilent) toast.error("Không thể tải danh sách phiên chat.");
    } finally {
      if (!isSilent) setIsLoadingList(false);
    }
  };

  // Fetch messages for selected session
  const loadMessages = async (sessionId: string, isSilent = false) => {
    try {
      if (!isSilent) setIsLoadingMessages(true);
      const res = await fetch(`/api/admin/chats/${sessionId}`);
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setCurrentSession(data.data.session);
        const incomingMessages: MessageItem[] = data.data.messages || [];
        setMessages((prev) => {
          if (
            prev.length === incomingMessages.length &&
            prev[prev.length - 1]?.id === incomingMessages[incomingMessages.length - 1]?.id
          ) {
            return prev;
          }
          return incomingMessages;
        });
      }
    } catch {
      if (!isSilent) toast.error("Không thể tải tin nhắn phiên chat.");
    } finally {
      if (!isSilent) setIsLoadingMessages(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When selected session changes
  useEffect(() => {
    if (selectedSessionId) {
      shouldAutoScrollRef.current = true;
      loadMessages(selectedSessionId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSessionId]);

  // Polling every 4 seconds for real-time conversation sync
  useEffect(() => {
    const interval = setInterval(() => {
      loadSessions(true);
      if (selectedSessionId) {
        loadMessages(selectedSessionId, true);
      }
    }, 4000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSessionId]);

  // Scroll to bottom when messages update (only inside container and only if user is at bottom)
  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToBottom();
    }
  }, [messages]);

  // Admin sends reply
  const handleSendReply = async (e?: React.FormEvent, templateText?: string) => {
    if (e) e.preventDefault();
    const text = (templateText || replyText).trim();
    if (!text || !selectedSessionId || isSending) return;

    try {
      setIsSending(true);
      const res = await fetch(`/api/admin/chats/${selectedSessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reply", content: text }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.data?.message) {
        setReplyText("");
        shouldAutoScrollRef.current = true;
        setMessages((prev) => [...prev, data.data.message]);
        if (data.data.session) {
          setCurrentSession(data.data.session);
        }
        loadSessions(true);
      } else {
        toast.error(data.message || "Gửi phản hồi thất bại.");
      }
    } catch {
      toast.error("Lỗi kết nối khi gửi tin nhắn.");
    } finally {
      setIsSending(false);
    }
  };

  // Handover back to AI
  const handleHandoverToAI = async () => {
    if (!selectedSessionId) return;
    try {
      const res = await fetch(`/api/admin/chats/${selectedSessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "handover-to-ai" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Đã chuyển lại quyền trả lời cho Trợ lý AI!");
        loadMessages(selectedSessionId, true);
        loadSessions(true);
      }
    } catch {
      toast.error("Lỗi khi chuyển phiên cho AI.");
    }
  };

  // Filtered session list
  const filteredSessions = sessions.filter((s) => {
    if (filterStatus === "WAITING") return s.status === "WAITING_STAFF";
    if (filterStatus === "STAFF") return s.status === "STAFF_ACTIVE";
    if (filterStatus === "AI") return s.status === "AI_ACTIVE";
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-bakery-chocolate flex items-center gap-2.5">
            <MessageSquare className="w-6 h-6 text-bakery-chocolate shrink-0" />
            <span>Trung Tâm Live Chat &amp; Hỗ Trợ Khách Hàng</span>
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Theo dõi AI tư vấn cho khách và trực tiếp tiếp quản cuộc trò chuyện khi khách yêu cầu gặp Quản lý.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              soundEnabled
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-stone-100 border-stone-200 text-stone-500"
            }`}
            title="Bật/Tắt chuông báo khi có khách gọi quản lý"
          >
            <Bell className={`w-3.5 h-3.5 ${soundEnabled ? "text-amber-600 fill-amber-600" : ""}`} />
            <span>{soundEnabled ? "Chuông: Bật" : "Chuông: Tắt"}</span>
          </button>

          <button
            type="button"
            onClick={() => loadSessions()}
            aria-label="Làm mới danh sách hội thoại"
            title="Làm mới danh sách"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 transition cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Panel Switcher (<1024px) */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-stone-200/60 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePanel("list")}
          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition ${
            mobilePanel === "list"
              ? "bg-white text-bakery-chocolate shadow-sm"
              : "text-stone-600 hover:text-stone-900"
          }`}
        >
          Danh sách ({sessions.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel("chat")}
          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition ${
            mobilePanel === "chat"
              ? "bg-white text-bakery-chocolate shadow-sm"
              : "text-stone-600 hover:text-stone-900"
          }`}
        >
          Cửa sổ chat {currentSession ? `(#${currentSession.id.slice(-4)})` : ""}
        </button>
      </div>

      {/* Main Chat Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:h-[750px] bg-white rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden">
        {/* Left Column: Sessions List (4 cols on desktop, full panel on mobile when mobilePanel === 'list') */}
        <div
          className={`lg:col-span-4 lg:border-r border-stone-200/80 flex-col h-[560px] lg:h-full bg-bakery-paper/60 ${
            mobilePanel === "list" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Filter Bar */}
          <div className="p-3.5 border-b border-stone-200/80 space-y-2.5 bg-white">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
              <span>Hội thoại ({sessions.length})</span>
              {prevWaitingCountRef.current > 0 && (
                <span className="bg-rose-500 text-white text-xs font-bold px-2.5 py-0.5 rounded-full animate-bounce">
                  {prevWaitingCountRef.current} chờ quản lý
                </span>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
              <button
                type="button"
                onClick={() => setFilterStatus("ALL")}
                className={`min-h-[44px] px-3 py-2 rounded-xl font-medium whitespace-nowrap transition cursor-pointer ${
                  filterStatus === "ALL"
                    ? "bg-bakery-chocolate text-white"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus("WAITING")}
                className={`min-h-[44px] px-3 py-2 rounded-xl font-medium whitespace-nowrap transition cursor-pointer ${
                  filterStatus === "WAITING"
                    ? "bg-amber-600 text-white"
                    : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                }`}
              >
                Chờ Quản lý
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus("STAFF")}
                className={`min-h-[44px] px-3 py-2 rounded-xl font-medium whitespace-nowrap transition cursor-pointer ${
                  filterStatus === "STAFF"
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                }`}
              >
                Đang hỗ trợ
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus("AI")}
                className={`min-h-[44px] px-3 py-2 rounded-xl font-medium whitespace-nowrap transition cursor-pointer ${
                  filterStatus === "AI"
                    ? "bg-stone-700 text-white"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                AI tự động
              </button>
            </div>
          </div>

          {/* Session Items List */}
          <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
            {isLoadingList && sessions.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500">
                Đang tải danh sách hội thoại...
              </div>
            ) : filteredSessions.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500">
                Chưa có phiên chat nào theo bộ lọc này.
              </div>
            ) : (
              filteredSessions.map((s) => {
                const isSelected = s.id === selectedSessionId;
                const isWaiting = s.status === "WAITING_STAFF";
                const isStaff = s.status === "STAFF_ACTIVE";

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedSessionId(s.id);
                      setMobilePanel("chat");
                    }}
                    className={`w-full min-h-[44px] text-left p-3.5 transition flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-white shadow-sm border-l-4 border-l-bakery-chocolate"
                        : "hover:bg-white/80"
                    }`}
                  >
                    <div className="relative w-10 h-10 rounded-2xl bg-bakery-cream text-bakery-chocolate flex items-center justify-center shrink-0 font-bold text-xs border border-stone-200">
                      {isWaiting ? "🛎️" : isStaff ? "👨‍🍳" : "🤖"}
                      {s.unreadAdminCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                          {s.unreadAdminCount}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs text-stone-900 truncate">
                          {s.customerName || "Khách hàng"}
                        </span>
                        <span className="text-xs text-stone-400 shrink-0">
                          {new Date(s.updatedAt).toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <p className="text-xs text-stone-500 truncate mt-0.5">
                        {s.lastMessage || "Chưa có tin nhắn"}
                      </p>

                      <div className="mt-1.5 flex items-center gap-1.5">
                        {isWaiting && (
                          <span className="bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold px-2 py-0.5 rounded-full">
                            🟡 Chờ Quản lý
                          </span>
                        )}
                        {isStaff && (
                          <span className="bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold px-2 py-0.5 rounded-full">
                            🟢 Đang chat trực tiếp
                          </span>
                        )}
                        {s.status === "AI_ACTIVE" && (
                          <span className="bg-stone-100 text-stone-600 text-xs font-medium px-2 py-0.5 rounded-full">
                            🤖 AI tự động
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Chat Box & Interventions (8 cols on desktop, full panel on mobile when mobilePanel === 'chat') */}
        <div
          className={`lg:col-span-8 flex-col h-[580px] lg:h-full bg-white ${
            mobilePanel === "chat" ? "flex" : "hidden lg:flex"
          }`}
        >
          {currentSession ? (
            <>
              {/* Chat Session Header */}
              <div className="p-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2 bg-bakery-paper/80">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobilePanel("list")}
                    aria-label="Quay lại danh sách hội thoại"
                    className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="w-10 h-10 rounded-2xl bg-bakery-chocolate text-bakery-gold flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                    {currentSession.status === "WAITING_STAFF" ? "🛎️" : "👨‍🍳"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm text-stone-900 truncate">
                        {currentSession.customerName || "Khách hàng vãng lai"}
                      </h3>
                      {currentSession.customerPhone && (
                        <span className="text-xs text-stone-500 font-mono">
                          • SĐT: {currentSession.customerPhone}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <span className="text-xs text-stone-500 font-mono">
                        Mã phiên: #{currentSession.id.slice(-8)}
                      </span>
                      {currentSession.status === "WAITING_STAFF" && (
                        <span className="bg-amber-100 text-amber-900 text-xs font-bold px-2 py-0.5 rounded-full">
                          Khách đang chờ Quản lý trả lời
                        </span>
                      )}
                      {currentSession.status === "STAFF_ACTIVE" && (
                        <span className="bg-emerald-100 text-emerald-900 text-xs font-bold px-2 py-0.5 rounded-full">
                          Quản lý đang trực tiếp hỗ trợ
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Handover & Actions */}
                <div className="flex items-center gap-2">
                  {currentSession.status === "STAFF_ACTIVE" && (
                    <button
                      type="button"
                      onClick={handleHandoverToAI}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-200 text-stone-700 bg-white text-xs font-semibold hover:bg-stone-50 transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                      title="Chuyển lại cho AI tiếp tục tư vấn bánh"
                    >
                      <Bot className="w-3.5 h-3.5 text-bakery-chocolate" />
                      <span>Chuyển lại cho AI</span>
                    </button>
                  )}
                  {currentSession.status === "WAITING_STAFF" && (
                    <span className="text-xs text-amber-700 font-bold animate-pulse flex items-center gap-1">
                      <span>⚡</span> Hãy gửi tin nhắn bên dưới để tiếp quản
                    </span>
                  )}
                </div>
              </div>

              {/* Messages Body */}
              <div
                ref={messagesContainerRef}
                onScroll={handleMessagesScroll}
                className="flex-1 overflow-y-auto p-4 space-y-4 bg-bakery-paper/30"
              >
                {isLoadingMessages && messages.length === 0 ? (
                  <div className="text-center text-xs text-stone-500 py-12">
                    Đang tải cuộc trò chuyện...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-xs text-stone-500 py-12">
                    Chưa có tin nhắn trong phiên này.
                  </div>
                ) : (
                  messages.map((m) => {
                    const isStaff = m.sender === "ADMIN";
                    const isAI = m.sender === "AI";

                    return (
                      <div
                        key={m.id}
                        className={`flex gap-2.5 max-w-[85%] ${
                          isStaff ? "ml-auto flex-row-reverse" : ""
                        }`}
                      >
                        {/* Avatar */}
                        <div
                          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs shadow-sm ${
                            isStaff
                              ? "bg-bakery-chocolate text-white"
                              : isAI
                              ? "bg-amber-100 text-amber-800"
                              : "bg-stone-200 text-stone-700"
                          }`}
                        >
                          {isStaff ? "👨‍🍳" : isAI ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                        </div>

                        {/* Bubble */}
                        <div className="space-y-1 min-w-0">
                          <div
                            className={`flex items-center gap-1.5 text-xs text-stone-500 ${
                              isStaff ? "justify-end" : ""
                            }`}
                          >
                            <span className="font-semibold text-stone-700">{m.senderName}</span>
                            <span>•</span>
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString("vi-VN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>

                          <div
                            className={`p-3.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                              isStaff
                                ? "bg-bakery-chocolate text-white rounded-tr-sm"
                                : isAI
                                ? "bg-amber-50/80 text-stone-800 border border-amber-200/60 rounded-tl-sm"
                                : "bg-white text-stone-900 border border-stone-200/80 rounded-tl-sm"
                            }`}
                          >
                            <p className="whitespace-pre-line break-words">{m.content}</p>

                            {/* Render Attached Products if any */}
                            {m.products && m.products.length > 0 && (
                              <div className="mt-2.5 pt-2 border-t border-amber-200/40 space-y-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-amber-800 block">
                                  Thẻ bánh AI đề xuất:
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {m.products.map((p: any, idx: number) => (
                                    <div
                                      key={idx}
                                      className="p-2 bg-white rounded-xl border border-stone-200 flex items-center gap-2"
                                    >
                                      <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-stone-100">
                                        <Image
                                          src={p.image || "/images/cakes/hero-cake.jpg"}
                                          alt={p.name}
                                          fill
                                          sizes="40px"
                                          className="object-cover"
                                        />
                                      </div>
                                      <div className="min-w-0">
                                        <p className="font-bold text-xs truncate text-stone-900">
                                          {p.name}
                                        </p>
                                        <p className="text-xs text-bakery-chocolate font-bold tabular-nums">
                                          {formatVND(p.price)}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Quick Reply Templates & Reply Box */}
              <div className="p-3.5 border-t border-stone-200 bg-white space-y-2.5">
                {/* Quick Templates */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                  <span className="text-stone-500 shrink-0 text-xs font-semibold">
                    Mẫu phản hồi nhanh:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleSendReply(
                        undefined,
                        "Dạ Sweetie Cake xin chào anh/chị! Em là Quản lý tiệm bánh đây ạ, em có thể hỗ trợ anh/chị chọn vị bánh nhé! 🎂✨"
                      )
                    }
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 whitespace-nowrap transition cursor-pointer"
                  >
                    👋 Chào khách &amp; hỗ trợ
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSendReply(
                        undefined,
                        "Dạ tiệm có nhận làm bánh theo mẫu riêng và giao hỏa tốc xe lạnh trong 2 giờ tại TP.HCM & Hà Nội ạ! 🛵💨"
                      )
                    }
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 whitespace-nowrap transition cursor-pointer"
                  >
                    ⏰ Báo thời gian giao gấp 2h
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSendReply(
                        undefined,
                        "Dạ tặng anh/chị mã giảm giá BANHMOI10 (giảm 10% cho đơn bánh đầu tiên) để trải nghiệm bánh tươi của tiệm nhé ạ! 🎟️"
                      )
                    }
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 whitespace-nowrap transition cursor-pointer"
                  >
                    🎟️ Tặng mã giảm giá 10%
                  </button>
                </div>

                {/* Reply Form */}
                <form onSubmit={handleSendReply} className="flex gap-2">
                  <input
                    id="admin-chat-reply-input"
                    type="text"
                    aria-label="Nhập tin nhắn phản hồi cho khách hàng"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Nhập tin nhắn phản hồi trực tiếp với tư cách Quản Lý..."
                    className="flex-1 min-w-0 min-h-[44px] border border-stone-200 rounded-2xl px-4 py-2.5 text-xs outline-none focus:border-bakery-chocolate"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim() || isSending}
                    className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-bakery-chocolate text-white text-xs font-bold hover:bg-bakery-chocolate-light transition shadow-warm flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send className={`w-3.5 h-3.5 ${isSending ? "animate-spin" : ""}`} />
                    <span>{isSending ? "Đang gửi..." : "Gửi Khách"}</span>
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-stone-500 space-y-2">
              <MessageSquare className="w-12 h-12 text-stone-300" />
              <p className="text-xs font-semibold">
                Chọn một cuộc trò chuyện ở cột bên trái để xem và hỗ trợ khách hàng.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
