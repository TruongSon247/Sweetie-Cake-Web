import { PrismaClient } from "@prisma/client";
import path from "node:path";
import fs from "node:fs";

// Dedicated SQLite Test Database configuration
const testDbFileName = "test.db";
const prismaDir = path.resolve(process.cwd(), "prisma");
const testDbPath = path.resolve(prismaDir, testDbFileName);
const devBackupPath = path.resolve(prismaDir, "dev.backup.db");
const devDbPath = path.resolve(prismaDir, "dev.db");

// Initialize test.db from backup/dev.db if it does not exist
if (!fs.existsSync(testDbPath)) {
  const source = fs.existsSync(devBackupPath) ? devBackupPath : devDbPath;
  if (fs.existsSync(source)) {
    fs.copyFileSync(source, testDbPath);
  }
}

// Guarantee DATABASE_URL points exclusively to test.db for test processes
process.env.DATABASE_URL = `file:./${testDbFileName}`;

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
