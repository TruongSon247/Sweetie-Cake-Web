import { setupTestDatabase } from "./setup-test-db.mjs";

export default async function globalSetup() {
  console.log("[playwright:globalSetup] Setting up clean test.db for E2E run...");
  await setupTestDatabase();
  console.log("[playwright:globalSetup] Clean test.db ready for E2E run.");
}
