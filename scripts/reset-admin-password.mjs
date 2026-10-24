#!/usr/bin/env node

/**
 * Script đặt lại mật khẩu an toàn cho tài khoản Quản trị viên (Admin).
 *
 * Yêu cầu & Tính năng an toàn:
 * - Ẩn ký tự khi nhập trên terminal (muted terminal).
 * - Xác nhận mật khẩu 2 lần.
 * - Mã hóa bcryptjs 10 salt rounds.
 * - Kiểm tra mật khẩu: tối thiểu 10 ký tự, cấm mật khẩu mặc định/mẫu.
 * - Chỉ chạy khi DATABASE_URL đã được thiết lập; hiển thị tên file DB và hỏi xác nhận (y/N) trước khi ghi.
 * - Không in mật khẩu hoặc hash ra màn hình / log.
 * - Cảnh báo nếu chạy lại `prisma db seed` thì mật khẩu sẽ bị ghi đè.
 */

import readline from "node:readline";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import nextEnv from "@next/env";
import { validateAdminPassword } from "./password-validator.mjs";

const { loadEnvConfig } = nextEnv;

// Load configuration from .env / .env.local if not already in process.env
loadEnvConfig(process.cwd());

function createTerminalPrompter() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return {
    ask(query) {
      return new Promise((resolve) => rl.question(query, resolve));
    },
    askHidden(query) {
      return new Promise((resolve) => {
        const originalWrite = rl._writeToOutput;
        rl._writeToOutput = function (stringToWrite) {
          if (stringToWrite.includes("\r") || stringToWrite.includes("\n")) {
            process.stdout.write("\n");
          }
        };
        process.stdout.write(query);
        rl.question("", (answer) => {
          rl._writeToOutput = originalWrite;
          resolve(answer);
        });
      });
    },
    close() {
      rl.close();
    },
  };
}

async function main() {
  console.log("\n============================================================");
  console.log("🔐 Sweetie Cake - Đặt Lại Mật Khẩu Quản Trị Viên (Admin)");
  console.log("============================================================\n");

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("❌ Lỗi: DATABASE_URL chưa được thiết lập!");
    console.error("   Vui lòng kiểm tra file .env/.env.local hoặc truyền biến môi trường DATABASE_URL.");
    process.exit(1);
  }

  // Parse and display database target
  let resolvedPath = databaseUrl;
  if (databaseUrl.startsWith("file:")) {
    const rawPath = databaseUrl.slice(5);
    const isAbsolute = rawPath.startsWith("/") || /^[a-zA-Z]:[\\/]/.test(rawPath);
    resolvedPath = isAbsolute
      ? path.normalize(rawPath)
      : path.resolve(process.cwd(), "prisma", rawPath);
  }

  console.log(`📁 Cơ sở dữ liệu đích: ${databaseUrl}`);
  console.log(`   Đường dẫn đầy đủ:   ${resolvedPath}\n`);

  const prompter = createTerminalPrompter();

  try {
    // Confirm target database
    const confirmDb = await prompter.ask(
      "❓ Bạn có chắc chắn muốn thay đổi mật khẩu tài khoản admin trong cơ sở dữ liệu trên? (y/N): "
    );

    const normalizedConfirm = confirmDb.trim().toLowerCase();
    if (normalizedConfirm !== "y" && normalizedConfirm !== "yes") {
      console.log("\n⚠️  Thao tác đã bị hủy bởi người dùng.\n");
      prompter.close();
      process.exit(0);
    }

    // Input new password
    console.log("\n🔑 Vui lòng nhập mật khẩu quản trị mới:");
    console.log("   (Ký tự sẽ được ẩn hoàn toàn để đảm bảo an toàn bảo mật)");
    const newPassword = await prompter.askHidden("Nhập mật khẩu mới: ");

    // Validate password
    const validation = validateAdminPassword(newPassword);
    if (!validation.valid) {
      console.error(`\n❌ Mật khẩu không hợp lệ: ${validation.error}`);
      console.error("   Yêu cầu: Tối thiểu 10 ký tự và không dùng mật khẩu mặc định của dự án.\n");
      prompter.close();
      process.exit(1);
    }

    // Confirm password
    const confirmPassword = await prompter.askHidden("Xác nhận lại mật khẩu mới: ");
    if (newPassword !== confirmPassword) {
      console.error("\n❌ Lỗi: Mật khẩu xác nhận không trùng khớp. Vui lòng thử lại.\n");
      prompter.close();
      process.exit(1);
    }

    prompter.close();

    console.log("\n⏳ Đang mã hóa mật khẩu bằng bcryptjs (10 rounds) và cập nhật cơ sở dữ liệu...");

    const prisma = new PrismaClient();
    try {
      const adminUser = await prisma.user.findUnique({
        where: { email: "admin@sweetiecake.vn" },
      });

      if (!adminUser) {
        console.error("\n❌ Lỗi: Không tìm thấy tài khoản admin@sweetiecake.vn trong cơ sở dữ liệu.");
        process.exit(1);
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);

      await prisma.user.update({
        where: { email: "admin@sweetiecake.vn" },
        data: { passwordHash },
      });

      console.log("\n============================================================");
      console.log("✅ THÀNH CÔNG: Đã cập nhật mật khẩu cho tài khoản admin@sweetiecake.vn!");
      console.log("============================================================\n");
      console.log("⚠️  CẢNH BÁO QUAN TRỌNG VỀ ĐỒNG BỘ CƠ SỞ DỮ LIỆU:");
      console.log("   Nếu trong tương lai bạn chạy lại lệnh `npx prisma db seed`, mật khẩu");
      console.log("   của tài khoản quản trị sẽ bị khôi phục về mật khẩu mặc định của seed.");
      console.log("   Tuyệt đối KHÔNG ghi hay lưu mật khẩu vào mã nguồn hoặc git.\n");
    } catch (dbError) {
      console.error("\n❌ Lỗi xảy ra trong quá trình cập nhật cơ sở dữ liệu:", dbError.message || dbError);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
    }
  } catch (err) {
    prompter.close();
    throw err;
  }
}

main().catch((err) => {
  console.error("❌ Lỗi không mong muốn:", err);
  process.exit(1);
});

