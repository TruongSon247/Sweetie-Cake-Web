import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CATEGORIES } from "../src/data/categories";
import { PRODUCTS } from "../src/data/products";
import { COUPONS } from "../src/data/coupons";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting Sweetie Cake database seed...");

  // 1. Seed Users (Admin & Customer)
  console.log("Seeding users...");
  const adminSecret =
    process.env.SEED_ADMIN_PASSWORD ||
    (process.env.NODE_ENV === "production"
      ? (() => {
          throw new Error("Missing SEED_ADMIN_PASSWORD in production environment!");
        })()
      : "Admin@Dev2026");

  const customerSecret =
    process.env.SEED_CUSTOMER_PASSWORD ||
    (process.env.NODE_ENV === "production"
      ? (() => {
          throw new Error("Missing SEED_CUSTOMER_PASSWORD in production environment!");
        })()
      : "Khach@Dev2026");

  const adminPasswordHash = await bcrypt.hash(adminSecret, 10);
  const customerPasswordHash = await bcrypt.hash(customerSecret, 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@sweetiecake.vn" },
    update: {
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      name: "Quản Trị Viên Sweetie",
      phone: "0909888999",
    },
    create: {
      email: "admin@sweetiecake.vn",
      name: "Quản Trị Viên Sweetie",
      phone: "0909888999",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: "khachhang@sweetiecake.vn" },
    update: {
      passwordHash: customerPasswordHash,
      role: "CUSTOMER",
      name: "Nguyễn Thu Hà",
      phone: "0912345678",
    },
    create: {
      email: "khachhang@sweetiecake.vn",
      name: "Nguyễn Thu Hà",
      phone: "0912345678",
      passwordHash: customerPasswordHash,
      role: "CUSTOMER",
    },
  });

  console.log(`✓ Admin user created: ${admin.email}`);
  console.log(`✓ Customer user created: ${customer.email}`);

  // 2. Seed Categories
  console.log("Seeding categories...");
  for (let idx = 0; idx < CATEGORIES.length; idx++) {
    const cat = CATEGORIES[idx];
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        iconName: cat.iconName,
        order: idx,
      },
      create: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        iconName: cat.iconName,
        order: idx,
      },
    });
  }
  console.log(`✓ Seeded ${CATEGORIES.length} categories.`);

  // 3. Seed Products and Variants
  console.log("Seeding products and variants...");
  for (const p of PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        categoryId: p.categoryId,
        basePrice: p.basePrice,
        originalPrice: p.originalPrice || null,
        images: JSON.stringify(p.images),
        shortDescription: p.shortDescription,
        description: p.description,
        ingredients: JSON.stringify(p.ingredients),
        allergens: JSON.stringify(p.allergens),
        storageInstructions: p.storageInstructions,
        preparationHours: p.preparationHours,
        isBestSeller: p.isBestSeller ?? false,
        isNewArrival: p.isNewArrival ?? false,
        isFeatured: p.isFeatured ?? false,
        rating: p.rating,
        reviewCount: p.reviewCount,
        stock: p.stock,
      },
      create: {
        id: p.id,
        name: p.name,
        slug: p.slug,
        categoryId: p.categoryId,
        basePrice: p.basePrice,
        originalPrice: p.originalPrice || null,
        images: JSON.stringify(p.images),
        shortDescription: p.shortDescription,
        description: p.description,
        ingredients: JSON.stringify(p.ingredients),
        allergens: JSON.stringify(p.allergens),
        storageInstructions: p.storageInstructions,
        preparationHours: p.preparationHours,
        isBestSeller: p.isBestSeller ?? false,
        isNewArrival: p.isNewArrival ?? false,
        isFeatured: p.isFeatured ?? false,
        rating: p.rating,
        reviewCount: p.reviewCount,
        stock: p.stock,
      },
    });

    // Delete existing variants and re-seed
    await prisma.cakeVariant.deleteMany({
      where: { productId: product.id },
    });

    for (const v of p.variants) {
      await prisma.cakeVariant.create({
        data: {
          id: v.id,
          productId: product.id,
          name: v.name,
          sizeCm: v.sizeCm,
          servings: v.servings,
          priceDelta: v.priceDelta,
        },
      });
    }
  }
  console.log(`✓ Seeded ${PRODUCTS.length} products with variants.`);

  // 4. Seed Coupons
  console.log("Seeding coupons...");
  for (const c of COUPONS) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {
        discountType: c.discountType.toUpperCase(),
        discountValue: c.discountValue,
        minSpend: c.minSpend,
        maxDiscount: c.maxDiscount || null,
        description: c.description,
        isActive: true,
      },
      create: {
        code: c.code,
        discountType: c.discountType.toUpperCase(),
        discountValue: c.discountValue,
        minSpend: c.minSpend,
        maxDiscount: c.maxDiscount || null,
        description: c.description,
        isActive: true,
      },
    });
  }
  console.log(`✓ Seeded ${COUPONS.length} coupons.`);

  // 5. Seed Initial Orders
  console.log("Seeding initial demo orders...");
  const orderId1 = "SW-849201";
  const existingOrder1 = await prisma.order.findUnique({ where: { id: orderId1 } });
  if (!existingOrder1) {
    await prisma.order.create({
      data: {
        id: orderId1,
        userId: customer.id,
        customerName: "Nguyễn Thu Hà",
        customerPhone: "0912345678",
        customerEmail: "thuha.nguyen@example.com",
        city: "TP. Hồ Chí Minh",
        district: "Quận 1",
        ward: "Phường Bến Nghé",
        address: "128 Đường Lê Lợi",
        deliveryDate: new Date().toISOString().split("T")[0],
        deliveryTimeSlot: "14:00 - 17:00",
        notes: "Giao trước sảnh toà nhà, vui lòng gọi trước 10 phút.",
        subtotal: 510000,
        discountAmount: 50000,
        couponCode: "SWEETIE50K",
        deliveryFee: 0,
        totalAmount: 460000,
        paymentMethod: "VIETQR",
        paymentStatus: "PAID",
        status: "PREPARING",
        statusHistory: JSON.stringify([
          {
            status: "PENDING",
            timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
            note: "Đơn hàng đã được tạo thành công.",
          },
          {
            status: "CONFIRMED",
            timestamp: new Date(Date.now() - 3600000 * 2.5).toISOString(),
            note: "Tiệm bánh đã xác nhận đơn và thanh toán VietQR.",
          },
          {
            status: "PREPARING",
            timestamp: new Date(Date.now() - 3600000 * 1.5).toISOString(),
            note: "Nghệ nhân đang thực hiện làm bánh tươi.",
          },
        ]),
        items: {
          create: [
            {
              productId: "cake-strawberry-shortcake",
              productName: "Strawberry Chantilly Crown",
              productImage: "/images/cakes/cake-strawberry-shortcake.jpg",
              variantName: "Size 18cm (6 - 8 người)",
              quantity: 1,
              unitPrice: 510000,
              totalPrice: 510000,
              customization: JSON.stringify({
                selectedVariantId: "var-18",
                variantName: "Size 18cm (6 - 8 người)",
                sweetnessLevel: "50% (Tiêu chuẩn)",
                cakeMessage: "Chúc Mừng Sinh Nhật Mẹ Yêu",
                candleOption: "Nến tăm pastel",
                includeGiftCard: true,
                giftCardMessage: "Kính chúc mẹ luôn mạnh khoẻ và hạnh phúc!",
              }),
            },
          ],
        },
      },
    });
    console.log(`✓ Seeded initial order: ${orderId1}`);
  }

  // 6. Seed Custom Cake Requests
  const reqId = "REQ-1002";
  const existingReq = await prisma.customCakeRequest.findUnique({ where: { id: reqId } });
  if (!existingReq) {
    await prisma.customCakeRequest.create({
      data: {
        id: reqId,
        customerName: "Lê Hoàng Yến",
        customerPhone: "0933112233",
        customerEmail: "yen.le@company.vn",
        occasion: "Kỷ niệm 10 năm thành lập công ty",
        servingsGuests: "60 - 80 người",
        tiers: "3 tầng nghệ thuật",
        flavor: "Chocolate Valrhona & Vani Madagascar",
        filling: "Dâu tây tươi & Mâm xôi",
        frostingStyle: "Fondant & Dát vàng 24k gắn logo",
        messageOnCake: "Innovate & Grow - 10th Anniversary",
        desiredDeliveryDate: new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0],
        desiredDeliveryTime: "10:00 sáng",
        referenceImageUrl: "/images/cakes/cake-luxury-wedding.jpg",
        budgetEstimate: 3500000,
        quotedPrice: 3800000,
        status: "QUOTED",
        adminNotes: "Đã tư vấn qua Zalo, khách đồng ý mẫu 3 tầng dát nhũ logo.",
      },
    });
    console.log(`✓ Seeded custom cake request: ${reqId}`);
  }

  console.log("🎉 Database seed finished successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
