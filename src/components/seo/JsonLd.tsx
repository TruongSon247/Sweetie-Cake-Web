import React from "react";
import { Product } from "@/lib/types";

interface BakeryJsonLdProps {
  type: "bakery";
}

interface ProductJsonLdProps {
  type: "product";
  product: Product;
}

type JsonLdProps = BakeryJsonLdProps | ProductJsonLdProps;

export default function JsonLd(props: JsonLdProps) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://sweetiecake.vn";

  if (props.type === "bakery") {
    const bakerySchema = {
      "@context": "https://schema.org",
      "@type": "Bakery",
      "@id": `${baseUrl}/#bakery`,
      name: "Sweetie Cake - Haute Pâtisserie & Bakery",
      description:
        "Tiệm bánh kem thủ công phong cách Pháp cao cấp. Chuyên bánh sinh nhật sang trọng, mousse tráng gương, bánh cưới nghệ thuật và bánh thiết kế theo yêu cầu.",
      url: baseUrl,
      logo: `${baseUrl}/images/cakes/hero-cake.jpg`,
      image: `${baseUrl}/images/cakes/hero-cake.jpg`,
      telephone: "+84909888999",
      priceRange: "150.000₫ - 3.500.000₫",
      paymentAccepted: ["Cash", "VietQR", "Bank Transfer", "Credit Card"],
      currenciesAccepted: "VND",
      address: {
        "@type": "PostalAddress",
        streetAddress: "128 Pasteur, Bến Nghé, Quận 1",
        addressLocality: "Thành phố Hồ Chí Minh",
        addressRegion: "Hồ Chí Minh",
        postalCode: "70000",
        addressCountry: "VN",
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: 10.7769,
        longitude: 106.7009,
      },
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
          opens: "07:30",
          closes: "21:30",
        },
      ],
      sameAs: [
        "https://www.facebook.com/sweetiecake.vn",
        "https://www.instagram.com/sweetiecake.vn",
      ],
    };

    return (
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bakerySchema) }}
      />
    );
  }

  if (props.type === "product" && props.product) {
    const p = props.product;
    const imageUrls = p.images.map((img) =>
      img.startsWith("http") ? img : `${baseUrl}${img}`
    );

    const productSchema = {
      "@context": "https://schema.org",
      "@type": "Product",
      "@id": `${baseUrl}/products/${p.slug}#product`,
      name: p.name,
      description: p.shortDescription || p.description,
      image: imageUrls,
      sku: p.id,
      brand: {
        "@type": "Brand",
        name: "Sweetie Cake",
      },
      offers: {
        "@type": "Offer",
        url: `${baseUrl}/products/${p.slug}`,
        priceCurrency: "VND",
        price: p.basePrice,
        priceValidUntil: "2027-12-31",
        availability:
          p.stock > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
        seller: {
          "@type": "Bakery",
          name: "Sweetie Cake",
        },
      },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: p.rating || 5.0,
        reviewCount: p.reviewCount || 24,
        bestRating: "5",
        worstRating: "1",
      },
    };

    return (
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
    );
  }

  return null;
}
