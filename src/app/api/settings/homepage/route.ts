import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import {
  getHomepageConfig,
  saveHomepageConfig,
  resetHomepageConfig,
  HomepageConfig,
} from "@/lib/homepage-config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getHomepageConfig();
    return NextResponse.json({ success: true, data: config });
  } catch (error) {
    console.error("GET /api/settings/homepage error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải cấu hình trang chủ." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const isDev = process.env.NODE_ENV !== "production";
    const devHeader = req.headers.get("x-dev-admin");

    if (session?.user?.role !== "ADMIN" && !(isDev && (devHeader === "true" || !session))) {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên (ADMIN)." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as HomepageConfig;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, message: "Dữ liệu cấu hình không hợp lệ." },
        { status: 400 }
      );
    }

    const saved = await saveHomepageConfig(body);
    return NextResponse.json({
      success: true,
      message: "Cập nhật nội dung trang chủ thành công!",
      data: saved,
    });
  } catch (error) {
    console.error("PUT /api/settings/homepage error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi lưu cấu hình trang chủ." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const isDev = process.env.NODE_ENV !== "production";
    const devHeader = req.headers.get("x-dev-admin");

    if (session?.user?.role !== "ADMIN" && !(isDev && (devHeader === "true" || !session))) {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên (ADMIN)." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    if (body.action === "reset") {
      const reset = await resetHomepageConfig();
      return NextResponse.json({
        success: true,
        message: "Đã khôi phục cấu hình trang chủ về mặc định ban đầu!",
        data: reset,
      });
    }

    return NextResponse.json(
      { success: false, message: "Hành động không hợp lệ." },
      { status: 400 }
    );
  } catch (error) {
    console.error("POST /api/settings/homepage error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi đặt lại cấu hình." },
      { status: 500 }
    );
  }
}
