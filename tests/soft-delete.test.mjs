import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { testPrisma } from "./helpers/test-db.mjs";
import { GET as getProducts, POST as postProduct } from "../src/app/api/products/route.ts";
import {
  GET as getProductDetail,
  DELETE as deleteProduct,
  PUT as putProduct,
} from "../src/app/api/products/[id]/route.ts";
import { POST as postOrder } from "../src/app/api/orders/route.ts";
import { executeTool } from "../src/lib/ai/tools.ts";
import sitemap from "../src/app/sitemap.ts";

test("SOFT-DELETE-01: Default isActive status on existing and newly created products", async () => {
  // 1. Existing products in test.db must have isActive: true
  const existingProducts = await testPrisma.product.findMany();
  assert.ok(existingProducts.length > 0, "Test database should have products");
  for (const p of existingProducts) {
    assert.equal(p.isActive, true, `Product ${p.id} must default to isActive: true`);
  }

  // 2. Newly created product defaults to isActive: true
  const tempId = `cake-new-active-${Date.now()}`;
  const created = await testPrisma.product.create({
    data: {
      id: tempId,
      name: "Bánh Thử Mặc Định Active",
      slug: `banh-thu-mac-dinh-active-${Date.now()}`,
      categoryId: "banh-sinh-nhat",
      basePrice: 300000,
      images: JSON.stringify(["/images/cakes/hero-cake.jpg"]),
      shortDescription: "Bánh test mặc định active.",
      description: "Mô tả chi tiết bánh test.",
      storageInstructions: "Bảo quản ngăn mát.",
      ingredients: JSON.stringify(["Bơ", "Sữa"]),
      allergens: JSON.stringify(["Sữa"]),
    },
  });

  try {
    assert.equal(created.isActive, true, "New product must have isActive: true");
  } finally {
    await testPrisma.product.delete({ where: { id: tempId } });
  }
});

test("SOFT-DELETE-02: Admin can soft-delete and reactivate product; Customer/Anonymous are rejected (403)", async () => {
  const timestamp = Date.now();
  const prodId = `cake-sd-toggle-${timestamp}`;
  const slug = `banh-test-toggle-${timestamp}`;

  await testPrisma.product.create({
    data: {
      id: prodId,
      name: "Bánh Kiểm Tra Toggle Soft Delete",
      slug,
      categoryId: "banh-sinh-nhat",
      basePrice: 320000,
      stock: 15,
      images: JSON.stringify(["/images/cakes/hero-cake.jpg"]),
      shortDescription: "Bánh test toggle.",
      description: "Mô tả chi tiết.",
      storageInstructions: "Bảo quản 2-6C.",
      ingredients: JSON.stringify(["Bột mì", "Bơ"]),
      allergens: JSON.stringify(["Gluten"]),
      variants: {
        create: [
          {
            id: `var-${prodId}-1`,
            name: "Size 16cm",
            sizeCm: 16,
            servings: "4-6 người",
            priceDelta: 0,
          },
        ],
      },
    },
  });

  const nextAuth = await import("next-auth/next");
  const originalGetSession = nextAuth.getServerSession;

  try {
    // 1. Anonymous request to DELETE -> 403
    const reqDeleteAnon = new NextRequest(`http://localhost:3000/api/products/${prodId}`, {
      method: "DELETE",
    });
    const resDeleteAnon = await deleteProduct(reqDeleteAnon, { params: { id: prodId } });
    assert.equal(resDeleteAnon.status, 403, "Anonymous DELETE must be 403");

    // 2. Customer session request to DELETE -> 403
    nextAuth.getServerSession = async () => ({
      user: { id: "cust-1", role: "CUSTOMER", name: "Khách" },
    });
    const reqDeleteCust = new NextRequest(`http://localhost:3000/api/products/${prodId}`, {
      method: "DELETE",
    });
    const resDeleteCust = await deleteProduct(reqDeleteCust, { params: { id: prodId } });
    assert.equal(resDeleteCust.status, 403, "Customer DELETE must be 403");

    // 3. Admin session request to DELETE -> 200, soft-deletes product
    nextAuth.getServerSession = async () => ({
      user: { id: "admin-1", role: "ADMIN", name: "Admin" },
    });
    const reqDeleteAdmin = new NextRequest(`http://localhost:3000/api/products/${prodId}`, {
      method: "DELETE",
    });
    const resDeleteAdmin = await deleteProduct(reqDeleteAdmin, { params: { id: prodId } });
    assert.equal(resDeleteAdmin.status, 200);
    const dataDelete = await resDeleteAdmin.json();
    assert.equal(dataDelete.success, true);
    assert.equal(dataDelete.archived, true);

    // Verify in database: isActive = false, stock = 0, badge = "Đã ngừng bán"
    const archivedProd = await testPrisma.product.findUnique({ where: { id: prodId } });
    assert.ok(archivedProd, "Product must still exist in DB (not hard-deleted)");
    assert.equal(archivedProd.isActive, false, "Product isActive must be false");
    assert.equal(archivedProd.stock, 0, "Product stock must be set to 0");
    assert.equal(archivedProd.badge, "Đã ngừng bán");

    // 4. Admin reactivates product via PUT
    const reqPutAdmin = new NextRequest(`http://localhost:3000/api/products/${prodId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: true, stock: 25 }),
    });
    const resPutAdmin = await putProduct(reqPutAdmin, { params: { id: prodId } });
    assert.equal(resPutAdmin.status, 200);
    const dataPut = await resPutAdmin.json();
    assert.equal(dataPut.success, true);

    const reactivatedProd = await testPrisma.product.findUnique({ where: { id: prodId } });
    assert.equal(reactivatedProd.isActive, true, "Product isActive must be restored to true");
    assert.equal(reactivatedProd.stock, 25, "Product stock restored");
    assert.equal(reactivatedProd.badge, null, "Discontinued badge cleared on reactivation");
  } finally {
    nextAuth.getServerSession = originalGetSession;
    await testPrisma.cakeVariant.deleteMany({ where: { productId: prodId } });
    await testPrisma.product.delete({ where: { id: prodId } });
  }
});

test("SOFT-DELETE-03: Hidden products are excluded from Public API, Search, AI Tools, and Sitemap", async () => {
  const timestamp = Date.now();
  const prodId = `cake-hidden-${timestamp}`;
  const slug = `banh-bi-an-${timestamp}`;

  // Create an archived product (isActive = false)
  await testPrisma.product.create({
    data: {
      id: prodId,
      name: "Bánh Thượng Hạng Đã Ẩn",
      slug,
      categoryId: "banh-sinh-nhat",
      basePrice: 400000,
      stock: 0,
      isActive: false,
      badge: "Đã ngừng bán",
      images: JSON.stringify(["/images/cakes/hero-cake.jpg"]),
      shortDescription: "Bánh này đã ngừng kinh doanh.",
      description: "Mô tả chi tiết bánh ẩn.",
      storageInstructions: "Bảo quản ngăn mát.",
      ingredients: JSON.stringify(["Bơ", "Sữa"]),
      allergens: JSON.stringify(["Sữa"]),
      variants: {
        create: [
          {
            id: `var-${prodId}-1`,
            name: "Size 16cm",
            sizeCm: 16,
            servings: "4-6 người",
            priceDelta: 0,
          },
        ],
      },
    },
  });

  const nextAuth = await import("next-auth/next");
  const originalGetSession = nextAuth.getServerSession;

  try {
    // 1. Public GET /api/products -> does NOT include hidden product
    const reqPubList = new NextRequest("http://localhost:3000/api/products");
    const resPubList = await getProducts(reqPubList);
    const dataPubList = await resPubList.json();
    assert.equal(resPubList.status, 200);
    const foundInPub = dataPubList.data.some((p) => p.id === prodId || p.slug === slug);
    assert.equal(foundInPub, false, "Public product list must not contain archived products");

    // 2. Admin GET /api/products?includeArchived=true -> DOES include hidden product
    nextAuth.getServerSession = async () => ({
      user: { id: "admin-1", role: "ADMIN", name: "Admin" },
    });
    const reqAdminList = new NextRequest("http://localhost:3000/api/products?includeArchived=true");
    const resAdminList = await getProducts(reqAdminList);
    const dataAdminList = await resAdminList.json();
    assert.equal(resAdminList.status, 200);
    const foundInAdmin = dataAdminList.data.some((p) => p.id === prodId);
    assert.equal(foundInAdmin, true, "Admin with includeArchived=true must see archived products");

    // 3. Public GET /api/products/[id] -> returns 404 for archived product
    nextAuth.getServerSession = async () => null;
    const reqPubDetail = new NextRequest(`http://localhost:3000/api/products/${prodId}`);
    const resPubDetail = await getProductDetail(reqPubDetail, { params: { id: prodId } });
    assert.equal(resPubDetail.status, 404, "Public request for archived product detail must return 404");

    // 4. Admin GET /api/products/[id] -> returns 200 for archived product
    nextAuth.getServerSession = async () => ({
      user: { id: "admin-1", role: "ADMIN", name: "Admin" },
    });
    const reqAdminDetail = new NextRequest(`http://localhost:3000/api/products/${prodId}`);
    const resAdminDetail = await getProductDetail(reqAdminDetail, { params: { id: prodId } });
    assert.equal(resAdminDetail.status, 200, "Admin must be able to view archived product detail");
    const dataAdminDetail = await resAdminDetail.json();
    assert.equal(dataAdminDetail.data.isActive, false);

    // 5. AI Tool checkStock -> returns found: false for hidden product
    const stockResult = await executeTool("checkStock", { productId: prodId, productName: "Bánh Thượng Hạng Đã Ẩn" });
    assert.equal(stockResult.found, false, "AI checkStock must not find archived product");

    // 6. Dynamic sitemap -> does not contain hidden product URL
    const sitemapFn = typeof sitemap === "function" ? sitemap : (sitemap?.default || sitemap);
    const sitemapEntries = await sitemapFn();
    const foundInSitemap = sitemapEntries.some((item) => item.url.includes(slug));
    assert.equal(foundInSitemap, false, "Sitemap must strictly exclude archived products");
  } finally {
    nextAuth.getServerSession = originalGetSession;
    await testPrisma.cakeVariant.deleteMany({ where: { productId: prodId } });
    await testPrisma.product.delete({ where: { id: prodId } });
  }
});

test("SOFT-DELETE-04: POST /api/orders rejects orders containing soft-deleted product and rolls back atomically", async () => {
  const timestamp = Date.now();
  const hiddenProdId = `cake-hidden-order-${timestamp}`;
  const hiddenVariantId = `var-hidden-${timestamp}`;
  const activeProdId = `cake-active-order-${timestamp}`;
  const activeVariantId = `var-active-${timestamp}`;

  // 1. Create one inactive product and one active product
  await testPrisma.product.create({
    data: {
      id: hiddenProdId,
      name: "Bánh Kem Đã Ngừng Bán",
      slug: `banh-ngung-ban-${timestamp}`,
      categoryId: "banh-sinh-nhat",
      basePrice: 350000,
      stock: 10,
      isActive: false, // Inactive!
      images: JSON.stringify(["/images/cakes/hero-cake.jpg"]),
      shortDescription: "Bánh ngừng bán.",
      description: "Mô tả.",
      storageInstructions: "Bảo quản 2-6C.",
      ingredients: JSON.stringify(["Bơ", "Sữa"]),
      allergens: JSON.stringify(["Sữa"]),
      variants: {
        create: [
          {
            id: hiddenVariantId,
            name: "Size 16cm",
            sizeCm: 16,
            servings: "4-6 người",
            priceDelta: 0,
          },
        ],
      },
    },
  });

  await testPrisma.product.create({
    data: {
      id: activeProdId,
      name: "Bánh Kem Đang Bán Hợp Lệ",
      slug: `banh-dang-ban-${timestamp}`,
      categoryId: "banh-sinh-nhat",
      basePrice: 380000,
      stock: 10,
      isActive: true, // Active!
      images: JSON.stringify(["/images/cakes/hero-cake.jpg"]),
      shortDescription: "Bánh đang bán.",
      description: "Mô tả.",
      storageInstructions: "Bảo quản 2-6C.",
      ingredients: JSON.stringify(["Bơ", "Sữa"]),
      allergens: JSON.stringify(["Sữa"]),
      variants: {
        create: [
          {
            id: activeVariantId,
            name: "Size 16cm",
            sizeCm: 16,
            servings: "4-6 người",
            priceDelta: 0,
          },
        ],
      },
    },
  });

  try {
    // 2. Submit order containing both active and inactive products (e.g. old cart)
    const initialOrdersCount = await testPrisma.order.count();
    const initialActiveStock = (await testPrisma.product.findUnique({ where: { id: activeProdId } })).stock;

    const reqOrder = new NextRequest("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            productId: activeProdId,
            variantId: activeVariantId,
            quantity: 1,
            customization: {
              selectedVariantId: activeVariantId,
              variantName: "Size 16cm",
              sweetnessLevel: "50% (Tiêu chuẩn)",
            },
          },
          {
            productId: hiddenProdId,
            variantId: hiddenVariantId,
            quantity: 1,
            customization: {
              selectedVariantId: hiddenVariantId,
              variantName: "Size 16cm",
              sweetnessLevel: "50% (Tiêu chuẩn)",
            },
          },
        ],
        delivery: {
          fullName: "Nguyễn Khách Cũ",
          phone: "0909123456",
          email: "khachcu@example.com",
          city: "TP. Hồ Chí Minh",
          district: "Quận 1",
          ward: "Bến Nghé",
          address: "123 Lê Duẩn",
          deliveryDate: "2026-10-30",
          deliveryTimeSlot: "10:00 - 12:00",
        },
        paymentMethod: "COD",
      }),
    });

    const resOrder = await postOrder(reqOrder);
    assert.equal(resOrder.status, 400, "Order containing inactive product must return 400");
    const dataOrder = await resOrder.json();
    assert.equal(dataOrder.success, false);
    assert.match(dataOrder.message, /ngừng kinh doanh/i, "Error message must clearly inform customer of discontinued product");

    // 3. Verify complete atomic rollback: NO partial order created, active product stock NOT decremented
    const finalOrdersCount = await testPrisma.order.count();
    assert.equal(finalOrdersCount, initialOrdersCount, "No order must be created");

    const finalActiveStock = (await testPrisma.product.findUnique({ where: { id: activeProdId } })).stock;
    assert.equal(finalActiveStock, initialActiveStock, "Active product stock must NOT be decremented");
  } finally {
    await testPrisma.cakeVariant.deleteMany({ where: { productId: hiddenProdId } });
    await testPrisma.product.delete({ where: { id: hiddenProdId } });
    await testPrisma.cakeVariant.deleteMany({ where: { productId: activeProdId } });
    await testPrisma.product.delete({ where: { id: activeProdId } });
  }
});
