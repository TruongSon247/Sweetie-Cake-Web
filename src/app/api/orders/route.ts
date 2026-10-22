import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CreateOrderSchema } from "@/lib/validations/order";
import { calculateDiscount } from "@/data/coupons";
import { z } from "zod";
import { getClientIp, checkIpRateLimit } from "@/lib/rate-limiter";

export async function GET(req: NextRequest) {
  try {
    let session = null;
    try {
      session = await getServerSession(authOptions);
    } catch {}
    const searchParams = req.nextUrl.searchParams;
    const status = searchParams.get("status");
    const query = searchParams.get("query");

    // If Admin, can view all orders
    if (session?.user?.role === "ADMIN") {
      const where: any = {};
      if (status && status !== "all") {
        where.status = status.toUpperCase();
      }
      if (query) {
        where.OR = [
          { id: { contains: query } },
          { customerName: { contains: query } },
          { customerPhone: { contains: query } },
        ];
      }

      const orders = await prisma.order.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({ success: true, data: orders });
    }

    // If Authenticated customer, can view their orders
    if (session?.user?.id) {
      const orders = await prisma.order.findMany({
        where: {
          OR: [
            { userId: session.user.id },
            { customerEmail: session.user.email || "" },
          ],
        },
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({ success: true, data: orders });
    }

    // Unauthenticated guest cannot bulk-read orders
    return NextResponse.json(
      {
        success: false,
        message: "Yêu cầu đăng nhập hoặc quyền quản trị để xem danh sách đơn hàng.",
      },
      { status: 401 }
    );
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải đơn hàng." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkIpRateLimit(ip, "order_create", 30, 60 * 1000);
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

    let session = null;
    try {
      session = await getServerSession(authOptions);
    } catch {}
    const body = await req.json();

    // 1. Validate payload structure using Zod
    const validated = CreateOrderSchema.parse(body);

    // 2. Fetch all requested products and their variants from Database
    const productIds = Array.from(new Set(validated.items.map((i) => i.productId)));
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds } },
      include: { variants: true },
    });

    if (dbProducts.length === 0) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy sản phẩm bánh nào hợp lệ trong giỏ hàng." },
        { status: 400 }
      );
    }

    // 3. Recalculate 100% of prices & check stock on the SERVER
    let serverSubtotal = 0;
    const orderItemsToCreate: any[] = [];
    const stockUpdates: { id: string; quantity: number; productName: string }[] = [];

    for (const item of validated.items) {
      const product = dbProducts.find((p: (typeof dbProducts)[number]) => p.id === item.productId);
      if (!product) {
        return NextResponse.json(
          { success: false, message: `Sản phẩm ${item.productId} không tồn tại.` },
          { status: 400 }
        );
      }

      // Check soft-deleted / archived status for old carts
      if ((product as any).isActive === false) {
        return NextResponse.json(
          {
            success: false,
            message: `Sản phẩm "${product.name}" trong giỏ hàng đã ngừng kinh doanh. Vui lòng xóa sản phẩm này khỏi giỏ hàng để tiếp tục đặt hàng.`,
          },
          { status: 400 }
        );
      }

      // Check product inventory
      if (product.stock < item.quantity) {
        return NextResponse.json(
          {
            success: false,
            message: `Bánh "${product.name}" hiện chỉ còn ${product.stock} chiếc trong kho, không đủ số lượng ${item.quantity}.`,
          },
          { status: 400 }
        );
      }

      const variant = product.variants.find((v: (typeof product.variants)[number]) => v.id === item.variantId);
      if (!variant) {
        return NextResponse.json(
          { success: false, message: `Kích thước bánh không hợp lệ cho "${product.name}".` },
          { status: 400 }
        );
      }

      // Calculate unit price securely from server DB
      const unitPrice = product.basePrice + variant.priceDelta;
      const totalPrice = unitPrice * item.quantity;
      serverSubtotal += totalPrice;

      // Extract first image from product JSON images
      let firstImage = "/images/cakes/hero-cake.jpg";
      try {
        const imgs = JSON.parse(product.images);
        if (Array.isArray(imgs) && imgs.length > 0) firstImage = imgs[0];
      } catch {}

      orderItemsToCreate.push({
        productId: product.id,
        productName: product.name,
        productImage: firstImage,
        variantName: variant.name,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
        customization: JSON.stringify({
          ...item.customization,
          variantName: variant.name,
        }),
      });

      stockUpdates.push({ id: product.id, quantity: item.quantity, productName: product.name });
    }

    // 4. Calculate Coupon discount on SERVER
    let discountAmount = 0;
    let validCouponCode: string | null = null;

    if (validated.couponCode) {
      const cleanCode = validated.couponCode.trim().toUpperCase();
      const coupon = await prisma.coupon.findUnique({
        where: { code: cleanCode },
      });

      const now = new Date();
      const isExpired = coupon?.expiresAt && new Date(coupon.expiresAt) < now;

      if (coupon && coupon.isActive && !isExpired) {
        if (serverSubtotal >= coupon.minSpend) {
          if (coupon.discountType === "PERCENT") {
            let discount = Math.round((serverSubtotal * coupon.discountValue) / 100);
            if (coupon.maxDiscount && discount > coupon.maxDiscount) {
              discount = coupon.maxDiscount;
            }
            discountAmount = discount;
          } else {
            discountAmount = coupon.discountValue;
          }
          discountAmount = Math.min(discountAmount, serverSubtotal);
          validCouponCode = coupon.code;
        }
      } else if (!coupon) {
        const staticCheck = calculateDiscount(serverSubtotal, cleanCode);
        if (staticCheck.isValid) {
          discountAmount = staticCheck.discountAmount;
          validCouponCode = cleanCode;
        }
      }
    }

    // 5. Calculate Delivery Fee on SERVER: Free shipping for orders >= 500.000 ₫
    const deliveryFee = serverSubtotal >= 500000 || serverSubtotal === 0 ? 0 : 30000;

    // 6. Final payable amount calculated strictly on SERVER
    const serverTotalAmount = Math.max(0, serverSubtotal - discountAmount + deliveryFee);

    // 7. Generate clean unique order ID: SW-XXXXXX
    const orderId = `SW-${Math.floor(100000 + Math.random() * 900000)}`;

    const initialHistory = [
      {
        status: "PENDING",
        timestamp: new Date().toISOString(),
        note: "Đơn hàng khởi tạo thành công qua hệ thống trực tuyến.",
      },
    ];

    // 8. Execute Database Transaction: Save Order + OrderItems + Decrement Stock atomically
    const createdOrder = await prisma.$transaction(async (tx: any) => {
      // 8a. Atomically decrement stock with conditional check (isActive = true and stock >= quantity)
      for (const update of stockUpdates) {
        const updateResult = await tx.product.updateMany({
          where: {
            id: update.id,
            isActive: true,
            stock: { gte: update.quantity },
          },
          data: {
            stock: { decrement: update.quantity },
          },
        });

        if (updateResult.count === 0) {
          const currentProd = await tx.product.findUnique({ where: { id: update.id } });
          if (!currentProd || !currentProd.isActive) {
            throw new Error(`PRODUCT_INACTIVE:${update.productName}`);
          }
          throw new Error(`INSUFFICIENT_STOCK:${update.productName}`);
        }
      }

      // 8b. Create Order
      const newOrder = await tx.order.create({
        data: {
          id: orderId,
          userId: session?.user?.id || null,
          customerName: validated.delivery.fullName.trim(),
          customerPhone: validated.delivery.phone.trim(),
          customerEmail:
            validated.delivery.email?.trim() ||
            session?.user?.email ||
            "khachhang@example.com",
          city: validated.delivery.city,
          district: validated.delivery.district,
          ward: validated.delivery.ward,
          address: validated.delivery.address.trim(),
          deliveryDate: validated.delivery.deliveryDate,
          deliveryTimeSlot: validated.delivery.deliveryTimeSlot,
          notes: validated.delivery.notes?.trim() || null,
          subtotal: serverSubtotal,
          discountAmount,
          couponCode: validCouponCode,
          deliveryFee,
          totalAmount: serverTotalAmount,
          paymentMethod: validated.paymentMethod,
          paymentStatus: "UNPAID",
          status: "PENDING",
          statusHistory: JSON.stringify(initialHistory),
          items: {
            create: orderItemsToCreate,
          },
        },
        include: { items: true },
      });

      return newOrder;
    });

    return NextResponse.json({
      success: true,
      message: "Đặt hàng thành công!",
      data: {
        orderId: createdOrder.id,
        totalAmount: createdOrder.totalAmount,
        subtotal: createdOrder.subtotal,
        discountAmount: createdOrder.discountAmount,
        deliveryFee: createdOrder.deliveryFee,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: error.issues[0]?.message || "Dữ liệu đặt hàng không hợp lệ.",
          errors: error.issues,
        },
        { status: 400 }
      );
    }
    if (typeof error?.message === "string" && error.message.startsWith("PRODUCT_INACTIVE:")) {
      const prodName = error.message.replace("PRODUCT_INACTIVE:", "");
      return NextResponse.json(
        {
          success: false,
          message: `Sản phẩm "${prodName}" trong giỏ hàng đã ngừng kinh doanh. Vui lòng xóa sản phẩm này khỏi giỏ hàng để tiếp tục đặt hàng.`,
        },
        { status: 400 }
      );
    }
    if (typeof error?.message === "string" && error.message.startsWith("INSUFFICIENT_STOCK:")) {
      const prodName = error.message.replace("INSUFFICIENT_STOCK:", "");
      return NextResponse.json(
        {
          success: false,
          message: `Sản phẩm "${prodName}" không đủ số lượng tồn kho để thực hiện đơn hàng.`,
        },
        { status: 400 }
      );
    }
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi máy chủ khi tạo đơn hàng. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
