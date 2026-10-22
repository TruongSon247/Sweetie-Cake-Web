import { test, expect } from "@playwright/test";

test.describe("Real-time Multi-Context Data Synchronization", () => {
  test("TC-E2E-06: Customer order creation is visible to Admin and payment simulation syncs status", async ({
    browser,
  }) => {
    // 1. Create two separate browser contexts (independent sessions/cookies)
    const customerContext = await browser.newContext();
    const adminContext = await browser.newContext();

    const customerPage = await customerContext.newPage();
    const adminPage = await adminContext.newPage();

    // 2. Customer adds cake and places order
    await customerPage.goto("/products/strawberry-chantilly-crown");
    const addToCartBtn = customerPage.getByRole("button", {
      name: /Thêm Vào Giỏ/i,
    });
    await addToCartBtn.click();
    await customerPage.waitForTimeout(600);

    await customerPage.goto("/checkout");

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const deliveryDateStr = tomorrow.toISOString().split("T")[0];

    await customerPage.fill(
      'input[placeholder="Nguyễn Văn A"]',
      "Đồng Bộ Hai Trình Duyệt"
    );
    await customerPage.fill('input[placeholder="0912 345 678"]', "0987654321");
    await customerPage.fill('input[placeholder="Quận 1, Hoàn Kiếm..."]', "Quận 3");
    await customerPage.fill('input[placeholder="Bến Nghé, Hàng Bài..."]', "Phường 6");
    await customerPage.fill(
      'input[placeholder="Ví dụ: 128 Lê Lợi, Căn hộ 12B Tòa nhà Bitexco..."]',
      "78 Trương Định"
    );
    await customerPage.fill('input[type="date"]', deliveryDateStr);

    const submitBtn = customerPage.getByRole("button", {
      name: /Xác Nhận & Đặt Hàng/i,
    });
    await submitBtn.click();

    // Wait for customer order URL
    await customerPage.waitForURL(/\/orders\/SW-/, { timeout: 15000 });
    const orderUrl = customerPage.url();
    const orderIdMatch = orderUrl.match(/SW-[A-Z0-9-]+/i);
    expect(orderIdMatch).toBeTruthy();
    const orderId = orderIdMatch![0];

    // Customer initially sees Chưa thanh toán / Chờ xác nhận
    await expect(customerPage.getByText(/Chưa thanh toán|Chờ xác nhận/i).first()).toBeVisible();

    // 3. Admin logs in on independent context
    await adminPage.goto("/auth/login");
    await adminPage.fill('input[type="email"]', "admin@sweetiecake.vn");
    await adminPage.fill('input[type="password"]', "Admin@123456");
    await adminPage.getByRole("button", { name: /Đăng Nhập/i }).click();
    await adminPage.waitForTimeout(1000);

    // Admin visits the same order page with Admin role
    await adminPage.goto(`/orders/${orderId}`);

    // Verify Admin sees the simulation button
    const simulateBtn = adminPage.getByRole("button", {
      name: /Mô Phỏng Admin|Bắn Webhook Khớp Lệnh/i,
    });
    await expect(simulateBtn).toBeVisible();

    // Admin clicks Simulate Webhook
    await simulateBtn.click();
    await adminPage.waitForTimeout(2000);

    // Admin now sees Paid status
    await expect(adminPage.getByText("Đã thanh toán").first()).toBeVisible();

    // 4. Customer reloads page and sees real-time synchronized status
    await customerPage.reload();
    await expect(customerPage.getByText("Đã thanh toán").first()).toBeVisible();

    // Clean up
    await customerContext.close();
    await adminContext.close();
  });
});
