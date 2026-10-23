import React from "react";
import HeroSection from "@/components/sections/home/HeroSection";
import CategoryGrid from "@/components/sections/home/CategoryGrid";
import FeaturedProducts from "@/components/sections/home/FeaturedProducts";
import CustomCakeCta from "@/components/sections/home/CustomCakeCta";
import BrandStory from "@/components/sections/home/BrandStory";
import Testimonials from "@/components/sections/home/Testimonials";
import FaqSection from "@/components/sections/home/FaqSection";
import { PRODUCTS } from "@/data/products";
import { prisma } from "@/lib/prisma";
import { getHomepageConfig } from "@/lib/homepage-config";
import { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const config = await getHomepageConfig();

  let products: Product[] = PRODUCTS;
  try {
    const dbProducts = await prisma.product.findMany({
      where: { isActive: true },
      include: { variants: true },
      take: 8,
      orderBy: { createdAt: "desc" },
    });

    if (dbProducts && dbProducts.length > 0) {
      products = dbProducts.map((p: (typeof dbProducts)[number]) => {
        let images: string[] = [];
        let ingredients: string[] = [];
        let allergens: string[] = [];
        try {
          images = JSON.parse(p.images);
        } catch {
          images = [p.images];
        }
        try {
          ingredients = JSON.parse(p.ingredients);
        } catch {}
        try {
          allergens = JSON.parse(p.allergens);
        } catch {}

        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          categoryId: p.categoryId as any,
          basePrice: p.basePrice,
          originalPrice: p.originalPrice || undefined,
          images,
          badge: p.badge || undefined,
          badgePosition: (p.badgePosition as "left" | "right") || "left",
          shortDescription: p.shortDescription,
          description: p.description,
          ingredients,
          allergens,
          storageInstructions: p.storageInstructions,
          preparationHours: p.preparationHours,
          isBestSeller: p.isBestSeller,
          isNewArrival: p.isNewArrival,
          isFeatured: p.isFeatured,
          rating: p.rating,
          reviewCount: p.reviewCount,
          stock: p.stock,
          variants: p.variants.map((v: (typeof dbProducts)[number]["variants"][number]) => ({
            id: v.id,
            name: v.name,
            sizeCm: v.sizeCm,
            servings: v.servings,
            priceDelta: v.priceDelta,
          })),
        };
      });
    }
  } catch (error) {
    console.error("Error loading homepage products from DB:", error);
  }

  return (
    <div className="flex flex-col min-h-screen">
      <HeroSection config={config.hero} />
      <CategoryGrid />
      <FeaturedProducts products={products} />
      <CustomCakeCta />
      <BrandStory />
      <Testimonials />
      <FaqSection />
    </div>
  );
}
