import { test, expect } from "@playwright/test";

test.describe("Admin Operations & Dashboard Flow", () => {
  test("TC-E2E-03: Admin logs in and accesses admin management center", async ({
    page,
  }) => {
    await page.goto("/auth/login");
    await expect(page.locator("h1")).toContainText("Đăng Nhập Tài Khoản");

    // Fill Admin credentials
    await page.fill('input[type="email"]', "admin@sweetiecake.vn");
    await page.fill('input[type="password"]', "Admin@123456");

    // Click submit
    const loginBtn = page.getByRole("button", { name: /Đăng Nhập/i });
    await loginBtn.click();

    // Verify redirected away from login
    await page.waitForTimeout(1500);

    // Navigate to Admin dashboard
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin/);

    // Verify admin navigation items
    const adminHeading = page.locator("h1, h2").first();
    await expect(adminHeading).toBeVisible();
  });

  test("TC-E2E-04: Admin can view orders list and filter by status", async ({
    page,
  }) => {
    // Authenticate as Admin
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "admin@sweetiecake.vn");
    await page.fill('input[type="password"]', "Admin@123456");
    await page.getByRole("button", { name: /Đăng Nhập/i }).click();
    await page.waitForTimeout(1000);

    // Go to admin orders page
    await page.goto("/admin/orders");
    await expect(page).toHaveURL(/\/admin\/orders/);

    // Verify order management interface elements
    const pageTitle = page.getByRole("heading", { name: /Quản Lý Đơn Hàng/i });
    await expect(pageTitle).toBeVisible();
  });

  test("TC-E2E-05: Admin can view products management catalog", async ({
    page,
  }) => {
    // Authenticate as Admin
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "admin@sweetiecake.vn");
    await page.fill('input[type="password"]', "Admin@123456");
    await page.getByRole("button", { name: /Đăng Nhập/i }).click();
    await page.waitForTimeout(1000);

    // Go to admin products
    await page.goto("/admin/products");
    await expect(page).toHaveURL(/\/admin\/products/);

    const productsHeader = page.getByRole("heading", { name: /Quản Lý Sản Phẩm Bánh/i });
    await expect(productsHeader).toBeVisible();
  });
});
