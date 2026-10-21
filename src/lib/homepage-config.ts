import { prisma } from "@/lib/prisma";

export interface HomepageConfig {
  announcement: {
    enabled: boolean;
    badge: string;
    text: string;
    hotline: string;
    couponCode: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleHighlight: string;
    subtitle: string;
    ctaPrimaryText: string;
    ctaPrimaryLink: string;
    ctaSecondaryText: string;
    ctaSecondaryLink: string;
    imageUrl: string;
  };
  bakeryInfo: {
    hours: string;
    address: string;
    shippingPromise: string;
  };
  featured: {
    title: string;
    subtitle: string;
  };
}

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfig = {
  announcement: {
    enabled: true,
    badge: "Ưu đãi tháng 10",
    text: "Miễn phí giao hàng hỏa tốc điều hòa cho đơn từ 500.000 ₫",
    hotline: "1900 8888",
    couponCode: "FREESHIP",
  },
  hero: {
    badge: "Haute Pâtisserie Française & Bento Cake",
    titleLine1: "Nghệ Thuật Bánh Kem",
    titleHighlight: "Thuần Khiết & Tinh Tế",
    subtitle:
      "Từng chiếc bánh được chế tác thủ công mỗi sớm từ kem tươi nhập khẩu, bơ Pháp thượng hạng và hoa quả mọng tươi trong ngày.",
    ctaPrimaryText: "Khám Phá Thực Đơn",
    ctaPrimaryLink: "/products",
    ctaSecondaryText: "Đặt Bánh Thiết Kế Riêng",
    ctaSecondaryLink: "/custom-cake",
    imageUrl: "/images/cakes/hero-cake.jpg",
  },
  bakeryInfo: {
    hours: "08:00 - 21:30 hàng ngày",
    address: "128 Pasteur, Quận 1, TP. Hồ Chí Minh",
    shippingPromise: "Giao hỏa tốc xe lạnh điều hòa bảo quản 2°C - 6°C",
  },
  featured: {
    title: "Bộ Sưu Tập Bánh Kem Nổi Bật",
    subtitle: "Những tác phẩm ngọt ngào được yêu thích nhất trong tuần của Sweetie Cake",
  },
};

const HOMEPAGE_CONFIG_KEY = "homepage_config";

export async function getHomepageConfig(): Promise<HomepageConfig> {
  try {
    const record = await prisma.siteSetting.findUnique({
      where: { key: HOMEPAGE_CONFIG_KEY },
    });

    if (!record || !record.value) {
      return DEFAULT_HOMEPAGE_CONFIG;
    }

    const parsed = JSON.parse(record.value);
    return {
      ...DEFAULT_HOMEPAGE_CONFIG,
      ...parsed,
      announcement: {
        ...DEFAULT_HOMEPAGE_CONFIG.announcement,
        ...(parsed.announcement || {}),
      },
      hero: {
        ...DEFAULT_HOMEPAGE_CONFIG.hero,
        ...(parsed.hero || {}),
      },
      bakeryInfo: {
        ...DEFAULT_HOMEPAGE_CONFIG.bakeryInfo,
        ...(parsed.bakeryInfo || {}),
      },
      featured: {
        ...DEFAULT_HOMEPAGE_CONFIG.featured,
        ...(parsed.featured || {}),
      },
    };
  } catch (error) {
    console.error("[getHomepageConfig Error]:", error);
    return DEFAULT_HOMEPAGE_CONFIG;
  }
}

export async function saveHomepageConfig(config: HomepageConfig): Promise<HomepageConfig> {
  const jsonValue = JSON.stringify(config);
  await prisma.siteSetting.upsert({
    where: { key: HOMEPAGE_CONFIG_KEY },
    update: { value: jsonValue },
    create: { key: HOMEPAGE_CONFIG_KEY, value: jsonValue },
  });
  return config;
}

export async function resetHomepageConfig(): Promise<HomepageConfig> {
  return await saveHomepageConfig(DEFAULT_HOMEPAGE_CONFIG);
}
