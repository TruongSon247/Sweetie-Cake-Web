import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { getClientIp, checkIpRateLimit } from "@/lib/rate-limiter";

const CreateCustomCakeSchema = z.object({
  customerName: z.string().min(2, "Họ tên không được để trống"),
  customerPhone: z.string().min(9, "Số điện thoại không hợp lệ"),
  customerEmail: z.string().email("Email không hợp lệ").optional().or(z.literal("")),
  occasion: z.string().min(1, "Vui lòng chọn dịp kỷ niệm"),
  servingsGuests: z.string().min(1, "Vui lòng chọn số lượng khách"),
  tiers: z.string().min(1, "Vui lòng chọn số tầng"),
  flavor: z.string().min(1, "Vui lòng chọn hương vị"),
  filling: z.string().default("Dâu tây tươi"),
  frostingStyle: z.string().min(1, "Vui lòng chọn kiểu trang trí"),
  messageOnCake: z.string().max(100).optional(),
  desiredDeliveryDate: z.string().min(1, "Vui lòng chọn ngày giao"),
  desiredDeliveryTime: z.string().min(1, "Vui lòng chọn khung giờ giao"),
  referenceImageUrl: z.string().max(7 * 1024 * 1024, "Ảnh tham khảo không được vượt quá 5MB").optional(),
  budgetEstimate: z.number().int().min(0).default(500000),
});

export async function GET(req: NextRequest) {
  try {
    let session = null;
    try {
      session = await getServerSession(authOptions);
    } catch {
      // Handled cleanly below
    }

    // Only Admin can list all custom cake requests
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên." },
        { status: 403 }
      );
    }

    const requests = await prisma.customCakeRequest.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: requests });
  } catch (error) {
    console.error("GET /api/custom-cakes error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải yêu cầu bánh." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkIpRateLimit(ip, "custom_cake_create", 20, 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Quá nhiều yêu cầu từ IP của bạn. Vui lòng thử lại sau ${ipLimit.retryAfterSeconds} giây.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        }
      );
    }

    const body = await req.json();
    const validated = CreateCustomCakeSchema.parse(body);

    const requestId = `REQ-${Math.floor(1000 + Math.random() * 9000)}`;

    const newRequest = await prisma.customCakeRequest.create({
      data: {
        id: requestId,
        customerName: validated.customerName.trim(),
        customerPhone: validated.customerPhone.trim(),
        customerEmail: validated.customerEmail?.trim() || "khachhang@example.com",
        occasion: validated.occasion,
        servingsGuests: validated.servingsGuests,
        tiers: validated.tiers,
        flavor: validated.flavor,
        filling: validated.filling,
        frostingStyle: validated.frostingStyle,
        messageOnCake: validated.messageOnCake?.trim() || null,
        desiredDeliveryDate: validated.desiredDeliveryDate,
        desiredDeliveryTime: validated.desiredDeliveryTime,
        referenceImageUrl: validated.referenceImageUrl || null,
        budgetEstimate: validated.budgetEstimate,
        status: "PENDING_QUOTE",
        adminNotes: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Gửi yêu cầu thiết kế bánh thành công!",
      data: newRequest,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: error.issues[0]?.message || "Dữ liệu yêu cầu không hợp lệ.",
        },
        { status: 400 }
      );
    }
    console.error("POST /api/custom-cakes error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi lưu yêu cầu thiết kế bánh." },
      { status: 500 }
    );
  }
}
