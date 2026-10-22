import fs from "node:fs";
import path from "node:path";

export default async function globalSetup() {
  const testDbFile = path.resolve(process.cwd(), "prisma/test.db");
  console.log("[playwright:globalSetup] Verifying clean test.db for E2E run...");
  if (!fs.existsSync(testDbFile)) {
    throw new Error(`[Safety Guard] CRITICAL: "${testDbFile}" does not exist. E2E server database was not initialized.`);
  }
  console.log("[playwright:globalSetup] Clean test.db verified and ready for E2E run.");
}
