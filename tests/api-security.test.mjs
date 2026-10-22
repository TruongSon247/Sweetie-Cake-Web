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

test("VERIFY-BUG-DATA-01: Evidence that prisma.orderItem.deleteMany wipes order items from customer order", async () => {
  const prodId = `cake-test-wipe-${Date.now()}`;
  const orderId = `SW-TEST-WIPE-${Date.now()}`;

  // 1. Create a test product
  await testPrisma.product.create({
    data: {
      id: prodId,
      name: "Bánh Kiểm Tra Xóa Đơn",
      slug: `cake-test-wipe-${Date.now()}`,
      categoryId: "banh-sinh-nhat",
      basePrice: 200000,
      images: "[]",
      shortDescription: "Mô tả",
      description: "Chi tiết",
      ingredients: "[]",
      allergens: "[]",
      storageInstructions: "Bảo quản",
      stock: 10,
    },
  });

  // 2. Create customer order containing this product
  await testPrisma.order.create({
    data: {
      id: orderId,
      customerName: "Khách Bị Mất Bánh",
      customerPhone: "0909000111",
      customerEmail: "victim@test.vn",
      address: "123 Đường Test",
      ward: "Phường 1",
      district: "Quận 1",
      city: "Hồ Chí Minh",
      deliveryDate: "2026-10-30",
      deliveryTimeSlot: "14:00 - 16:00",
      subtotal: 200000,
      totalAmount: 200000,
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      status: "PENDING",
      statusHistory: "[]",
      items: {
        create: [
          {
            productId: prodId,
            productName: "Bánh Kiểm Tra Xóa Đơn",
            productImage: "/cake.png",
            variantName: "Size 16cm",
            quantity: 1,
            unitPrice: 200000,
            totalPrice: 200000,
            customization: "{}",
          },
        ],
      },
    },
  });

  // Verify item is currently in the order
  const beforeCount = await testPrisma.orderItem.count({ where: { orderId } });
  assert.equal(beforeCount, 1, "Order must initially have 1 item");

  // Replicate current route.ts:51-55:
  // await prisma.orderItem.deleteMany({ where: { productId } });
  await testPrisma.orderItem.deleteMany({ where: { productId: prodId } });

  // Verify that the customer's order item is NOW WIPED OUT (0 items left)
  const afterCount = await testPrisma.orderItem.count({ where: { orderId } });
  assert.equal(afterCount, 0, "Confirms BUG-DATA-01: Order item was wiped from customer history!");

  // Cleanup
  await testPrisma.order.delete({ where: { id: orderId } });
  await testPrisma.product.delete({ where: { id: prodId } });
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
