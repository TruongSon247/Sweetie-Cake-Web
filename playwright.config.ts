import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: "list",
  timeout: 45000,
  use: {
    baseURL: "http://localhost:3005",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  globalSetup: "./tests/helpers/e2e-global-setup.mjs",
  webServer: {
    command: "node -e \"import('./tests/helpers/setup-test-db.mjs').then(m => m.setupTestDatabase())\" && npx next start -p 3005",
    url: "http://localhost:3005",
    reuseExistingServer: false,
    timeout: 60 * 1000,
    env: {
      DATABASE_URL: "file:./test.db",
      PORT: "3005",
      NODE_ENV: "production",
      SEED_ADMIN_PASSWORD: "Admin@123456",
      SEED_CUSTOMER_PASSWORD: "Khach@123456",
    },
  },
});
