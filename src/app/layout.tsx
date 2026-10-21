import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import AnnouncementBar from "@/components/layout/AnnouncementBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/layout/CartDrawer";
import ChatbotWidget from "@/components/chat/ChatbotWidget";

export const metadata: Metadata = {
  title: "Sweetie Cake - Tiệm Bánh Kem & Bánh Sinh Nhật Cao Cấp",
  description:
    "Tiệm bánh kem thủ công phong cách Pháp. Chuyên bánh sinh nhật sang trọng, mousse tráng gương, bánh cưới nghệ thuật và bánh thiết kế theo yêu cầu. Giao hỏa tốc điều hòa tại TP.HCM & Hà Nội.",
  keywords: [
    "bánh sinh nhật",
    "tiệm bánh kem cao cấp",
    "sweetie cake",
    "bánh mousse",
    "bánh cưới",
    "đặt bánh theo yêu cầu",
    "bento cake",
  ],
  openGraph: {
    title: "Sweetie Cake - Haute Pâtisserie & Bakery",
    description: "Bánh kem tươi cao cấp, 100% nguyên liệu bơ sữa Pháp và hoa quả tươi tự nhiên.",
    type: "website",
    locale: "vi_VN",
    images: ["/images/cakes/hero-cake.jpg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="scroll-smooth">
      <body className="min-h-screen flex flex-col bg-[#FAF8F5] text-stone-900 antialiased selection:bg-pink-100 selection:text-stone-900">
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <AnnouncementBar />
              <Navbar />
              <main className="flex-1">{children}</main>
              <Footer />
              <CartDrawer />
              <ChatbotWidget />
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
