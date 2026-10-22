import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const UpdateQuoteSchema = z.object({
  quotedPrice: z.number().int().min(0).optional(),
  status: z.enum(["PENDING_QUOTE", "QUOTED", "CONFIRMED", "REJECTED"]),
  adminNotes: z.string().max(500).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    let session = null;
    try {
      session = await getServerSession(authOptions);
    } catch {
      // Handled cleanly below
    }

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Yêu cầu quyền Quản trị viên." },
        { status: 403 }
      );
    }

    const requestId = params.id.trim().toUpperCase();
    const body = await req.json();
    const validated = UpdateQuoteSchema.parse(body);

    const updated = await prisma.customCakeRequest.update({
      where: { id: requestId },
      data: {
        quotedPrice: validated.quotedPrice,
        status: validated.status,
        adminNotes: validated.adminNotes,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Cập nhật báo giá thành công!",
      data: updated,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: error.issues[0]?.message || "Dữ liệu báo giá không hợp lệ.",
        },
        { status: 400 }
      );
    }
    console.error("PATCH /api/custom-cakes/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi cập nhật báo giá." },
      { status: 500 }
    );
  }
}
