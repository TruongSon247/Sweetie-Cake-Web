import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { testPrisma } from "./helpers/test-db.mjs";

import { POST as postProduct } from "../src/app/api/products/route.ts";
import { DELETE as deleteProduct, PUT as putProduct } from "../src/app/api/products/[id]/route.ts";
import { PUT as putHomepage, POST as postHomepage } from "../src/app/api/settings/homepage/route.ts";
import { POST as uploadImage } from "../src/app/api/admin/products/upload-image/route.ts";
import { GET as getChats } from "../src/app/api/admin/chats/route.ts";
import { GET as getChatDetail, POST as postChatMessage } from "../src/app/api/admin/chats/[id]/route.ts";
import { POST as validateCoupon } from "../src/app/api/coupons/validate/route.ts";
import { POST as postCustomCake, GET as getCustomCakes } from "../src/app/api/custom-cakes/route.ts";
import { PATCH as patchCustomCake } from "../src/app/api/custom-cakes/[id]/route.ts";
import { GET as getOrder } from "../src/app/api/orders/[id]/route.ts";
import { POST as postOrder, GET as getOrders } from "../src/app/api/orders/route.ts";
import { POST as postCoupon } from "../src/app/api/coupons/route.ts";
import { POST as simulateWebhook } from "../src/app/api/admin/simulate-webhook/route.ts";
import { POST as adminAssistant } from "../src/app/api/ai/admin-assistant/route.ts";
import { PATCH as patchOrderStatus } from "../src/app/api/orders/[id]/status/route.ts";
import { POST as registerUser } from "../src/app/api/auth/register/route.ts";
import { POST as postAiChat } from "../src/app/api/ai/chat/route.ts";
import { POST as postCustomCakeSuggest } from "../src/app/api/ai/custom-cake-suggest/route.ts";
import { GET as getSemanticSearch } from "../src/app/api/search/semantic/route.ts";
import { GET as getRecommendations } from "../src/app/api/recommendations/route.ts";
import { GET as nextAuthGet, POST as nextAuthPost } from "../src/app/api/auth/[...nextauth]/route.ts";
import { resetRateLimiterForTesting } from "../src/lib/rate-limiter.ts";
import { StorageService } from "../src/lib/storage.ts";

test("SEC-01: POST /api/products blocks unauthenticated requests and rejects x-dev-admin header", async () => {
  // 1. Unauthenticated request without headers -> 403
  const reqAnon = new NextRequest("http://localhost:3000/api/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Bánh Giả Mạo 1" }),
  });
  const resAnon = await postProduct(reqAnon);
  assert.equal(resAnon.status, 403, "Anonymous request must be rejected with 403");

  // 2. Request with x-dev-admin: true header -> MUST STILL BE REJECTED with 403
  const reqBypass = new NextRequest("http://localhost:3000/api/products", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-dev-admin": "true",
    },
    body: JSON.stringify({ name: "Bánh Giả Mạo 2" }),
  });
  const resBypass = await postProduct(reqBypass);
  assert.equal(resBypass.status, 403, "x-dev-admin header must not bypass authentication");
});

test("SEC-02: DELETE and PUT /api/products/[id] reject unauthenticated and x-dev-admin requests", async () => {
  const reqDeleteBypass = new NextRequest("http://localhost:3000/api/products/cake-1", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "x-dev-admin": "true",
    },
  });
  const resDelete = await deleteProduct(reqDeleteBypass, { params: { id: "cake-1" } });
  assert.equal(resDelete.status, 403, "DELETE must reject x-dev-admin bypass with 403");

  const reqPutBypass = new NextRequest("http://localhost:3000/api/products/cake-1", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "x-dev-admin": "true",
    },
    body: JSON.stringify({ name: "Tên Đã Đổi Bất Hợp Pháp" }),
  });
  const resPut = await putProduct(reqPutBypass, { params: { id: "cake-1" } });
  assert.equal(resPut.status, 403, "PUT must reject x-dev-admin bypass with 403");
});

test("SEC-03: PUT and POST /api/settings/homepage reject unauthenticated and x-dev-admin requests", async () => {
  const reqPut = new NextRequest("http://localhost:3000/api/settings/homepage", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "x-dev-admin": "true",
    },
    body: JSON.stringify({ hero: { titleLine1: "Hacked Title" } }),
  });
  const resPut = await putHomepage(reqPut);
  assert.equal(resPut.status, 403, "PUT /api/settings/homepage must reject x-dev-admin bypass with 403");

  const reqPost = new NextRequest("http://localhost:3000/api/settings/homepage", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-dev-admin": "true",
    },
    body: JSON.stringify({ action: "reset" }),
  });
  const resPost = await postHomepage(reqPost);
  assert.equal(resPost.status, 403, "POST /api/settings/homepage must reject x-dev-admin bypass with 403");
});

test("SEC-04: POST /api/admin/products/upload-image rejects unauthenticated and x-dev-admin requests", async () => {
  const reqUpload = new NextRequest("http://localhost:3000/api/admin/products/upload-image", {
    method: "POST",
    headers: {
      "x-dev-admin": "true",
    },
  });
  const resUpload = await uploadImage(reqUpload);
  assert.equal(resUpload.status, 403, "upload-image must reject x-dev-admin bypass with 403");
});

test("SEC-05: GET and POST /api/admin/chats rejects unauthenticated and x-dev-admin requests", async () => {
  const reqGetChats = new NextRequest("http://localhost:3000/api/admin/chats", {
    headers: { "x-dev-admin": "true" },
  });
  const resGetChats = await getChats(reqGetChats);
  assert.equal(resGetChats.status, 403, "GET /api/admin/chats must reject x-dev-admin with 403");

  const reqGetChatDetail = new NextRequest("http://localhost:3000/api/admin/chats/session-1", {
    headers: { "x-dev-admin": "true" },
  });
  const resGetChatDetail = await getChatDetail(reqGetChatDetail, { params: { id: "session-1" } });
  assert.equal(resGetChatDetail.status, 403, "GET /api/admin/chats/[id] must reject x-dev-admin with 403");

  const reqPostChat = new NextRequest("http://localhost:3000/api/admin/chats/session-1", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-dev-admin": "true",
    },
    body: JSON.stringify({ action: "send", content: "Tin nhắn giả lập" }),
  });
  const resPostChat = await postChatMessage(reqPostChat, { params: { id: "session-1" } });
  assert.equal(resPostChat.status, 403, "POST /api/admin/chats/[id] must reject x-dev-admin with 403");
});

test("SEC-06: Chat Guest Possession Token & Customer Phone PII Protection", async () => {
  const { GET: getChatSession, POST: createChatSession } = await import(
    "../src/app/api/chat/session/route.ts"
  );
  const { POST: postClientMsg } = await import(
    "../src/app/api/chat/message/route.ts"
  );
  const { POST: postReqStaff } = await import(
    "../src/app/api/chat/request-staff/route.ts"
  );
  const { generateChatToken } = await import("../src/lib/chat-auth.ts");

  // 1. Create a session with a sensitive phone number
  const createReq = new NextRequest("http://localhost:3000/api/chat/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Nguyễn Thị Hương",
      customerPhone: "0909123456",
    }),
  });
  const createRes = await createChatSession(createReq);
  assert.equal(createRes.status, 200);
  const createData = await createRes.json();
  assert.ok(createData.data?.session?.id);
  assert.ok(createData.data?.token, "Must return session possession token");
  const testSessionId = createData.data.session.id;
  const validToken = createData.data.token;

  // Phone must be masked in response to guest
  assert.equal(createData.data.session.customerPhone, "090****456");

  // 2. An attacker tries to retrieve chat session WITHOUT token -> 403 Forbidden
  const reqNoToken = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${testSessionId}`
  );
  const resNoToken = await getChatSession(reqNoToken);
  assert.equal(resNoToken.status, 403, "Access without token must be forbidden with 403");

  // 3. An attacker tries to retrieve chat session with INVALID token -> 403 Forbidden
  const reqBadToken = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${testSessionId}&token=invalid_forged_token_123`
  );
  const resBadToken = await getChatSession(reqBadToken);
  assert.equal(resBadToken.status, 403, "Access with forged token must be forbidden with 403");

  // 4. Legitimate guest with valid token -> 200 OK & phone is masked
  const reqValidToken = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${testSessionId}&token=${validToken}`
  );
  const resValidToken = await getChatSession(reqValidToken);
  assert.equal(resValidToken.status, 200);
  const validData = await resValidToken.json();
  assert.equal(validData.data.session.id, testSessionId);
  assert.equal(validData.data.session.customerPhone, "090****456");

  // 4b. Legitimate guest with valid token in x-chat-token header -> 200 OK & phone is masked
  const reqHeaderToken = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${testSessionId}`,
    {
      headers: { "x-chat-token": validToken },
    }
  );
  const resHeaderToken = await getChatSession(reqHeaderToken);
  assert.equal(resHeaderToken.status, 200);
  const headerData = await resHeaderToken.json();
  assert.equal(headerData.data.session.id, testSessionId);
  assert.equal(headerData.data.session.customerPhone, "090****456");

  // 4c. Malformed / odd-length token in header -> 403 Forbidden
  const reqMalformedToken = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${testSessionId}`,
    {
      headers: { "x-chat-token": "123" },
    }
  );
  const resMalformed = await getChatSession(reqMalformedToken);
  assert.equal(resMalformed.status, 403, "Malformed odd-length token must be rejected with 403");

  // 4d. Token issued for session A cannot access a different session B -> 403 Forbidden
  const otherSession = await testPrisma.chatSession.create({
    data: {
      customerName: "Khách B",
      status: "AI_ACTIVE",
      lastMessage: "Chào",
      customerPhone: "0988777666",
    },
  });
  const reqStolenToken = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${otherSession.id}`,
    {
      headers: { "x-chat-token": validToken },
    }
  );
  const resStolen = await getChatSession(reqStolenToken);
  assert.equal(resStolen.status, 403, "Token for session A must not grant access to session B (403)");
  await testPrisma.chatSession.delete({ where: { id: otherSession.id } }).catch(() => {});

  // 4e. Legitimate guest with valid token in Authorization: Bearer header -> 200 OK
  const reqBearerToken = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${testSessionId}`,
    {
      headers: { authorization: `Bearer ${validToken}` },
    }
  );
  const resBearer = await getChatSession(reqBearerToken);
  assert.equal(resBearer.status, 200, "Valid Authorization: Bearer token must grant 200 OK");
  const bearerData = await resBearer.json();
  assert.equal(bearerData.data.session.id, testSessionId);

  // 4f. Header priority: Valid x-chat-token overrides invalid query token -> 200 OK
  const reqHeaderPriority = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${testSessionId}&token=forged_query_token_fail`,
    {
      headers: { "x-chat-token": validToken },
    }
  );
  const resHeaderPriority = await getChatSession(reqHeaderPriority);
  assert.equal(resHeaderPriority.status, 200, "Valid header token must take precedence over query parameter");

  // 4g. Header priority: Invalid x-chat-token is evaluated over valid query token -> 403 Forbidden
  const reqInvalidHeaderWithValidQuery = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${testSessionId}&token=${validToken}`,
    {
      headers: { "x-chat-token": "invalid_header_token_12345" },
    }
  );
  const resInvalidHeader = await getChatSession(reqInvalidHeaderWithValidQuery);
  assert.equal(resInvalidHeader.status, 403, "Invalid header token must not fall back to query token when header is present");

  // 4h. Header priority: Valid Authorization Bearer overrides invalid query token -> 200 OK
  const reqBearerPriority = new NextRequest(
    `http://localhost:3000/api/chat/session?sessionId=${testSessionId}&token=forged_query_token_fail`,
    {
      headers: { authorization: `Bearer ${validToken}` },
    }
  );
  const resBearerPriority = await getChatSession(reqBearerPriority);
  assert.equal(resBearerPriority.status, 200, "Valid Bearer token must take precedence over query parameter");

  // 5. Sending message without token or with forged token -> 403 Forbidden
  const reqMsgNoToken = new NextRequest("http://localhost:3000/api/chat/message", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: testSessionId,
      content: "Spam tin nhắn không phép",
    }),
  });
  const resMsgNoToken = await postClientMsg(reqMsgNoToken);
  assert.equal(resMsgNoToken.status, 403, "Message without token must be rejected with 403");

  // 6. Requesting staff without token -> 403 Forbidden
  const reqStaffNoToken = new NextRequest("http://localhost:3000/api/chat/request-staff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: testSessionId,
    }),
  });
  const resStaffNoToken = await postReqStaff(reqStaffNoToken);
  assert.equal(resStaffNoToken.status, 403, "Staff request without token must be rejected with 403");
});

test("TEST-NEW-02: Integration test - DELETE /api/products/[id] archives product via route handler and preserves customer order items 100%", async () => {
  const prodId = `cake-test-archive-${Date.now()}`;
  const orderId = `SW-TEST-ARCHIVE-${Date.now()}`;

  // 1. Create a test product
  await testPrisma.product.create({
    data: {
      id: prodId,
      name: "Bánh Tích Hợp Xóa Mềm",
      slug: `cake-test-archive-${Date.now()}`,
      categoryId: "banh-sinh-nhat",
      basePrice: 280000,
      images: "[]",
      shortDescription: "Mô tả test",
      description: "Chi tiết test",
      ingredients: "[]",
      allergens: "[]",
      storageInstructions: "Bảo quản",
      stock: 12,
      isActive: true,
    },
  });

  // 2. Create customer order containing this product
  await testPrisma.order.create({
    data: {
      id: orderId,
      customerName: "Khách Đã Mua Bánh",
      customerPhone: "0909111222",
      customerEmail: "purchaser@test.vn",
      address: "789 Điện Biên Phủ",
      ward: "Đa Kao",
      district: "Quận 1",
      city: "Hồ Chí Minh",
      deliveryDate: "2026-10-30",
      deliveryTimeSlot: "10:00 - 12:00",
      subtotal: 280000,
      totalAmount: 280000,
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      status: "PENDING",
      statusHistory: "[]",
      items: {
        create: [
          {
            productId: prodId,
            productName: "Bánh Tích Hợp Xóa Mềm",
            productImage: "/cake.png",
            variantName: "Size 16cm",
            quantity: 1,
            unitPrice: 280000,
            totalPrice: 280000,
            customization: "{}",
          },
        ],
      },
    },
  });

  // Mock Admin session
  const nextAuth = await import("next-auth/next");
  const originalGetSession = nextAuth.getServerSession;
  nextAuth.getServerSession = async () => ({
    user: { id: "admin-archive-tester", role: "ADMIN", name: "Admin Archive Tester" },
  });

  try {
    // 3. Call the real route handler DELETE /api/products/[id]
    const req = new NextRequest(`http://localhost:3000/api/products/${prodId}`, {
      method: "DELETE",
    });
    const res = await deleteProduct(req, { params: { id: prodId } });
    assert.equal(res.status, 200, "DELETE route handler must return 200 OK");
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.archived, true, "Response must indicate product was archived");

    // 4. Verify in SQLite test.db: Product is archived (isActive: false, stock: 0)
    const archivedProduct = await testPrisma.product.findUnique({ where: { id: prodId } });
    assert.ok(archivedProduct, "Product record must still exist in database");
    assert.equal(archivedProduct.isActive, false, "Product isActive must be false");
    assert.equal(archivedProduct.stock, 0, "Product stock must be set to 0");
    assert.equal(archivedProduct.badge, "Đã ngừng bán", "Product badge must show Đã ngừng bán");

    // 5. CRITICAL: Customer's OrderItem MUST remain 100% intact!
    const orderItemsCount = await testPrisma.orderItem.count({ where: { orderId } });
    assert.equal(orderItemsCount, 1, "Customer order item must remain intact in database!");
    const orderItem = await testPrisma.orderItem.findFirst({ where: { orderId } });
    assert.equal(orderItem?.productId, prodId);
    assert.equal(orderItem?.productName, "Bánh Tích Hợp Xóa Mềm");
  } finally {
    nextAuth.getServerSession = originalGetSession;
    // Cleanup test records
    await testPrisma.orderItem.deleteMany({ where: { orderId } }).catch(() => {});
    await testPrisma.order.delete({ where: { id: orderId } }).catch(() => {});
    await testPrisma.product.delete({ where: { id: prodId } }).catch(() => {});
  }
});

test("SEC-07: Soft-deletion via DELETE /api/products/[id] archives product and preserves order items", async () => {
  const prodId = `cake-test-soft-${Date.now()}`;
  const orderId = `SW-TEST-SOFT-${Date.now()}`;

  // 1. Create a test product
  await testPrisma.product.create({
    data: {
      id: prodId,
      name: "Bánh Sinh Nhật Soft Delete",
      slug: `cake-test-soft-${Date.now()}`,
      categoryId: "banh-sinh-nhat",
      basePrice: 350000,
      images: "[]",
      shortDescription: "Mô tả",
      description: "Chi tiết",
      ingredients: "[]",
      allergens: "[]",
      storageInstructions: "Bảo quản",
      stock: 15,
    },
  });

  // 2. Create customer order containing this product
  await testPrisma.order.create({
    data: {
      id: orderId,
      customerName: "Khách Hàng Được Bảo Vệ",
      customerPhone: "0909999888",
      customerEmail: "protected@test.vn",
      address: "456 Pasteur",
      ward: "Bến Nghé",
      district: "Quận 1",
      city: "Hồ Chí Minh",
      deliveryDate: "2026-10-31",
      deliveryTimeSlot: "10:00 - 12:00",
      subtotal: 350000,
      totalAmount: 350000,
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      status: "PENDING",
      statusHistory: "[]",
      items: {
        create: [
          {
            productId: prodId,
            productName: "Bánh Sinh Nhật Soft Delete",
            productImage: "/cake.png",
            variantName: "Size 18cm",
            quantity: 1,
            unitPrice: 350000,
            totalPrice: 350000,
            customization: "{}",
          },
        ],
      },
    },
  });

  // Mock NextAuth session to ADMIN
  const nextAuth = await import("next-auth/next");
  const originalGetSession = nextAuth.getServerSession;
  nextAuth.getServerSession = async () => ({
    user: { id: "admin-id", role: "ADMIN", name: "Admin Test" },
  });

  try {
    const req = new NextRequest(`http://localhost:3000/api/products/${prodId}`, {
      method: "DELETE",
    });
    const res = await deleteProduct(req, { params: { id: prodId } });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.archived, true, "Must flag product as archived (soft-deleted)");

    // CRITICAL: Order items in customer's order must NOT be deleted!
    const orderItemsCount = await testPrisma.orderItem.count({ where: { orderId } });
    assert.equal(orderItemsCount, 1, "Customer order item must remain intact!");

    // Product should still exist in DB but marked as discontinued with 0 stock
    const updatedProd = await testPrisma.product.findUnique({ where: { id: prodId } });
    assert.ok(updatedProd, "Product record must exist to satisfy foreign keys");
    assert.equal(updatedProd.stock, 0, "Archived product stock must be set to 0");
    assert.equal(updatedProd.badge, "Đã ngừng bán", "Product badge must indicate discontinued");
  } finally {
    nextAuth.getServerSession = originalGetSession;
    await testPrisma.order.delete({ where: { id: orderId } });
    await testPrisma.cakeVariant.deleteMany({ where: { productId: prodId } });
    await testPrisma.product.delete({ where: { id: prodId } });
  }
});

test("SEC-08: POST /api/coupons/validate verifies SQLite database coupons, expiration dates, and minSpend thresholds", async () => {
  const codeValid = `TEST_VALID_${Date.now()}`;
  const codeExpired = `TEST_EXPIRED_${Date.now()}`;
  const codeInactive = `TEST_INACTIVE_${Date.now()}`;

  // 1. Seed test coupons in test database
  await testPrisma.coupon.createMany({
    data: [
      {
        code: codeValid,
        discountType: "PERCENT",
        discountValue: 20,
        minSpend: 200000,
        maxDiscount: 50000,
        description: "Giảm 20% tối đa 50k",
        isActive: true,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days in future
      },
      {
        code: codeExpired,
        discountType: "FIXED",
        discountValue: 30000,
        minSpend: 100000,
        description: "Mã đã hết hạn hôm qua",
        isActive: true,
        expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // expired 1 day ago
      },
      {
        code: codeInactive,
        discountType: "FIXED",
        discountValue: 40000,
        minSpend: 100000,
        description: "Mã bị vô hiệu hóa",
        isActive: false,
      },
    ],
  });

  try {
    // 2. Test valid coupon with eligible subtotal (300,000 VND -> 20% is 60k, capped at maxDiscount 50k)
    const reqValid = new NextRequest("http://localhost:3000/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtotal: 300000, couponCode: codeValid }),
    });
    const resValid = await validateCoupon(reqValid);
    assert.equal(resValid.status, 200);
    const dataValid = await resValid.json();
    assert.equal(dataValid.isValid, true);
    assert.equal(dataValid.discountAmount, 50000, "Should cap discount at maxDiscount");

    // 3. Test valid coupon below minSpend (150,000 VND < 200,000 VND)
    const reqMinSpend = new NextRequest("http://localhost:3000/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtotal: 150000, couponCode: codeValid }),
    });
    const resMinSpend = await validateCoupon(reqMinSpend);
    assert.equal(resMinSpend.status, 200);
    const dataMinSpend = await resMinSpend.json();
    assert.equal(dataMinSpend.isValid, false);
    assert.match(dataMinSpend.message, /tối thiểu/i);

    // 4. Test expired coupon -> must be rejected
    const reqExpired = new NextRequest("http://localhost:3000/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtotal: 300000, couponCode: codeExpired }),
    });
    const resExpired = await validateCoupon(reqExpired);
    assert.equal(resExpired.status, 200);
    const dataExpired = await resExpired.json();
    assert.equal(dataExpired.isValid, false);
    assert.match(dataExpired.message, /hết hạn/i);

    // 5. Test inactive coupon -> must be rejected
    const reqInactive = new NextRequest("http://localhost:3000/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtotal: 300000, couponCode: codeInactive }),
    });
    const resInactive = await validateCoupon(reqInactive);
    assert.equal(resInactive.status, 200);
    const dataInactive = await resInactive.json();
    assert.equal(dataInactive.isValid, false);

    // 6. Test fallback to static coupons (e.g. FREESHIP with subtotal >= 300,000)
    const reqFallback = new NextRequest("http://localhost:3000/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtotal: 350000, couponCode: "FREESHIP" }),
    });
    const resFallback = await validateCoupon(reqFallback);
    assert.equal(resFallback.status, 200);
    const dataFallback = await resFallback.json();
    assert.equal(dataFallback.isValid, true);
    assert.equal(dataFallback.discountAmount, 30000);
  } finally {
    await testPrisma.coupon.deleteMany({
      where: {
        code: { in: [codeValid, codeExpired, codeInactive] },
      },
    });
  }
});

test("SEC-09: POST and GET /api/custom-cakes - Database persistence, admin authentication, and rejection of invalid data", async () => {
  let createdReqId = "";

  try {
    // 1. POST valid custom cake request from customer
    const validPayload = {
      customerName: "Nguyễn Hải Đăng",
      customerPhone: "0987654321",
      customerEmail: "dang.nguyen@test.vn",
      occasion: "Sinh nhật",
      servingsGuests: "10 - 15 người",
      tiers: "1 Tầng",
      flavor: "Chocolate Valrhona 70%",
      filling: "Dâu tây tươi",
      frostingStyle: "Kem bơ Hàn Quốc",
      messageOnCake: "Happy Birthday",
      desiredDeliveryDate: "2026-11-01",
      desiredDeliveryTime: "14:00 - 16:00",
      budgetEstimate: 600000,
    };

    const reqPost = new NextRequest("http://localhost:3000/api/custom-cakes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validPayload),
    });
    const resPost = await postCustomCake(reqPost);
    assert.equal(resPost.status, 200);
    const dataPost = await resPost.json();
    assert.equal(dataPost.success, true);
    assert.ok(dataPost.data?.id, "Must return created request ID");
    createdReqId = dataPost.data.id;

    // Verify it actually saved to SQLite database with adminNotes: null
    const dbRecord = await testPrisma.customCakeRequest.findUnique({
      where: { id: createdReqId },
    });
    assert.ok(dbRecord, "Record must exist in SQLite database");
    assert.equal(dbRecord.customerName, "Nguyễn Hải Đăng");
    assert.equal(dbRecord.status, "PENDING_QUOTE");
    assert.equal(dbRecord.adminNotes, null, "adminNotes must strictly default to null on public creation");

    // 1b. Whitelist validation: Attempt to inject adminNotes, quotedPrice & status via client POST (DATA-NEW-03)
    const reqInject = new NextRequest("http://localhost:3000/api/custom-cakes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...validPayload,
        adminNotes: "Hacked note from malicious customer",
        quotedPrice: 100000,
        status: "CONFIRMED",
      }),
    });
    const resInject = await postCustomCake(reqInject);
    assert.equal(resInject.status, 200);
    const dataInject = await resInject.json();
    const injectDb = await testPrisma.customCakeRequest.findUnique({
      where: { id: dataInject.data.id },
    });
    assert.equal(injectDb.adminNotes, null, "Server whitelist must discard adminNotes from client input (DATA-NEW-03)");
    assert.equal(injectDb.quotedPrice, null, "Server must not allow client to set quotedPrice on creation");
    assert.equal(injectDb.status, "PENDING_QUOTE", "Server must force status PENDING_QUOTE on creation");
    await testPrisma.customCakeRequest.delete({ where: { id: dataInject.data.id } }).catch(() => {});

    // 2. POST with invalid payload (missing customerPhone) -> 400
    const reqInvalid = new NextRequest("http://localhost:3000/api/custom-cakes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerName: "Test No Phone" }),
    });
    const resInvalid = await postCustomCake(reqInvalid);
    assert.equal(resInvalid.status, 400, "Invalid payload must return 400");
    const dataInvalid = await resInvalid.json();
    assert.equal(dataInvalid.success, false);

    // 3. GET /api/custom-cakes without ADMIN session -> 403
    const reqGetAnon = new NextRequest("http://localhost:3000/api/custom-cakes");
    const resGetAnon = await getCustomCakes(reqGetAnon);
    assert.equal(resGetAnon.status, 403, "GET without admin session must return 403");

    // 4. GET /api/custom-cakes with ADMIN session -> 200 with data list
    const nextAuth = await import("next-auth/next");
    const originalGetSession = nextAuth.getServerSession;
    nextAuth.getServerSession = async () => ({
      user: { id: "admin-id", role: "ADMIN", name: "Admin Test" },
    });

    try {
      const reqGetAdmin = new NextRequest("http://localhost:3000/api/custom-cakes");
      const resGetAdmin = await getCustomCakes(reqGetAdmin);
      assert.equal(resGetAdmin.status, 200);
      const dataGetAdmin = await resGetAdmin.json();
      assert.equal(dataGetAdmin.success, true);
      assert.ok(Array.isArray(dataGetAdmin.data));
      const found = dataGetAdmin.data.some((r) => r.id === createdReqId);
      assert.ok(found, "Admin must be able to view created custom cake request");
    } finally {
      nextAuth.getServerSession = originalGetSession;
    }
  } finally {
    if (createdReqId) {
      await testPrisma.customCakeRequest.delete({ where: { id: createdReqId } }).catch(() => {});
    }
  }
});

test("SEC-10: PATCH /api/custom-cakes/[id] enforces admin authentication and updates official quote in database", async () => {
  // Create a temporary request in test database
  const tempId = `REQ-TEST-${Date.now()}`;
  await testPrisma.customCakeRequest.create({
    data: {
      id: tempId,
      customerName: "Khách Hàng Test Quote",
      customerPhone: "0911223344",
      customerEmail: "quote@test.vn",
      occasion: "Kỷ niệm",
      servingsGuests: "20 người",
      tiers: "2 Tầng",
      flavor: "Vani & Dâu",
      filling: "Kem tươi",
      frostingStyle: "Hoa kem bơ",
      desiredDeliveryDate: "2026-11-05",
      desiredDeliveryTime: "10:00 - 12:00",
      budgetEstimate: 1000000,
      status: "PENDING_QUOTE",
    },
  });

  const nextAuth = await import("next-auth/next");
  const originalGetSession = nextAuth.getServerSession;

  try {
    // 1. Unauthenticated PATCH -> 403
    const reqPatchAnon = new NextRequest(`http://localhost:3000/api/custom-cakes/${tempId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quotedPrice: 1200000,
        status: "QUOTED",
      }),
    });
    const resPatchAnon = await patchCustomCake(reqPatchAnon, { params: { id: tempId } });
    assert.equal(resPatchAnon.status, 403, "Unauthenticated PATCH must be rejected with 403");

    // 2. Admin PATCH -> 200 and updates DB
    nextAuth.getServerSession = async () => ({
      user: { id: "admin-id", role: "ADMIN", name: "Admin Test" },
    });

    const reqPatchAdmin = new NextRequest(`http://localhost:3000/api/custom-cakes/${tempId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quotedPrice: 1250000,
        status: "QUOTED",
        adminNotes: "Đã tư vấn qua Zalo và chốt phụ kiện dát vàng.",
      }),
    });
    const resPatchAdmin = await patchCustomCake(reqPatchAdmin, { params: { id: tempId } });
    assert.equal(resPatchAdmin.status, 200);
    const dataPatchAdmin = await resPatchAdmin.json();
    assert.equal(dataPatchAdmin.success, true);

    // Verify DB update
    const updatedDb = await testPrisma.customCakeRequest.findUnique({
      where: { id: tempId },
    });
    assert.equal(updatedDb.quotedPrice, 1250000);
    assert.equal(updatedDb.status, "QUOTED");
    assert.equal(updatedDb.adminNotes, "Đã tư vấn qua Zalo và chốt phụ kiện dát vàng.");
  } finally {
    nextAuth.getServerSession = originalGetSession;
    await testPrisma.customCakeRequest.delete({ where: { id: tempId } }).catch(() => {});
  }
});

test("SEC-11: Order Tracking & StorageService - Non-existent orders return 404, eliminating mock INITIAL_ORDERS fallback", async () => {
  // 1. StorageService defaults to empty array in client environment without fabricated orders
  const orders = StorageService.getOrders();
  assert.equal(Array.isArray(orders), true);
  assert.equal(orders.length, 0, "StorageService must not inject fake INITIAL_ORDERS");

  const fakeOrder = StorageService.getOrderById("SW-849201");
  assert.equal(fakeOrder, undefined, "Mock order SW-849201 must not exist in storage by default");

  // 2. GET /api/orders/[id] for non-existent order ID must return 404
  const req404 = new NextRequest("http://localhost:3000/api/orders/SW-NON-EXISTENT-9999");
  const res404 = await getOrder(req404, { params: { id: "SW-NON-EXISTENT-9999" } });
  assert.equal(res404.status, 404);
  const data404 = await res404.json();
  assert.equal(data404.success, false);
});

test("SEC-12: POST /api/orders atomic conditional transactions prevent race conditions and over-selling", async () => {
  const prodId = `prod-atomic-${Date.now()}`;
  const varId = `var-atomic-${Date.now()}`;
  const createdOrderIds = [];

  // 1. Seed product with stock = 1
  await testPrisma.product.create({
    data: {
      id: prodId,
      name: "Bánh Tồn Kho Giới Hạn",
      slug: `banh-ton-kho-gioi-han-${Date.now()}`,
      categoryId: "banh-sinh-nhat",
      basePrice: 320000,
      images: JSON.stringify(["/cake.png"]),
      shortDescription: "Bánh giới hạn 1 chiếc",
      description: "Chi tiết bánh giới hạn 1 chiếc",
      ingredients: JSON.stringify(["Bột mì", "Bơ"]),
      allergens: JSON.stringify(["Gluten"]),
      storageInstructions: "Bảo quản ngăn mát",
      stock: 1,
      variants: {
        create: [
          {
            id: varId,
            name: "Size 16cm",
            sizeCm: 16,
            servings: "4 - 6 người",
            priceDelta: 0,
          },
        ],
      },
    },
  });

  const makeOrderPayload = (name, phone) => ({
    items: [
      {
        productId: prodId,
        variantId: varId,
        quantity: 1,
        customization: {
          variantName: "Size 16cm",
          sweetnessLevel: "50%",
        },
      },
    ],
    delivery: {
      fullName: name,
      phone: phone,
      email: "atomic@test.vn",
      city: "TP. Hồ Chí Minh",
      district: "Quận 1",
      ward: "Bến Nghé",
      address: "100 Pasteur",
      deliveryDate: "2026-11-20",
      deliveryTimeSlot: "14:00 - 16:00",
    },
    paymentMethod: "COD",
  });

  try {
    // Phase 1: Order 1 buys the single item -> 200, stock becomes 0
    const req1 = new NextRequest("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeOrderPayload("Khách Đặt Hàng 1", "0901111222")),
    });
    const res1 = await postOrder(req1);
    assert.equal(res1.status, 200);
    const data1 = await res1.json();
    assert.equal(data1.success, true);
    createdOrderIds.push(data1.data.orderId);

    const prodAfter1 = await testPrisma.product.findUnique({ where: { id: prodId } });
    assert.equal(prodAfter1.stock, 0, "Stock must decrement to 0");

    // Phase 2: Order 2 tries to buy while stock is 0 -> MUST FAIL with 400
    const req2 = new NextRequest("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeOrderPayload("Khách Đặt Hàng 2", "0903333444")),
    });
    const res2 = await postOrder(req2);
    assert.equal(res2.status, 400);
    const data2 = await res2.json();
    assert.equal(data2.success, false);
    assert.match(data2.message, /không đủ số lượng/i);

    const prodAfter2 = await testPrisma.product.findUnique({ where: { id: prodId } });
    assert.equal(prodAfter2.stock, 0, "Stock must remain 0, never negative");

    // Phase 3: Reset stock to 1 and simulate high-concurrency race condition (Promise.all)
    await testPrisma.product.update({
      where: { id: prodId },
      data: { stock: 1 },
    });

    const reqA = new NextRequest("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeOrderPayload("Khách Concurrency A", "0905555666")),
    });
    const reqB = new NextRequest("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(makeOrderPayload("Khách Concurrency B", "0907777888")),
    });

    const [resA, resB] = await Promise.all([postOrder(reqA), postOrder(reqB)]);
    const statuses = [resA.status, resB.status];
    assert.ok(statuses.includes(200), "Exactly one concurrent request must succeed");
    assert.ok(statuses.includes(400), "The other concurrent request must be rejected with 400");

    if (resA.status === 200) {
      const dataA = await resA.json();
      createdOrderIds.push(dataA.data.orderId);
    }
    if (resB.status === 200) {
      const dataB = await resB.json();
      createdOrderIds.push(dataB.data.orderId);
    }

    const prodFinal = await testPrisma.product.findUnique({ where: { id: prodId } });
    assert.equal(prodFinal.stock, 0, "Final stock must be exactly 0 (no over-selling)");
  } finally {
    for (const ordId of createdOrderIds) {
      await testPrisma.orderItem.deleteMany({ where: { orderId: ordId } }).catch(() => {});
      await testPrisma.order.delete({ where: { id: ordId } }).catch(() => {});
    }
    await testPrisma.cakeVariant.deleteMany({ where: { productId: prodId } }).catch(() => {});
    await testPrisma.product.delete({ where: { id: prodId } }).catch(() => {});
  }
});

test("AUTH-NEW-01: API RBAC Matrix - All protected admin routes reject Anonymous, CUSTOMER, and Session Errors (Fail-Closed)", async () => {
  const nextAuth = await import("next-auth/next");
  const originalGetSession = nextAuth.getServerSession;

  const testCases = [
    { name: "Anonymous (null session)", sessionFn: async () => null },
    { name: "CUSTOMER role session", sessionFn: async () => ({ user: { id: "cust-test-1", role: "CUSTOMER", name: "Khách Thường" } }) },
    { name: "Session Error / Corrupted (Fail-Closed)", sessionFn: async () => { throw new Error("JWT Decryption Error"); } },
  ];

  try {
    for (const tc of testCases) {
      nextAuth.getServerSession = tc.sessionFn;

      // 1. GET /api/admin/chats
      const res1 = await getChats(new NextRequest("http://localhost:3000/api/admin/chats"));
      assert.equal(res1.status, 403, `[${tc.name}] GET /api/admin/chats must return 403`);

      // 2. GET /api/admin/chats/[id]
      const res2 = await getChatDetail(new NextRequest("http://localhost:3000/api/admin/chats/test-session-1"), { params: { id: "test-session-1" } });
      assert.equal(res2.status, 403, `[${tc.name}] GET /api/admin/chats/[id] must return 403`);

      // 3. POST /api/admin/chats/[id]
      const res3 = await postChatMessage(new NextRequest("http://localhost:3000/api/admin/chats/test-session-1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", content: "test" }),
      }), { params: { id: "test-session-1" } });
      assert.equal(res3.status, 403, `[${tc.name}] POST /api/admin/chats/[id] must return 403`);

      // 4. POST /api/admin/products/upload-image
      const res4 = await uploadImage(new NextRequest("http://localhost:3000/api/admin/products/upload-image", { method: "POST" }));
      assert.equal(res4.status, 403, `[${tc.name}] POST /api/admin/products/upload-image must return 403`);

      // 5. POST /api/admin/simulate-webhook
      const res5 = await simulateWebhook(new NextRequest("http://localhost:3000/api/admin/simulate-webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: "SW-849201" }),
      }));
      assert.equal(res5.status, 403, `[${tc.name}] POST /api/admin/simulate-webhook must return 403`);

      // 6. POST /api/ai/admin-assistant
      const res6 = await adminAssistant(new NextRequest("http://localhost:3000/api/ai/admin-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate-description", productName: "Bánh Test" }),
      }));
      assert.equal(res6.status, 403, `[${tc.name}] POST /api/ai/admin-assistant must return 403`);

      // 7. POST /api/coupons
      const res7 = await postCoupon(new NextRequest("http://localhost:3000/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "HACK99", discountType: "PERCENT", discountValue: 50, description: "Hack" }),
      }));
      assert.equal(res7.status, 403, `[${tc.name}] POST /api/coupons must return 403`);

      // 8. GET /api/custom-cakes
      const res8 = await getCustomCakes(new NextRequest("http://localhost:3000/api/custom-cakes"));
      assert.equal(res8.status, 403, `[${tc.name}] GET /api/custom-cakes must return 403`);

      // 9. PATCH /api/custom-cakes/[id]
      const res9 = await patchCustomCake(new NextRequest("http://localhost:3000/api/custom-cakes/REQ-1002", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "QUOTED", quotedPrice: 100000 }),
      }), { params: { id: "REQ-1002" } });
      assert.equal(res9.status, 403, `[${tc.name}] PATCH /api/custom-cakes/[id] must return 403`);

      // 10. POST /api/products
      const res10 = await postProduct(new NextRequest("http://localhost:3000/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Bánh Hack" }),
      }));
      assert.equal(res10.status, 403, `[${tc.name}] POST /api/products must return 403`);

      // 11. PUT /api/products/[id]
      const res11 = await putProduct(new NextRequest("http://localhost:3000/api/products/cake-strawberry-shortcake", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Bánh Sửa Hack" }),
      }), { params: { id: "cake-strawberry-shortcake" } });
      assert.equal(res11.status, 403, `[${tc.name}] PUT /api/products/[id] must return 403`);

      // 12. DELETE /api/products/[id]
      const res12 = await deleteProduct(new NextRequest("http://localhost:3000/api/products/cake-strawberry-shortcake", {
        method: "DELETE",
      }), { params: { id: "cake-strawberry-shortcake" } });
      assert.equal(res12.status, 403, `[${tc.name}] DELETE /api/products/[id] must return 403`);

      // 13. PUT /api/settings/homepage
      const res13 = await putHomepage(new NextRequest("http://localhost:3000/api/settings/homepage", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ heroTitle: "Hacked Title" }),
      }));
      assert.equal(res13.status, 403, `[${tc.name}] PUT /api/settings/homepage must return 403`);

      // 14. POST /api/settings/homepage
      const res14 = await postHomepage(new NextRequest("http://localhost:3000/api/settings/homepage", {
        method: "POST",
      }));
      assert.equal(res14.status, 403, `[${tc.name}] POST /api/settings/homepage must return 403`);

      // 15. PATCH /api/orders/[id]/status (Arbitrary admin status transition to PREPARING)
      const res15 = await patchOrderStatus(new NextRequest("http://localhost:3000/api/orders/SW-849201/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PREPARING" }),
      }), { params: { id: "SW-849201" } });
      assert.equal(res15.status, 403, `[${tc.name}] PATCH /api/orders/[id]/status (admin status) must return 403`);
    }
  } finally {
    nextAuth.getServerSession = originalGetSession;
  }
});

test("AUTH-NEW-02: Zero Side-Effects - Unauthorized mutations leave database 100% untouched", async () => {
  const nextAuth = await import("next-auth/next");
  const originalGetSession = nextAuth.getServerSession;

  const failureScenarios = [
    {
      name: "Unauthorized CUSTOMER session",
      sessionFn: async () => ({
        user: { id: "attacker-cust", role: "CUSTOMER", name: "Attacker" },
      }),
    },
    {
      name: "Session Error / Exception (Fail-Closed)",
      sessionFn: async () => {
        throw new Error("Simulated Database / Auth Provider Failure");
      },
    },
  ];

  try {
    for (const scenario of failureScenarios) {
      nextAuth.getServerSession = scenario.sessionFn;

      const couponCountBefore = await testPrisma.coupon.count();
      const productCountBefore = await testPrisma.product.count();
      const orderBefore = await testPrisma.order.findUnique({ where: { id: "SW-849201" } });

      // Attempt 1: Unauthorized coupon creation
      const resCoupon = await postCoupon(new NextRequest("http://localhost:3000/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: `UNAUTH_COUPON_${Date.now()}`,
          discountType: "FIXED",
          discountValue: 100000,
          description: "Zero side effect test",
        }),
      }));
      assert.equal(resCoupon.status, 403, `[${scenario.name}] postCoupon must return 403`);
      const couponCountAfter = await testPrisma.coupon.count();
      assert.equal(couponCountAfter, couponCountBefore, `[${scenario.name}] Coupon table count must NOT increase on 403`);

      // Attempt 2: Unauthorized product creation
      const resProduct = await postProduct(new NextRequest("http://localhost:3000/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Bánh Xâm Nhập Bất Hợp Pháp",
          categoryId: "banh-sinh-nhat",
          basePrice: 500000,
          shortDescription: "Mô tả test",
          description: "Mô tả chi tiết",
          storageInstructions: "Bảo quản lạnh",
          ingredients: ["Bơ", "Sữa"],
          allergens: ["Sữa"],
          images: ["/test.jpg"],
        }),
      }));
      assert.equal(resProduct.status, 403, `[${scenario.name}] postProduct must return 403`);
      const productCountAfter = await testPrisma.product.count();
      assert.equal(productCountAfter, productCountBefore, `[${scenario.name}] Product table count must NOT increase on 403`);

      // Attempt 3: Unauthorized order status change
      const resOrder = await patchOrderStatus(new NextRequest("http://localhost:3000/api/orders/SW-849201/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "READY" }),
      }), { params: { id: "SW-849201" } });
      assert.equal(resOrder.status, 403, `[${scenario.name}] patchOrderStatus must return 403`);
      const orderAfter = await testPrisma.order.findUnique({ where: { id: "SW-849201" } });
      assert.equal(orderAfter?.status, orderBefore?.status, `[${scenario.name}] Order status in DB must NOT change on 403`);
    }
  } finally {
    nextAuth.getServerSession = originalGetSession;
  }
});

test("AUTH-NEW-03: Rate Limiting & Payload Size Constraints on POST /api/custom-cakes and POST /api/orders", async () => {
  resetRateLimiterForTesting();

  try {
    // 1. Oversized Base64 image payload on POST /api/custom-cakes (> 7MB Base64 string)
    const oversizedBase64 = "data:image/jpeg;base64," + "A".repeat(8 * 1024 * 1024);
    const reqOversized = new NextRequest("http://localhost:3000/api/custom-cakes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Nguyễn Văn Thử",
        customerPhone: "0912345678",
        occasion: "Sinh nhật",
        servingsGuests: "10 người",
        tiers: "1 Tầng",
        flavor: "Vani",
        filling: "Dâu tây",
        frostingStyle: "Kem tươi",
        desiredDeliveryDate: "2026-11-20",
        desiredDeliveryTime: "10:00 - 12:00",
        referenceImageUrl: oversizedBase64,
      }),
    });
    const resOversized = await postCustomCake(reqOversized);
    assert.equal(resOversized.status, 400, "Oversized image payload must be rejected with 400 Bad Request");
    const dataOversized = await resOversized.json();
    assert.match(dataOversized.message, /vượt quá 5MB/i);

    // 2. IP Rate limiting on POST /api/custom-cakes (20 requests limit)
    const testIp = "203.0.113.88";
    let hitRateLimit = false;
    for (let i = 0; i < 25; i++) {
      const reqRate = new NextRequest("http://localhost:3000/api/custom-cakes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": testIp,
        },
        body: JSON.stringify({
          customerName: `Khách Spam ${i}`,
          customerPhone: "0912345678",
          occasion: "Sinh nhật",
          servingsGuests: "10 người",
          tiers: "1 Tầng",
          flavor: "Vani",
          filling: "Dâu tây",
          frostingStyle: "Kem tươi",
          desiredDeliveryDate: "2026-11-20",
          desiredDeliveryTime: "10:00 - 12:00",
        }),
      });
      const resRate = await postCustomCake(reqRate);
      if (resRate.status === 429) {
        hitRateLimit = true;
        assert.ok(resRate.headers.get("Retry-After"), "Rate-limited response must include Retry-After header");
        break;
      }
    }
    assert.equal(hitRateLimit, true, "Rapid requests from same IP must trigger 429 Too Many Requests");

    // 3. IP Rate limiting on POST /api/orders (30 requests limit)
    const testOrderIp = "203.0.113.99";
    let hitOrderRateLimit = false;
    for (let i = 0; i < 35; i++) {
      const reqOrderRate = new NextRequest("http://localhost:3000/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": testOrderIp,
        },
        body: JSON.stringify({
          items: [{ productId: "cake-strawberry-shortcake", variantId: "var-1", quantity: 1, customization: {} }],
          delivery: {
            fullName: "Khách Rate Limit",
            phone: "0901234567",
            city: "Hồ Chí Minh",
            district: "Quận 1",
            ward: "Bến Nghé",
            address: "123 Lê Lợi",
            deliveryDate: "2026-11-20",
            deliveryTimeSlot: "10:00 - 12:00",
          },
        }),
      });
      const resOrderRate = await postOrder(reqOrderRate);
      if (resOrderRate.status === 429) {
        hitOrderRateLimit = true;
        assert.ok(resOrderRate.headers.get("Retry-After"), "Rate-limited response on /api/orders must include Retry-After header");
        break;
      }
    }
    assert.equal(hitOrderRateLimit, true, "Rapid requests on POST /api/orders must trigger 429 Too Many Requests");
  } finally {
    resetRateLimiterForTesting();
  }
});

test("AUTH-NEW-04: Public & Special Route Handlers - Parameter validation & behavior audit", async () => {
  // 1. POST /api/auth/register
  // Missing required fields
  const reqRegBad = new NextRequest("http://localhost:3000/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "invalid-email" }),
  });
  const resRegBad = await registerUser(reqRegBad);
  assert.equal(resRegBad.status, 400, "Register with missing fields must return 400");

  // Duplicate email
  const reqRegDup = new NextRequest("http://localhost:3000/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Admin Duplicate",
      email: "admin@sweetiecake.vn",
      phone: "0909999888",
      password: "secretpassword123",
    }),
  });
  const resRegDup = await registerUser(reqRegDup);
  assert.equal(resRegDup.status, 400, "Register with existing email must return 400");
  const dataRegDup = await resRegDup.json();
  assert.match(dataRegDup.message, /đã được đăng ký/);

  // 2. POST /api/ai/chat
  // Empty messages array -> 400
  const reqAiEmpty = new NextRequest("http://localhost:3000/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [] }),
  });
  const resAiEmpty = await postAiChat(reqAiEmpty);
  assert.equal(resAiEmpty.status, 400);

  // Oversized user message (> 500 chars) -> 400
  const reqAiLong = new NextRequest("http://localhost:3000/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [{ role: "user", content: "A".repeat(505) }],
    }),
  });
  const resAiLong = await postAiChat(reqAiLong);
  assert.equal(resAiLong.status, 400);
  const dataAiLong = await resAiLong.json();
  assert.match(dataAiLong.message, /vượt quá 500 ký tự/);

  // Valid AI chat request -> 200
  const reqAiOk = new NextRequest("http://localhost:3000/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [{ role: "user", content: "Tiệm có bánh nào ngon giới thiệu mình với?" }],
    }),
  });
  const resAiOk = await postAiChat(reqAiOk);
  assert.equal(resAiOk.status, 200);
  const dataAiOk = await resAiOk.json();
  assert.equal(dataAiOk.success, true);
  assert.ok(dataAiOk.message);

  // 3. POST /api/ai/custom-cake-suggest
  // Empty prompt and image -> 400
  const reqSuggestEmpty = new NextRequest("http://localhost:3000/api/ai/custom-cake-suggest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: "" }),
  });
  const resSuggestEmpty = await postCustomCakeSuggest(reqSuggestEmpty);
  assert.equal(resSuggestEmpty.status, 400);

  // Valid prompt -> 200
  const reqSuggestOk = new NextRequest("http://localhost:3000/api/ai/custom-cake-suggest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: "Bánh sinh nhật 1 tầng hoa dâu tây thanh nhẹ" }),
  });
  const resSuggestOk = await postCustomCakeSuggest(reqSuggestOk);
  assert.equal(resSuggestOk.status, 200);
  const dataSuggestOk = await resSuggestOk.json();
  assert.equal(dataSuggestOk.success, true);
  assert.ok(dataSuggestOk.data?.tiers);

  // 4. GET /api/search/semantic
  // Empty query -> 200 with empty array
  const reqSearchEmpty = new NextRequest("http://localhost:3000/api/search/semantic?q=");
  const resSearchEmpty = await getSemanticSearch(reqSearchEmpty);
  assert.equal(resSearchEmpty.status, 200);
  const dataSearchEmpty = await resSearchEmpty.json();
  assert.deepEqual(dataSearchEmpty.data, []);

  // Valid search query -> 200 with results
  const reqSearchMatcha = new NextRequest("http://localhost:3000/api/search/semantic?q=matcha");
  const resSearchMatcha = await getSemanticSearch(reqSearchMatcha);
  assert.equal(resSearchMatcha.status, 200);
  const dataSearchMatcha = await resSearchMatcha.json();
  assert.equal(dataSearchMatcha.success, true);
  assert.ok(dataSearchMatcha.data.length > 0);

  // 5. GET /api/recommendations
  // Missing productId on similar -> 400
  const reqRecBad = new NextRequest("http://localhost:3000/api/recommendations?type=similar");
  const resRecBad = await getRecommendations(reqRecBad);
  assert.equal(resRecBad.status, 400);

  // Invalid recommendation type -> 400
  const reqRecInvalid = new NextRequest("http://localhost:3000/api/recommendations?type=unknown_type");
  const resRecInvalid = await getRecommendations(reqRecInvalid);
  assert.equal(resRecInvalid.status, 400);

  // Valid recommendation -> 200
  const reqRecOk = new NextRequest("http://localhost:3000/api/recommendations?type=similar&productId=cake-strawberry-shortcake");
  const resRecOk = await getRecommendations(reqRecOk);
  assert.equal(resRecOk.status, 200);
  const dataRecOk = await resRecOk.json();
  assert.equal(dataRecOk.success, true);
  assert.ok(dataRecOk.count > 0);

  // 6. NextAuth handler exports check
  assert.equal(typeof nextAuthGet, "function", "GET /api/auth/[...nextauth] must be exported function");
  assert.equal(typeof nextAuthPost, "function", "POST /api/auth/[...nextauth] must be exported function");
});

test("SEC-CUSTOMER-ISOLATION: Customer A cannot view or access Customer B's orders, and cannot access B's order details without phone verification", async () => {
  const userBId = `user-b-${Date.now()}`;
  const userAId = `user-a-${Date.now()}`;
  const orderBId = `SW-ISO-B-${Date.now()}`;
  const phoneB = "0987111222";

  // 1. Create Customer B and their order in DB
  await testPrisma.user.create({
    data: {
      id: userBId,
      email: `customer-b-${Date.now()}@sweetie.vn`,
      name: "Khách Hàng B",
      phone: phoneB,
      role: "CUSTOMER",
      passwordHash: "test_password_hash_123456",
    },
  });

  await testPrisma.order.create({
    data: {
      id: orderBId,
      userId: userBId,
      customerName: "Khách Hàng B",
      customerPhone: phoneB,
      customerEmail: `customer-b-${Date.now()}@sweetie.vn`,
      address: "456 Đường Lê Duẩn",
      ward: "Bến Nghé",
      district: "Quận 1",
      city: "Hồ Chí Minh",
      deliveryDate: "2026-11-01",
      deliveryTimeSlot: "14:00 - 17:00",
      subtotal: 390000,
      totalAmount: 390000,
      paymentMethod: "VIETQR",
      paymentStatus: "PAID",
      status: "DELIVERED",
      notes: "Ghi chú riêng của Khách B: Giao trước 17h",
      statusHistory: "[]",
      items: {
        create: [
          {
            productId: "cake-strawberry-shortcake",
            productName: "Strawberry Chantilly Crown",
            productImage: "/cake.png",
            variantName: "Size 16cm",
            quantity: 1,
            unitPrice: 390000,
            totalPrice: 390000,
            customization: "{}",
          },
        ],
      },
    },
  });

  const nextAuth = await import("next-auth/next");
  const originalGetSession = nextAuth.getServerSession;

  try {
    // 2. Set active session to Customer A
    nextAuth.getServerSession = async () => ({
      user: { id: userAId, email: `customer-a-${Date.now()}@sweetie.vn`, role: "CUSTOMER", name: "Khách Hàng A" },
    });

    // 2a. Customer A calls GET /api/orders
    const reqOrdersA = new NextRequest("http://localhost:3000/api/orders");
    const resOrdersA = await getOrders(reqOrdersA);
    assert.equal(resOrdersA.status, 200);
    const dataOrdersA = await resOrdersA.json();
    assert.equal(dataOrdersA.success, true);
    // Crucial check: Order of Customer B must NOT appear in Customer A's orders list!
    const hasOrderB = (dataOrdersA.data || []).some((o) => o.id === orderBId);
    assert.equal(hasOrderB, false, "Customer A must NEVER see Customer B's orders in GET /api/orders");

    // 2b. Customer A attempts to view Customer B's order details without phone verification
    const reqDetailA = new NextRequest(`http://localhost:3000/api/orders/${orderBId}`);
    const resDetailA = await getOrder(reqDetailA, { params: { id: orderBId } });
    assert.equal(resDetailA.status, 200);
    const dataDetailA = await resDetailA.json();
    assert.equal(dataDetailA.isVerified, false, "Order details must NOT be verified for Customer A without phone match");
    // customerPhone dạng che (không chứa số đầy đủ)
    assert.ok(dataDetailA.data.customerPhone.includes("***"), "Customer B's phone must be masked");
    assert.equal(dataDetailA.data.customerPhone.includes(phoneB), false, "Customer B's full phone must not be exposed");
    assert.equal(dataDetailA.data.customerPhone, "0987***222", "Customer phone must follow 0987***222 pattern");
    // address là chuỗi che cố định
    assert.equal(dataDetailA.data.address, "Đã ẩn để bảo mật (Vui lòng nhập SĐT để mở khoá)");
    // notes là null
    assert.strictEqual(dataDetailA.data.notes, null, "Customer notes must be null when unverified");
    // tên bị che
    assert.notEqual(dataDetailA.data.customerName, "Khách Hàng B", "Customer name must not be full");
    assert.ok(dataDetailA.data.customerName.includes("***"), "Customer name must be masked");
    // Allowlist & PII omission checks (Customer Email must be empty string, userId strictly undefined)
    assert.strictEqual(dataDetailA.data.customerEmail, "", "customerEmail must be empty string in unverified preview");
    assert.strictEqual(dataDetailA.data.userId, undefined, "userId must be strictly undefined in unverified preview");
    assert.strictEqual(dataDetailA.data.ward, "", "ward must be empty string in unverified preview");
    assert.strictEqual(dataDetailA.data.district, "", "district must be empty string in unverified preview");
    assert.strictEqual(dataDetailA.data.city, "", "city must be empty string in unverified preview");

    // Keys must strictly match 22 allowlisted keys
    const expectedAllowlistKeys = [
      "address", "city", "couponCode", "createdAt", "customerEmail",
      "customerName", "customerPhone", "deliveryDate", "deliveryFee",
      "deliveryTimeSlot", "discountAmount", "district", "id", "items",
      "notes", "paymentMethod", "paymentStatus", "status", "statusHistory",
      "subtotal", "totalAmount", "ward"
    ].sort();
    assert.deepStrictEqual(Object.keys(dataDetailA.data).sort(), expectedAllowlistKeys, "Keys returned must strictly match allowlist");

    // 2c. Customer A attempts to guess wrong phone number -> 403 Forbidden
    const reqWrongPhone = new NextRequest(`http://localhost:3000/api/orders/${orderBId}?phone=0909999999`);
    const resWrongPhone = await getOrder(reqWrongPhone, { params: { id: orderBId } });
    assert.equal(resWrongPhone.status, 403, "Wrong phone guess must be rejected with 403 Forbidden");

    // 3. Set active session to Customer B (legitimate owner)
    nextAuth.getServerSession = async () => ({
      user: { id: userBId, email: `customer-b-${Date.now()}@sweetie.vn`, role: "CUSTOMER", name: "Khách Hàng B" },
    });

    // 3a. Customer B calls GET /api/orders -> Sees their order
    const reqOrdersB = new NextRequest("http://localhost:3000/api/orders");
    const resOrdersB = await getOrders(reqOrdersB);
    assert.equal(resOrdersB.status, 200);
    const dataOrdersB = await resOrdersB.json();
    const hasOwnOrder = (dataOrdersB.data || []).some((o) => o.id === orderBId);
    assert.equal(hasOwnOrder, true, "Customer B must see their own order");

    // 3b. Customer B calls GET /api/orders/[id] -> Full verified access without needing phone query
    const reqDetailB = new NextRequest(`http://localhost:3000/api/orders/${orderBId}`);
    const resDetailB = await getOrder(reqDetailB, { params: { id: orderBId } });
    assert.equal(resDetailB.status, 200);
    const dataDetailB = await resDetailB.json();
    assert.equal(dataDetailB.isVerified, true, "Legitimate owner must receive verified order data");
    assert.equal(dataDetailB.data.customerPhone, phoneB, "Owner receives unmasked phone");
    assert.equal(dataDetailB.data.customerName, "Khách Hàng B", "Owner receives unmasked name");
    assert.equal(dataDetailB.data.address, "456 Đường Lê Duẩn", "Owner receives unmasked address");
    assert.equal(dataDetailB.data.notes, "Ghi chú riêng của Khách B: Giao trước 17h", "Owner receives unmasked notes");

    // 3c. Admin calls GET /api/orders/[id] -> Full verified access with all unmasked PII
    nextAuth.getServerSession = async () => ({
      user: { id: "admin-id", email: "admin@sweetiecake.vn", role: "ADMIN", name: "Quản Trị Viên" },
    });
    const reqDetailAdmin = new NextRequest(`http://localhost:3000/api/orders/${orderBId}`);
    const resDetailAdmin = await getOrder(reqDetailAdmin, { params: { id: orderBId } });
    assert.equal(resDetailAdmin.status, 200);
    const dataDetailAdmin = await resDetailAdmin.json();
    assert.equal(dataDetailAdmin.isVerified, true, "Admin must receive verified order data");
    assert.equal(dataDetailAdmin.data.customerPhone, phoneB, "Admin receives unmasked phone");
    assert.equal(dataDetailAdmin.data.customerName, "Khách Hàng B", "Admin receives unmasked name");
    assert.equal(dataDetailAdmin.data.address, "456 Đường Lê Duẩn", "Admin receives unmasked address");
    assert.equal(dataDetailAdmin.data.notes, "Ghi chú riêng của Khách B: Giao trước 17h", "Admin receives unmasked notes");
  } finally {
    nextAuth.getServerSession = originalGetSession;
    // Clean up test order
    await testPrisma.orderItem.deleteMany({ where: { orderId: orderBId } }).catch(() => {});
    await testPrisma.order.delete({ where: { id: orderBId } }).catch(() => {});
    await testPrisma.user.delete({ where: { id: userBId } }).catch(() => {});
  }
});
