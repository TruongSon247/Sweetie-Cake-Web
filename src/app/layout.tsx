import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import AnnouncementBar from "@/components/layout/AnnouncementBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/layout/CartDrawer";
import ChatbotWidget from "@/components/chat/ChatbotWidget";
import JsonLd from "@/components/seo/JsonLd";

const playfair = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-playfair",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-jakarta",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://sweetiecake.vn";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sweetie Cake - Tiệm Bánh Kem & Bánh Sinh Nhật Cao Cấp",
    template: "%s | Sweetie Cake",
  },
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
  authors: [{ name: "Sweetie Cake Artisan Patisserie" }],
  creator: "Sweetie Cake",
  publisher: "Sweetie Cake",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    title: "Sweetie Cake - Haute Pâtisserie & Bakery",
    description: "Bánh kem tươi cao cấp, 100% nguyên liệu bơ sữa Pháp và hoa quả tươi tự nhiên.",
    url: siteUrl,
    siteName: "Sweetie Cake",
    locale: "vi_VN",
    type: "website",
    images: [
      {
        url: "/images/cakes/hero-cake.jpg",
        width: 1200,
        height: 630,
        alt: "Sweetie Cake - Haute Pâtisserie & Bakery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sweetie Cake - Haute Pâtisserie & Bakery",
    description: "Bánh kem tươi cao cấp, 100% nguyên liệu bơ sữa Pháp và hoa quả tươi tự nhiên.",
    images: ["/images/cakes/hero-cake.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      className={`scroll-smooth ${playfair.variable} ${jakarta.variable}`}
    >
      <head>
        <JsonLd type="bakery" />
      </head>
      <body className="min-h-screen flex flex-col bg-bakery-paper text-stone-900 font-sans antialiased selection:bg-bakery-pink-light selection:text-bakery-chocolate">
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
