import React from "react";
import HeroSection from "@/components/home/HeroSection";
import CategoryGrid from "@/components/home/CategoryGrid";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import CustomCakeCta from "@/components/home/CustomCakeCta";
import BrandStory from "@/components/home/BrandStory";
import Testimonials from "@/components/home/Testimonials";
import FaqSection from "@/components/home/FaqSection";
import { PRODUCTS } from "@/data/products";

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <HeroSection />
      <CategoryGrid />
      <FeaturedProducts products={PRODUCTS} />
      <CustomCakeCta />
      <BrandStory />
      <Testimonials />
      <FaqSection />
    </div>
  );
}
