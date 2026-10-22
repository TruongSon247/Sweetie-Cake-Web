import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PRODUCTS } from "@/data/products";
import { Product } from "@/lib/types";
import { slugifyVietnamese } from "@/lib/formatters";
import ProductDetailClient from "./ProductDetailClient";
import JsonLd from "@/components/seo/JsonLd";
import { Metadata } from "next";

export const dynamic = "force-dynamic";

async function getProduct(slugParam: string): Promise<Product | null> {
  const rawSlug = slugParam || "";
  const decodedSlug = decodeURIComponent(rawSlug).trim();
  const slugified = slugifyVietnamese(decodedSlug);

  try {
    const dbProduct = await prisma.product.findFirst({
      where: {
        OR: [
          { slug: decodedSlug },
          { id: decodedSlug },
          { slug: rawSlug },
          ...(slugified ? [{ slug: slugified }] : []),
        ],
      },
      include: {
        category: true,
        variants: true,
      },
    });

    if (dbProduct) {
      // Disallow public access to archived / soft-deleted products
      if (!dbProduct.isActive) {
        return null;
      }

      let images: string[] = [];
      let ingredients: string[] = [];
      let allergens: string[] = [];
      try {
        images = JSON.parse(dbProduct.images);
      } catch {
        images = [dbProduct.images];
      }
      try {
        ingredients = JSON.parse(dbProduct.ingredients);
      } catch {}
      try {
        allergens = JSON.parse(dbProduct.allergens);
      } catch {}

      return {
        id: dbProduct.id,
        name: dbProduct.name,
        slug: dbProduct.slug,
        categoryId: dbProduct.categoryId as any,
        basePrice: dbProduct.basePrice,
        originalPrice: dbProduct.originalPrice || undefined,
        images,
        badge: dbProduct.badge || undefined,
        badgePosition: (dbProduct.badgePosition as "left" | "right") || "left",
        shortDescription: dbProduct.shortDescription,
        description: dbProduct.description,
        ingredients,
        allergens,
        storageInstructions: dbProduct.storageInstructions,
        preparationHours: dbProduct.preparationHours,
        isBestSeller: dbProduct.isBestSeller,
        isNewArrival: dbProduct.isNewArrival,
        isFeatured: dbProduct.isFeatured,
        rating: dbProduct.rating,
        reviewCount: dbProduct.reviewCount,
        stock: dbProduct.stock,
        variants: dbProduct.variants.map((v: (typeof dbProduct.variants)[number]) => ({
          id: v.id,
          name: v.name,
          sizeCm: v.sizeCm,
          servings: v.servings,
          priceDelta: v.priceDelta,
        })),
      };
    }
  } catch (err) {
    console.error("Error fetching product by slug from DB:", err);
  }

  // Fallback to static PRODUCTS
  const staticP = PRODUCTS.find(
    (p) =>
      p.slug === decodedSlug ||
      p.id === decodedSlug ||
      p.slug === rawSlug ||
      (slugified && p.slug === slugified)
  );

  return staticP || null;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = await getProduct(params.slug);
  if (!product) {
    return { title: "Không tìm thấy sản phẩm | Sweetie Cake" };
  }
  return {
    title: `${product.name} - Tiệm Bánh Sweetie Cake`,
    description: product.shortDescription,
    openGraph: {
      title: product.name,
      description: product.shortDescription,
      images: product.images[0] ? [product.images[0]] : [],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const product = await getProduct(params.slug);
  if (!product) {
    notFound();
  }

  return (
    <>
      <JsonLd type="product" product={product} />
      <ProductDetailClient product={product} />
    </>
  );
}
