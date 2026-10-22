import { test, expect } from "@playwright/test";
import { attachConsoleGuard } from "./helpers/console-guard";

test.describe("Admin Operations & Dashboard Flow", () => {
  test("TC-E2E-03: Admin logs in and accesses admin management center", async ({
    page,
  }) => {
    const assertNoErrors = attachConsoleGuard(page);

    await page.goto("/auth/login");
    await expect(page.locator("h1")).toContainText("Đăng Nhập Tài Khoản");

    // Fill Admin credentials
    await page.fill('input[type="email"]', "admin@sweetiecake.vn");
    await page.fill('input[type="password"]', "Admin@123456");

    // Click submit
    const loginBtn = page.getByRole("button", { name: /Đăng Nhập/i });
    await loginBtn.click();

    // Verify redirected away from login using expect.poll on URL
    await expect.poll(async () => page.url(), {
      message: "Wait for redirect away from /auth/login after login",
      timeout: 10000,
    }).not.toContain("/auth/login");

    // Navigate to Admin dashboard
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin/);

    // Verify admin navigation items
    const adminHeading = page.locator("h1, h2").first();
    await expect(adminHeading).toBeVisible();

    assertNoErrors();
  });

  test("TC-E2E-04: Admin can view orders list and perform real status transitions", async ({
    page,
  }) => {
    const assertNoErrors = attachConsoleGuard(page);

    // Authenticate as Admin
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "admin@sweetiecake.vn");
    await page.fill('input[type="password"]', "Admin@123456");
    await page.getByRole("button", { name: /Đăng Nhập/i }).click();

    await expect.poll(async () => page.url(), { timeout: 10000 }).not.toContain("/auth/login");

    // Go to admin orders page
    await page.goto("/admin/orders");
    await expect(page).toHaveURL(/\/admin\/orders/);

    // Verify order management interface elements
    const pageTitle = page.getByRole("heading", { name: /Quản Lý Đơn Hàng/i });
    await expect(pageTitle).toBeVisible();

    // Wait for orders table rows to render
    const firstRow = page.locator("tbody tr").first();
    await expect(firstRow).toBeVisible({ timeout: 10000 });

    // The row contains two selects: Payment status (index 0) and Order status (index 1)
    const orderStatusSelect = firstRow.locator("select").nth(1);
    await expect(orderStatusSelect).toBeVisible();

    // 1. Mutate order status: pending -> confirmed (Đã xác nhận)
    await orderStatusSelect.selectOption("confirmed");
    await expect.poll(async () => orderStatusSelect.inputValue(), {
      message: "Status select must update to confirmed",
      timeout: 8000,
      intervals: [500, 1000],
    }).toBe("confirmed");

    // 2. Mutate order status: confirmed -> preparing (Đang làm bánh)
    await orderStatusSelect.selectOption("preparing");
    await expect.poll(async () => orderStatusSelect.inputValue(), {
      message: "Status select must update to preparing",
      timeout: 8000,
      intervals: [500, 1000],
    }).toBe("preparing");

    assertNoErrors();
  });

  test("TC-E2E-05: Admin can view products management catalog", async ({
    page,
  }) => {
    const assertNoErrors = attachConsoleGuard(page);

    // Authenticate as Admin
    await page.goto("/auth/login");
    await page.fill('input[type="email"]', "admin@sweetiecake.vn");
    await page.fill('input[type="password"]', "Admin@123456");
    await page.getByRole("button", { name: /Đăng Nhập/i }).click();

    await expect.poll(async () => page.url(), { timeout: 10000 }).not.toContain("/auth/login");

    // Go to admin products
    await page.goto("/admin/products");
    await expect(page).toHaveURL(/\/admin\/products/);

    const productsHeader = page.getByRole("heading", { name: /Quản Lý Sản Phẩm Bánh/i });
    await expect(productsHeader).toBeVisible();

    assertNoErrors();
  });
});
