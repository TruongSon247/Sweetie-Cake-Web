import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setupTestDatabase } from "./setup-test-db.mjs";

function computeHash(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

async function main() {
  const rootDir = process.cwd();
  const devDbPath = path.resolve(rootDir, "prisma/dev.db");
  const testDbPath = path.resolve(rootDir, "prisma/test.db");

  const initialDevDbHash = computeHash(devDbPath);
  console.log(`================================================================`);
  console.log(`[Safety Guard] Baseline prisma/dev.db SHA256: ${initialDevDbHash || "none"}`);
  console.log(`================================================================`);

  // 1. Setup fresh test database safely without copying dev.db
  console.log("[run-tests] Initializing fresh test.db...");
  await setupTestDatabase();

  // 2. Double-check dev.db hash after setup
  const postSetupDevDbHash = computeHash(devDbPath);
  if (initialDevDbHash !== postSetupDevDbHash) {
    console.error(
      `[CRITICAL SAFETY VIOLATION] dev.db was modified during test DB initialization!\nBefore: ${initialDevDbHash}\nAfter:  ${postSetupDevDbHash}`
    );
    process.exit(1);
  }

  // 3. Define isolated test environment with fixed test secrets and test.db URL
  const testEnv = {
    ...process.env,
    DATABASE_URL: "file:./test.db",
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || "test-nextauth-secret-key-32-chars-minimum-length",
    WEBHOOK_SECRET: process.env.WEBHOOK_SECRET || "test-payment-webhook-secret-fixed-key",
    CHAT_SESSION_SECRET: process.env.CHAT_SESSION_SECRET || "test-chat-session-secret-fixed-key",
  };

  if (!testEnv.DATABASE_URL.includes("test.db")) {
    console.error(`[CRITICAL SAFETY VIOLATION] DATABASE_URL must point to test.db: ${testEnv.DATABASE_URL}`);
    process.exit(1);
  }

  const testFiles = [
    "tests/business-logic.test.mjs",
    "tests/ai-eval.test.mjs",
    "tests/payment-webhook.test.mjs",
    "tests/gemini-provider.test.mjs",
    "tests/admin-features.test.mjs",
    "tests/admin-metrics.test.mjs",
    "tests/csv-export.test.mjs",
    "tests/stock-alerts.test.mjs",
    "tests/reorder.test.mjs",
    "tests/order-sanitizer.test.mjs",
    "tests/rate-limiter.test.mjs",
    "tests/api-security.test.mjs",
    "tests/soft-delete.test.mjs",
  ];

  console.log(`[run-tests] Running test suite against ${testEnv.DATABASE_URL}...`);

  const child = spawn("npx", ["tsx", "--test", "--test-concurrency=1", ...testFiles], {
    env: testEnv,
    stdio: "inherit",
    shell: true,
  });

  child.on("close", (code) => {
    const finalDevDbHash = computeHash(devDbPath);
    console.log(`================================================================`);
    console.log(`[Safety Guard] Post-test prisma/dev.db SHA256: ${finalDevDbHash || "none"}`);
    console.log(`================================================================`);

    if (initialDevDbHash !== finalDevDbHash) {
      console.error(
        `[CRITICAL SAFETY VIOLATION] dev.db was modified during test execution!\nInitial: ${initialDevDbHash}\nFinal:   ${finalDevDbHash}`
      );
      process.exit(1);
    }

    console.log(`[Safety Guard] PASS: prisma/dev.db was 100% UNTOUCHED throughout the test run.`);
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error("[run-tests] Unexpected error:", err);
  process.exit(1);
});
