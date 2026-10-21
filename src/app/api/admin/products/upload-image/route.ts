import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const isDev = process.env.NODE_ENV !== "production";
    const devHeader = req.headers.get("x-dev-admin");

    // Authenticate admin (allow in dev if session is admin or devHeader set)
    if (session?.user?.role !== "ADMIN" && !(isDev && (devHeader === "true" || !session))) {
      return NextResponse.json(
        {
          success: false,
          message: "Quyền truy cập bị từ chối. Thao tác này yêu cầu quyền Quản trị viên (ADMIN).",
        },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, message: "Vui lòng chọn tệp hình ảnh để tải lên." },
        { status: 400 }
      );
    }

    // Validate mime type
    if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      return NextResponse.json(
        {
          success: false,
          message: "Định dạng tệp không được hỗ trợ. Vui lòng tải ảnh định dạng JPG, PNG hoặc WebP.",
        },
        { status: 400 }
      );
    }

    // Validate size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "Dung lượng ảnh vượt quá giới hạn 5MB. Vui lòng chọn ảnh nhỏ hơn.",
        },
        { status: 400 }
      );
    }

    // Determine extension
    let extension = "jpg";
    if (file.type === "image/png") extension = "png";
    if (file.type === "image/webp") extension = "webp";
    if (file.type === "image/jpeg" || file.type === "image/jpg") extension = "jpg";

    const uniqueId = crypto.randomUUID().slice(0, 8);
    const fileName = `real-cake-${Date.now()}-${uniqueId}.${extension}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "products");

    // Ensure directory exists
    await fs.mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filePath, buffer);

    const publicUrl = `/uploads/products/${fileName}`;

    return NextResponse.json({
      success: true,
      message: "Tải ảnh bánh thực tế thành công!",
      data: {
        url: publicUrl,
        filename: fileName,
        size: file.size,
        mimeType: file.type,
      },
    });
  } catch (error) {
    console.error("[Upload Real Photo Error]:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Không thể xử lý tệp ảnh lúc này. Vui lòng thử lại sau.",
      },
      { status: 500 }
    );
  }
}
