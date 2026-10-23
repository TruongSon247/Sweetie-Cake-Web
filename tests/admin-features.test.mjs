import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { prisma } from "../src/lib/prisma.ts";
import { getHomepageConfig, saveHomepageConfig, resetHomepageConfig, DEFAULT_HOMEPAGE_CONFIG } from "../src/lib/homepage-config.ts";
import { slugifyVietnamese } from "../src/lib/formatters.ts";
import { POST as postProduct } from "../src/app/api/products/route.ts";

test("TC-ADMIN-01: Homepage CMS Config - Get, Update & Reset", async () => {
  // 1. Get default config
  const initialConfig = await getHomepageConfig();
  assert.ok(initialConfig.hero.titleLine1, "Should have default hero title");
  assert.equal(typeof initialConfig.announcement.enabled, "boolean", "Should have announcement enabled flag");

  // 2. Update config
  const customConfig = {
    ...initialConfig,
    announcement: {
      ...initialConfig.announcement,
      badge: "Ưu đãi Tết 2027",
      text: "Tặng kèm bộ nến hoàng gia cho mọi đơn bánh sinh nhật",
      hotline: "1900 9999",
      couponCode: "TET2027",
    },
    hero: {
      ...initialConfig.hero,
      titleLine1: "Hương Vị Mùa Lễ Hội",
      titleHighlight: "Đậm Đà & Sang Trọng",
    },
  };

  const saved = await saveHomepageConfig(customConfig);
  assert.equal(saved.announcement.badge, "Ưu đãi Tết 2027");
  assert.equal(saved.hero.titleLine1, "Hương Vị Mùa Lễ Hội");

  // 3. Verify persistence in DB
  const reloaded = await getHomepageConfig();
  assert.equal(reloaded.announcement.badge, "Ưu đãi Tết 2027");
  assert.equal(reloaded.announcement.hotline, "1900 9999");
  assert.equal(reloaded.hero.titleLine1, "Hương Vị Mùa Lễ Hội");

  // 4. Reset config to default
  const resetResult = await resetHomepageConfig();
  assert.equal(resetResult.announcement.badge, DEFAULT_HOMEPAGE_CONFIG.announcement.badge);
  assert.equal(resetResult.hero.titleLine1, DEFAULT_HOMEPAGE_CONFIG.hero.titleLine1);
});

test("TC-ADMIN-02: Product Real Photo & Metadata Update via Database", async () => {
  // Find an existing cake in Prisma DB
  const product = await prisma.product.findFirst();
  assert.ok(product, "Should have at least one product in DB");

  const originalStock = product.stock;
  const originalPrice = product.basePrice;
  const testRealPhotoUrl = "/uploads/products/real-cake-test-1234.webp";

  // Update product with real photo and new price/stock
  const updated = await prisma.product.update({
    where: { id: product.id },
    data: {
      stock: originalStock + 5,
      basePrice: originalPrice + 20000,
      images: JSON.stringify([testRealPhotoUrl]),
    },
  });

  assert.equal(updated.stock, originalStock + 5);
  assert.equal(updated.basePrice, originalPrice + 20000);
  assert.ok(updated.images.includes("real-cake-test-1234.webp"));

  // Restore original state
  await prisma.product.update({
    where: { id: product.id },
    data: {
      stock: originalStock,
      basePrice: originalPrice,
      images: product.images,
    },
  });
});

test("TC-ADMIN-03: Chat Session Lifecycle - Create, User Message & Request Staff", async () => {
  // 1. Create a test session
  const session = await prisma.chatSession.create({
    data: {
      customerName: "Khách hàng Thử Nghiệm",
      status: "AI_ACTIVE",
      lastMessage: "Xin chào",
      messages: {
        create: {
          sender: "AI",
          senderName: "Trợ lý AI Bếp Bánh",
          content: "Dạ Sweetie Cake xin chào anh/chị!",
        },
      },
    },
    include: { messages: true },
  });

  assert.ok(session.id);
  assert.equal(session.status, "AI_ACTIVE");
  assert.equal(session.messages.length, 1);

  // 2. Customer sends a regular inquiry
  const userMsg = await prisma.chatMessage.create({
    data: {
      sessionId: session.id,
      sender: "USER",
      senderName: "Khách hàng Thử Nghiệm",
      content: "Tiệm có bánh nào ít ngọt cho người ăn kiêng không?",
    },
  });
  assert.equal(userMsg.sender, "USER");

  // 3. Customer requests human staff / manager
  const staffRequestMsg = await prisma.chatMessage.create({
    data: {
      sessionId: session.id,
      sender: "USER",
      senderName: "Khách hàng Thử Nghiệm",
      content: "Tôi muốn gặp quản lý tiệm để đặt bánh cưới đặc biệt gấp",
    },
  });

  // System marks session as WAITING_STAFF
  const waitingSession = await prisma.chatSession.update({
    where: { id: session.id },
    data: {
      status: "WAITING_STAFF",
      unreadAdminCount: { increment: 1 },
      lastMessage: staffRequestMsg.content,
    },
  });

  assert.equal(waitingSession.status, "WAITING_STAFF");
  assert.equal(waitingSession.unreadAdminCount, 1);

  // 4. Admin views the session (clears unread count)
  const openedSession = await prisma.chatSession.update({
    where: { id: session.id },
    data: { unreadAdminCount: 0 },
  });
  assert.equal(openedSession.unreadAdminCount, 0);

  // 5. Admin sends direct reply to customer
  const adminReply = await prisma.chatMessage.create({
    data: {
      sessionId: session.id,
      sender: "ADMIN",
      senderName: "Bếp Trưởng & Quản Lý Sweetie Cake",
      content: "Dạ em chào anh/chị! Em là Quản lý tiệm, em sẽ hỗ trợ thiết kế bánh cưới riêng cho mình nhé ạ!",
    },
  });
  assert.equal(adminReply.sender, "ADMIN");

  const staffActiveSession = await prisma.chatSession.update({
    where: { id: session.id },
    data: {
      status: "STAFF_ACTIVE",
      lastMessage: adminReply.content,
      unreadCustomerCount: { increment: 1 },
    },
  });
  assert.equal(staffActiveSession.status, "STAFF_ACTIVE");
  assert.equal(staffActiveSession.unreadCustomerCount, 1);

  // 6. Admin completes consultation and hands back to AI
  const handoverSession = await prisma.chatSession.update({
    where: { id: session.id },
    data: {
      status: "AI_ACTIVE",
    },
  });
  assert.equal(handoverSession.status, "AI_ACTIVE");

  // Cleanup test session
  await prisma.chatSession.delete({
    where: { id: session.id },
  });
});

test("TC-ADMIN-04: Chatbot Human Intent Detection Logic", () => {
  const HUMAN_REQUEST_REGEX =
    /(gặp|nói chuyện|trao đổi|tư vấn trực tiếp|kết nối).*(quản lý|chủ tiệm|nhân viên|người thật|tư vấn viên|bếp trưởng)|(quản lý|nhân viên|người thật).*(hỗ trợ|tư vấn|nói chuyện|giúp)/i;

  assert.equal(HUMAN_REQUEST_REGEX.test("Cho tôi gặp quản lý"), true);
  assert.equal(HUMAN_REQUEST_REGEX.test("tôi muốn gặp quản lý tiệm"), true);
  assert.equal(HUMAN_REQUEST_REGEX.test("Tôi cần nói chuyện với nhân viên"), true);
  assert.equal(HUMAN_REQUEST_REGEX.test("Yêu cầu gặp chủ tiệm gấp"), true);
  assert.equal(HUMAN_REQUEST_REGEX.test("Có người thật tư vấn không"), true);

  // Regular cake queries should NOT trigger staff takeover
  assert.equal(HUMAN_REQUEST_REGEX.test("Bánh sinh nhật dâu tây giá bao nhiêu?"), false);
  assert.equal(HUMAN_REQUEST_REGEX.test("Có freeship không?"), false);
  assert.equal(HUMAN_REQUEST_REGEX.test("Tra cứu đơn hàng SW-123456"), false);
});

test("TC-ADMIN-05: Vietnamese Slugification & Product Custom Badge / Position Persistence", async () => {
  // 1. Test slugifyVietnamese rules
  assert.equal(slugifyVietnamese("Bánh kem DVTS"), "banh-kem-dvts");
  assert.equal(slugifyVietnamese("Bánh Mousse Đào & Dâu Tây"), "banh-mousse-dao-dau-tay");
  assert.equal(slugifyVietnamese("Đặc sản Đà Lạt 100%"), "dac-san-da-lat-100");
  assert.equal(slugifyVietnamese("  Áo Dài & Bánh Ngọt  "), "ao-dai-banh-ngot");

  // 2. Test updating custom badge & position in Prisma DB
  const product = await prisma.product.findFirst();
  assert.ok(product, "Should find a product");

  const originalBadge = product.badge;
  const originalBadgePos = product.badgePosition;

  const updated = await prisma.product.update({
    where: { id: product.id },
    data: {
      badge: "Bánh Mới Nướng",
      badgePosition: "right",
    },
  });

  assert.equal(updated.badge, "Bánh Mới Nướng");
  assert.equal(updated.badgePosition, "right");

  // Verify persistence
  const reloaded = await prisma.product.findUnique({
    where: { id: product.id },
  });
  assert.equal(reloaded?.badge, "Bánh Mới Nướng");
  assert.equal(reloaded?.badgePosition, "right");

  // Restore
  await prisma.product.update({
    where: { id: product.id },
    data: {
      badge: originalBadge,
      badgePosition: originalBadgePos || "left",
    },
  });
});

test("TC-ADMIN-06: Product Create, Custom Badge & Delete Lifecycle", async () => {
  const testId = `test-cake-${Date.now()}`;
  const testSlug = slugifyVietnamese("Bánh Thử Nghiệm Xoá");

  // 1. Create a product with custom badge
  const created = await prisma.product.create({
    data: {
      id: testId,
      name: "Bánh Thử Nghiệm Xoá",
      slug: testSlug,
      categoryId: "banh-sinh-nhat",
      basePrice: 320000,
      images: JSON.stringify(["/images/cakes/cake-strawberry-shortcake.jpg"]),
      badge: "Giảm 10%",
      badgePosition: "left",
      shortDescription: "Bánh dùng để test luồng xoá sản phẩm.",
      description: "Mô tả chi tiết bánh test.",
      storageInstructions: "Bảo quản ngăn mát 2°C - 6°C.",
      ingredients: JSON.stringify(["Bơ", "Sữa"]),
      allergens: JSON.stringify(["Sữa"]),
      variants: {
        create: [
          {
            id: `var-${testId}-1`,
            name: "Size 16cm",
            sizeCm: 16,
            servings: "4-6 người",
            priceDelta: 0,
          },
        ],
      },
    },
    include: { variants: true },
  });

  assert.equal(created.id, testId);
  assert.equal(created.badge, "Giảm 10%");
  assert.equal(created.badgePosition, "left");
  assert.equal(created.variants.length, 1);

  // 2. Query product by ID and slug
  const foundById = await prisma.product.findUnique({
    where: { id: testId },
    include: { variants: true },
  });
  assert.ok(foundById);
  assert.equal(foundById.name, "Bánh Thử Nghiệm Xoá");

  const foundBySlug = await prisma.product.findUnique({
    where: { slug: testSlug },
  });
  assert.ok(foundBySlug);

  // 3. Delete product variants and product
  await prisma.cakeVariant.deleteMany({
    where: { productId: testId },
  });
  await prisma.product.delete({
    where: { id: testId },
  });

  // 4. Verify product no longer exists
  const deleted = await prisma.product.findUnique({
    where: { id: testId },
  });
  assert.equal(deleted, null, "Product should be deleted from DB");
});

test("TC-ADMIN-07: Safe Deletion of Products with OrderItems and Variant History", async () => {
  const timestamp = Date.now();
  const testId = `test-order-cake-${timestamp}`;
  const testSlug = `banh-co-lich-su-don-hang-${timestamp}`;
  const testOrderId = `SW-TEST-DEL-${timestamp}`;

  // 1. Create a product with variant
  await prisma.product.create({
    data: {
      id: testId,
      name: "Bánh Có Lịch Sử Đơn Hàng",
      slug: testSlug,
      categoryId: "banh-sinh-nhat",
      basePrice: 350000,
      images: JSON.stringify(["/images/cakes/cake-strawberry-shortcake.jpg"]),
      shortDescription: "Bánh test đơn hàng.",
      description: "Mô tả chi tiết.",
      storageInstructions: "Bảo quản ngăn mát 2°C - 6°C.",
      ingredients: JSON.stringify(["Bột mì", "Bơ"]),
      allergens: JSON.stringify(["Sữa"]),
      variants: {
        create: [
          {
            id: `var-${testId}-1`,
            name: "Size 16cm",
            sizeCm: 16,
            servings: "4-6 người",
            priceDelta: 0,
          },
        ],
      },
    },
  });

  // 2. Create an order referencing this product
  await prisma.order.create({
    data: {
      id: testOrderId,
      customerName: "Khách Hàng Thử Nghiệm",
      customerPhone: "0987654321",
      customerEmail: "test@sweetiecake.vn",
      city: "Hồ Chí Minh",
      district: "Quận 1",
      ward: "Bến Nghé",
      address: "123 Lê Lợi",
      deliveryDate: "2026-10-25",
      deliveryTimeSlot: "10:00 - 12:00",
      subtotal: 350000,
      totalAmount: 350000,
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      status: "PENDING",
      statusHistory: JSON.stringify([]),
      items: {
        create: [
          {
            productId: testId,
            productName: "Bánh Có Lịch Sử Đơn Hàng",
            productImage: "/images/cakes/cake-strawberry-shortcake.jpg",
            variantName: "Size 16cm",
            quantity: 1,
            unitPrice: 350000,
            totalPrice: 350000,
            customization: "{}",
          },
        ],
      },
    },
  });

  // 3. Verify order items exist
  const orderItemsCount = await prisma.orderItem.count({
    where: { productId: testId },
  });
  assert.equal(orderItemsCount, 1);

  // 4. Perform complete clean deletion (matching route handler)
  await prisma.orderItem.deleteMany({
    where: { productId: testId },
  });
  await prisma.cakeVariant.deleteMany({
    where: { productId: testId },
  });
  await prisma.product.delete({
    where: { id: testId },
  });

  // 5. Verify product is 100% removed
  const deletedProduct = await prisma.product.findUnique({
    where: { id: testId },
  });
  assert.equal(deletedProduct, null, "Product should be cleanly deleted even if it had orders");

  // Clean up test order
  await prisma.order.delete({
    where: { id: testOrderId },
  });
});

test("TC-ADMIN-08: Admin Product Creation - Error handling on server rejection (400, 403) and no fake LocalStorage persistence (DATA-NEW-01)", async () => {
  // 1. Unauthenticated or Customer session -> 403, no DB record created
  const timestamp = Date.now();
  const testCakeName = `Bánh Mẫu Lỗi Test ${timestamp}`;
  const reqAnon = new NextRequest("http://localhost:3000/api/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: testCakeName,
      categoryId: "banh-sinh-nhat",
      basePrice: 350000,
      images: ["/images/cakes/cake-strawberry-shortcake.jpg"],
      variants: [{ name: "16cm", sizeCm: 16, servings: "4-6 người", priceDelta: 0 }],
    }),
  });

  const resAnon = await postProduct(reqAnon);
  assert.equal(resAnon.status, 403, "Anonymous attempt to create product must return 403");
  const dataAnon = await resAnon.json();
  assert.equal(dataAnon.success, false);

  // Verify product does not exist in DB
  const uncreatedProduct = await prisma.product.findFirst({
    where: { name: testCakeName },
  });
  assert.equal(uncreatedProduct, null, "Failed request must not persist to DB");

  // 2. Mock Admin Session
  const nextAuth = await import("next-auth/next");
  const originalGetSession = nextAuth.getServerSession;
  nextAuth.getServerSession = async () => ({
    user: { id: "admin-id", role: "ADMIN", name: "Admin Test" },
  });

  let createdProductId = null;
  try {
    // 3. Admin session with invalid payload (missing variants) -> 400 with descriptive error
    const reqInvalid = new NextRequest("http://localhost:3000/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: testCakeName,
        categoryId: "banh-sinh-nhat",
        basePrice: 350000,
        images: ["/images/cakes/cake-strawberry-shortcake.jpg"],
        variants: [], // Empty variants violates schema min(1)
      }),
    });

    const resInvalid = await postProduct(reqInvalid);
    assert.equal(resInvalid.status, 400, "Invalid payload must return 400");
    const dataInvalid = await resInvalid.json();
    assert.equal(dataInvalid.success, false);
    assert.ok(dataInvalid.message, "Must return descriptive error message to display in toast");

    // 4. Admin session with valid payload -> 200 with success: true and data in DB
    const validCakeName = `Bánh Chuẩn Admin ${timestamp}`;
    const reqValid = new NextRequest("http://localhost:3000/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: validCakeName,
        categoryId: "banh-sinh-nhat",
        basePrice: 420000,
        images: ["/images/cakes/cake-strawberry-shortcake.jpg"],
        badge: "Mới Ra Mắt",
        badgePosition: "left",
        shortDescription: "Bánh kem tươi cao cấp tạo bởi Admin.",
        description: "Mô tả chi tiết bánh kem tươi cao cấp tạo bởi Admin.",
        ingredients: ["Bơ Pháp", "Kem tươi"],
        allergens: ["Sữa", "Trứng"],
        storageInstructions: "Bảo quản ngăn mát 2°C - 6°C.",
        preparationHours: 2,
        stock: 15,
        variants: [
          {
            name: "Size 16cm (4-6 người)",
            sizeCm: 16,
            servings: "4-6 người",
            priceDelta: 0,
          },
        ],
      }),
    });

    const resValid = await postProduct(reqValid);
    assert.equal(resValid.status, 200, "Valid admin product creation must return 200");
    const dataValid = await resValid.json();
    assert.equal(dataValid.success, true);
    assert.ok(dataValid.data?.id, "Created product must return ID");
    createdProductId = dataValid.data.id;

    // Verify persisted in DB
    const persisted = await prisma.product.findUnique({
      where: { id: createdProductId },
      include: { variants: true },
    });
    assert.ok(persisted, "Product must be successfully persisted in SQLite database");
    assert.equal(persisted.name, validCakeName);
    assert.equal(persisted.badge, "Mới Ra Mắt");
    assert.equal(persisted.variants.length, 1);
  } finally {
    nextAuth.getServerSession = originalGetSession;
    if (createdProductId) {
      await prisma.cakeVariant.deleteMany({ where: { productId: createdProductId } }).catch(() => {});
      await prisma.product.delete({ where: { id: createdProductId } }).catch(() => {});
    }
  }
});


