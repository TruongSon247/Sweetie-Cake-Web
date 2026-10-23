import { PrismaClient } from "@prisma/client";
import path from "node:path";
import fs from "node:fs";

// Dedicated SQLite Test Database configuration
const testDbFileName = "test.db";
const prismaDir = path.resolve(process.cwd(), "prisma");
const testDbPath = path.resolve(prismaDir, testDbFileName);
const devBackupPath = path.resolve(prismaDir, "dev.backup.db");
const devDbPath = path.resolve(prismaDir, "dev.db");

// Strict Safety Guard: ensure DATABASE_URL strictly points to test.db
const currentDbUrl = process.env.DATABASE_URL || `file:./${testDbFileName}`;
if (!currentDbUrl.includes("test.db")) {
  throw new Error(`[CRITICAL SAFETY VIOLATION] DATABASE_URL must point to test.db! Current: ${currentDbUrl}`);
}
process.env.DATABASE_URL = currentDbUrl;

// Guarantee test secrets are defined for unit/integration tests
process.env.NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET || "test-nextauth-secret-key-32-chars-minimum-length";
process.env.WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "test-payment-webhook-secret-fixed-key";
process.env.CHAT_SESSION_SECRET = process.env.CHAT_SESSION_SECRET || "test-chat-session-secret-fixed-key";

export const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: `file:./${testDbFileName}`,
    },
  },
});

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
