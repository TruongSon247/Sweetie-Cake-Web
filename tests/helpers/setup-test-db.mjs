import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

function computeFileHash(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(content).digest("hex");
}

export const FIXTURE_ADMIN = {
  id: "fixture-admin-id",
  email: "admin-fixture@sweetiecake.vn",
  name: "Quản trị viên Fixture",
  role: "ADMIN",
  phone: "0909000001",
};

export const FIXTURE_CUSTOMER = {
  id: "fixture-customer-id",
  email: "customer-fixture@sweetiecake.vn",
  name: "Khách hàng Fixture",
  role: "CUSTOMER",
  phone: "0909000002",
};

export async function setupTestDatabase() {
  const rootDir = process.cwd();
  const prismaDir = path.resolve(rootDir, "prisma");
  const devDbPath = path.resolve(prismaDir, "dev.db");
  const schemaPath = path.resolve(prismaDir, "schema.prisma");

  // 1. Calculate baseline SHA-256 for dev.db
  const devDbHashBefore = computeFileHash(devDbPath);
  console.log(`[Safety Guard] dev.db SHA-256 before setup: ${devDbHashBefore || "none"}`);

  // 2. Strict target validation
  const testDbUrl = "file:./test.db";
  if (!testDbUrl.includes("test.db")) {
    throw new Error("[Safety Guard] CRITICAL: Target database URL must strictly contain test.db");
  }

  // 3. Child process environment explicitly set to test.db
  const childEnv = {
    ...process.env,
    DATABASE_URL: testDbUrl,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || "test-nextauth-secret-key-32-chars-minimum-length",
    WEBHOOK_SECRET: process.env.WEBHOOK_SECRET || "test-payment-webhook-secret-fixed-key",
    CHAT_SESSION_SECRET: process.env.CHAT_SESSION_SECRET || "test-chat-session-secret-fixed-key",
  };

  // Verify before running any sub-process
  if (!childEnv.DATABASE_URL.includes("test.db")) {
    throw new Error(`[Safety Guard] CRITICAL: Child process DATABASE_URL does not point to test.db: ${childEnv.DATABASE_URL}`);
  }

  // Delete existing test.db files to ensure a fresh, clean database state before each test run
  const testDbFile = path.resolve(prismaDir, "test.db");
  const testDbFiles = [
    testDbFile,
    `${testDbFile}-journal`,
    `${testDbFile}-wal`,
    `${testDbFile}-shm`,
  ];

  // Helper to remove a file with up to 5 retries on EBUSY or locked file
  const unlinkWithRetry = (filePath, maxRetries = 5, delayMs = 300) => {
    if (!fs.existsSync(filePath)) return;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        fs.unlinkSync(filePath);
        return;
      } catch (err) {
        if (attempt < maxRetries && (err.code === "EBUSY" || err.code === "EPERM")) {
          // Synchronous sleep for backoff
          const start = Date.now();
          while (Date.now() - start < delayMs * attempt) {}
          continue;
        }
        throw new Error(
          `[Safety Guard] CRITICAL: Failed to remove test database file "${filePath}" after ${attempt} attempts (${err.code || err.message}). Another process may be holding a lock. Aborting to prevent dirty state.`
        );
      }
    }
  };

  for (const f of testDbFiles) {
    unlinkWithRetry(f);
  }

  // Strictly verify that no old test database files remain before recreating
  for (const f of testDbFiles) {
    if (fs.existsSync(f)) {
      throw new Error(
        `[Safety Guard] CRITICAL: File "${f}" still exists after unlink attempts. Cannot guarantee a clean database reset.`
      );
    }
  }

  console.log(`[setup-test-db] Pushing schema to ${testDbUrl} (WITHOUT --accept-data-loss)...`);
  // Absolutely no --accept-data-loss
  const pushOutput = execSync(`npx prisma db push --schema="${schemaPath}"`, {
    env: childEnv,
    encoding: "utf-8",
    stdio: ["pipe", "pipe", "pipe"],
  });

  if (pushOutput.toLowerCase().includes("warning") || pushOutput.toLowerCase().includes("data loss")) {
    console.warn("[setup-test-db] Warning from prisma db push:", pushOutput);
  }

  console.log(`[setup-test-db] Seeding test database ${testDbUrl}...`);
  execSync(`npx tsx "${path.resolve(prismaDir, "seed.ts")}"`, {
    env: childEnv,
    encoding: "utf-8",
    stdio: "inherit",
  });

  // 4. Ensure test fixture users exist in test.db
  const testPrisma = new PrismaClient({
    datasources: { db: { url: testDbUrl } },
  });

  try {
    const fixtureAdminHash = await bcrypt.hash("Admin@Fixture123", 10);
    const fixtureCustHash = await bcrypt.hash("Cust@Fixture123", 10);

    await testPrisma.user.upsert({
      where: { email: FIXTURE_ADMIN.email },
      update: {
        role: "ADMIN",
        name: FIXTURE_ADMIN.name,
        phone: FIXTURE_ADMIN.phone,
        passwordHash: fixtureAdminHash,
      },
      create: {
        id: FIXTURE_ADMIN.id,
        email: FIXTURE_ADMIN.email,
        name: FIXTURE_ADMIN.name,
        phone: FIXTURE_ADMIN.phone,
        role: "ADMIN",
        passwordHash: fixtureAdminHash,
      },
    });

    await testPrisma.user.upsert({
      where: { email: FIXTURE_CUSTOMER.email },
      update: {
        role: "CUSTOMER",
        name: FIXTURE_CUSTOMER.name,
        phone: FIXTURE_CUSTOMER.phone,
        passwordHash: fixtureCustHash,
      },
      create: {
        id: FIXTURE_CUSTOMER.id,
        email: FIXTURE_CUSTOMER.email,
        name: FIXTURE_CUSTOMER.name,
        phone: FIXTURE_CUSTOMER.phone,
        role: "CUSTOMER",
        passwordHash: fixtureCustHash,
      },
    });
    await testPrisma.order.updateMany({
      where: { id: "SW-849201" },
      data: {
        status: "PENDING",
        paymentStatus: "UNPAID",
      },
    });
  } finally {
    await testPrisma.$disconnect();
  }

  // 5. Compare SHA-256 for dev.db
  const devDbHashAfter = computeFileHash(devDbPath);
  console.log(`[Safety Guard] dev.db SHA-256 after setup:  ${devDbHashAfter || "none"}`);

  if (devDbHashBefore !== devDbHashAfter) {
    throw new Error(
      `[Safety Guard] CRITICAL INTEGRITY FAILURE: dev.db was modified during test DB setup! Before: ${devDbHashBefore}, After: ${devDbHashAfter}`
    );
  }

  console.log("[Safety Guard] Integrity check passed: dev.db was NOT touched.");
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  setupTestDatabase().catch((err) => {
    console.error("[setup-test-db] Failed:", err);
    process.exit(1);
  });
}
