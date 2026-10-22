import { test, expect } from "@playwright/test";

test.describe("Customer Journey & Checkout Flow", () => {
  test("TC-E2E-01: Customer can explore homepage and view products catalog", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Sweetie Cake/i);

    // Verify Brand Logo and Header Navigation
    const brand = page.locator("header").getByText("Sweetie Cake");
    await expect(brand).toBeVisible();

    // Navigate to Products page
    await page.click("header a[href='/products']");
    await expect(page).toHaveURL(/\/products/);

    // Verify products list is rendered
    const productCards = page.locator("a[href^='/products/']");
    await expect(productCards.first()).toBeVisible();
  });

  test("TC-E2E-02: Customer can select cake, add to cart, and checkout successfully", async ({
    page,
  }) => {
    // Navigate directly to a signature cake
    await page.goto("/products/strawberry-chantilly-crown");
    await expect(page.locator("h1")).toContainText(/Strawberry/i);

    // Click Add to Cart button
    const addToCartBtn = page.getByRole("button", { name: /Thêm Vào Giỏ/i });
    await expect(addToCartBtn).toBeVisible();
    await addToCartBtn.click();

    // Verify Cart Drawer opens or items are added
    await page.waitForTimeout(600);
    const cartHeader = page.getByText("Giỏ Hàng Của Bạn");
    await expect(cartHeader).toBeVisible();

    // Proceed to Checkout
    await page.goto("/checkout");
    await expect(page.locator("h1")).toContainText("Thông Tin Đặt Hàng");

    // Tomorrow's date for delivery
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const deliveryDateStr = tomorrow.toISOString().split("T")[0];

    // Fill customer and delivery details
    await page.fill('input[placeholder="Nguyễn Văn A"]', "Nguyễn Test Playwright");
    await page.fill('input[placeholder="0912 345 678"]', "0912345678");
    await page.fill('input[placeholder="email@example.com"]', "customer-e2e@sweetiecake.vn");
    await page.fill('input[placeholder="Quận 1, Hoàn Kiếm..."]', "Quận 1");
    await page.fill('input[placeholder="Bến Nghé, Hàng Bài..."]', "Bến Nghé");
    await page.fill(
      'input[placeholder="Ví dụ: 128 Lê Lợi, Căn hộ 12B Tòa nhà Bitexco..."]',
      "123 Nguyễn Huệ, Phường Bến Nghé"
    );
    await page.fill('input[type="date"]', deliveryDateStr);

    // Submit order
    const submitBtn = page.getByRole("button", { name: /Xác Nhận & Đặt Hàng/i });
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();

    // Wait for redirect to order tracking page
    await page.waitForURL(/\/orders\/SW-/, { timeout: 15000 });
    expect(page.url()).toContain("/orders/SW-");

    // Verify order tracking page content
    const recipient = page.getByText("Nguyễn Test Playwright");
    await expect(recipient).toBeVisible();

    // Verify VietQR QR Code section is present
    const qrSection = page.getByText("Mã VietQR Chuyển Khoản Tự Động");
    await expect(qrSection).toBeVisible();
  });
});
