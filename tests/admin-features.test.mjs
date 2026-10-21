import test from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../src/lib/prisma.ts";
import { getHomepageConfig, saveHomepageConfig, resetHomepageConfig, DEFAULT_HOMEPAGE_CONFIG } from "../src/lib/homepage-config.ts";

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
