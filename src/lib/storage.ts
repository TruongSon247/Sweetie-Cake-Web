import { Order, CustomCakeRequest, Product } from "./types";
import { PRODUCTS } from "@/data/products";

const STORAGE_KEYS = {
  ORDERS: "sweetie_cake_orders",
  CUSTOM_REQUESTS: "sweetie_cake_custom_requests",
  PRODUCTS: "sweetie_cake_products",
  USER: "sweetie_cake_user",
};

// Initial sample orders for demonstration
const INITIAL_ORDERS: Order[] = [
  {
    id: "SW-849201",
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    customer: {
      fullName: "Nguyễn Thu Hà",
      phone: "0912345678",
      email: "thuha.nguyen@example.com",
    },
    delivery: {
      fullName: "Nguyễn Thu Hà",
      phone: "0912345678",
      email: "thuha.nguyen@example.com",
      address: "128 Đường Lê Lợi",
      ward: "Bến Nghé",
      district: "Quận 1",
      city: "TP. Hồ Chí Minh",
      deliveryDate: new Date().toISOString().split("T")[0],
      deliveryTimeSlot: "14:00 - 17:00",
      notes: "Giao trước sảnh toà nhà, vui lòng gọi trước 10 phút.",
    },
    items: [
      {
        productId: "cake-strawberry-shortcake",
        productName: "Strawberry Chantilly Crown",
        productImage: "/images/cakes/cake-strawberry-shortcake.jpg",
        variantName: "Size 18cm (6 - 8 người)",
        quantity: 1,
        unitPrice: 510000,
        totalPrice: 510000,
        customization: {
          selectedVariantId: "var-18",
          variantName: "Size 18cm (6 - 8 người)",
          sweetnessLevel: "50% (Tiêu chuẩn)",
          cakeMessage: "Chúc Mừng Sinh Nhật Mẹ Yêu",
          candleOption: "Nến tăm pastel",
          includeGiftCard: true,
          giftCardMessage: "Kính chúc mẹ luôn mạnh khoẻ và hạnh phúc!",
        },
      },
    ],
    subtotal: 510000,
    discountAmount: 50000,
    couponCode: "SWEETIE50K",
    deliveryFee: 0,
    totalAmount: 460000,
    paymentMethod: "vietqr",
    paymentStatus: "paid",
    status: "preparing",
    statusHistory: [
      {
        status: "pending",
        timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
        note: "Đơn hàng đã được tạo thành công.",
      },
      {
        status: "confirmed",
        timestamp: new Date(Date.now() - 3600000 * 2.5).toISOString(),
        note: "Tiệm bánh đã xác nhận đơn và thanh toán VietQR.",
      },
      {
        status: "preparing",
        timestamp: new Date(Date.now() - 3600000 * 1.5).toISOString(),
        note: "Nghệ nhân đang thực hiện làm bánh tươi.",
      },
    ],
  },
  {
    id: "SW-849195",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    customer: {
      fullName: "Trần Minh Quang",
      phone: "0987654321",
      email: "quang.tran@example.com",
    },
    delivery: {
      fullName: "Trần Minh Quang",
      phone: "0987654321",
      email: "quang.tran@example.com",
      address: "45 Thảo Điền",
      ward: "Thảo Điền",
      district: "Thủ Đức",
      city: "TP. Hồ Chí Minh",
      deliveryDate: new Date(Date.now() - 86400000 * 2).toISOString().split("T")[0],
      deliveryTimeSlot: "09:00 - 12:00",
    },
    items: [
      {
        productId: "cake-valrhona-chocolate",
        productName: "Valrhona Noir 70% Entremet",
        productImage: "/images/cakes/cake-valrhona-chocolate.jpg",
        variantName: "Size 14cm (2 - 4 người)",
        quantity: 1,
        unitPrice: 450000,
        totalPrice: 450000,
        customization: {
          selectedVariantId: "var-v14",
          variantName: "Size 14cm (2 - 4 người)",
          sweetnessLevel: "30% (Ít ngọt)",
          cakeMessage: "Happy Anniversary 5 Years",
        },
      },
    ],
    subtotal: 450000,
    discountAmount: 0,
    deliveryFee: 30000,
    totalAmount: 480000,
    paymentMethod: "cod",
    paymentStatus: "paid",
    status: "delivered",
    statusHistory: [
      {
        status: "pending",
        timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
        note: "Đơn hàng khởi tạo.",
      },
      {
        status: "delivered",
        timestamp: new Date(Date.now() - 86400000 * 1.9).toISOString(),
        note: "Giao hàng thành công. Khách hài lòng.",
      },
    ],
  },
];

const INITIAL_CUSTOM_REQUESTS: CustomCakeRequest[] = [
  {
    id: "REQ-1002",
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    customerName: "Lê Hoàng Yến",
    customerPhone: "0933112233",
    customerEmail: "yen.le@company.vn",
    occasion: "Kỷ niệm 10 năm thành lập công ty",
    servingsGuests: "60 - 80 người",
    tiers: "3 tầng nghệ thuật",
    flavor: "Chocolate Valrhona & Vani Madagascar",
    filling: "Dâu tây tươi & Mâm xôi",
    frostingStyle: "Fondant & Dát vàng 24k gắn logo",
    messageOnCake: "Innovate & Grow - 10th Anniversary",
    desiredDeliveryDate: new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0],
    desiredDeliveryTime: "10:00 sáng",
    referenceImageUrl: "/images/cakes/cake-luxury-wedding.jpg",
    budgetEstimate: 3500000,
    quotedPrice: 3800000,
    status: "quoted",
    adminNotes: "Đã tư vấn qua Zalo, khách đồng ý mẫu 3 tầng dát nhũ logo.",
  },
];

// Helper for safe client-side localStorage access
function isClient(): boolean {
  return typeof window !== "undefined";
}

export const StorageService = {
  // --- Orders ---
  getOrders(): Order[] {
    if (!isClient()) return INITIAL_ORDERS;
    const stored = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (!stored) {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(INITIAL_ORDERS));
      return INITIAL_ORDERS;
    }
    try {
      return JSON.parse(stored);
    } catch {
      return INITIAL_ORDERS;
    }
  },

  getOrderById(id: string): Order | undefined {
    const orders = this.getOrders();
    return orders.find((o) => o.id.toUpperCase() === id.trim().toUpperCase());
  },

  saveOrder(order: Order): void {
    if (!isClient()) return;
    const orders = this.getOrders();
    const existingIdx = orders.findIndex((o) => o.id === order.id);
    if (existingIdx >= 0) {
      orders[existingIdx] = order;
    } else {
      orders.unshift(order);
    }
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  },

  updateOrderStatus(
    orderId: string,
    newStatus: Order["status"],
    note: string = ""
  ): Order | undefined {
    const orders = this.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return undefined;

    order.status = newStatus;
    order.statusHistory.push({
      status: newStatus,
      timestamp: new Date().toISOString(),
      note: note || `Trạng thái đơn hàng chuyển thành ${newStatus}`,
    });

    if (newStatus === "delivered" && order.paymentMethod === "cod") {
      order.paymentStatus = "paid";
    }

    this.saveOrder(order);
    return order;
  },

  updatePaymentStatus(
    orderId: string,
    paymentStatus: Order["paymentStatus"]
  ): Order | undefined {
    const orders = this.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return undefined;
    order.paymentStatus = paymentStatus;
    this.saveOrder(order);
    return order;
  },

  // --- Custom Cake Requests ---
  getCustomRequests(): CustomCakeRequest[] {
    if (!isClient()) return INITIAL_CUSTOM_REQUESTS;
    const stored = localStorage.getItem(STORAGE_KEYS.CUSTOM_REQUESTS);
    if (!stored) {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOM_REQUESTS,
        JSON.stringify(INITIAL_CUSTOM_REQUESTS)
      );
      return INITIAL_CUSTOM_REQUESTS;
    }
    try {
      return JSON.parse(stored);
    } catch {
      return INITIAL_CUSTOM_REQUESTS;
    }
  },

  saveCustomRequest(req: CustomCakeRequest): void {
    if (!isClient()) return;
    const requests = this.getCustomRequests();
    const idx = requests.findIndex((r) => r.id === req.id);
    if (idx >= 0) {
      requests[idx] = req;
    } else {
      requests.unshift(req);
    }
    localStorage.setItem(STORAGE_KEYS.CUSTOM_REQUESTS, JSON.stringify(requests));
  },

  updateCustomRequestQuote(
    requestId: string,
    quotedPrice: number,
    status: CustomCakeRequest["status"],
    adminNotes?: string
  ): CustomCakeRequest | undefined {
    const requests = this.getCustomRequests();
    const item = requests.find((r) => r.id === requestId);
    if (!item) return undefined;
    item.quotedPrice = quotedPrice;
    item.status = status;
    if (adminNotes) item.adminNotes = adminNotes;
    this.saveCustomRequest(item);
    return item;
  },

  // --- Products Catalog ---
  getProducts(): Product[] {
    if (!isClient()) return PRODUCTS;
    const stored = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (!stored) {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(PRODUCTS));
      return PRODUCTS;
    }
    try {
      return JSON.parse(stored);
    } catch {
      return PRODUCTS;
    }
  },

  getProductBySlug(slug: string): Product | undefined {
    const products = this.getProducts();
    return products.find((p) => p.slug === slug);
  },

  saveProduct(product: Product): void {
    if (!isClient()) return;
    const products = this.getProducts();
    const idx = products.findIndex((p) => p.id === product.id);
    if (idx >= 0) {
      products[idx] = product;
    } else {
      products.push(product);
    }
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  },

  deleteProduct(productId: string): void {
    if (!isClient()) return;
    const products = this.getProducts().filter((p) => p.id !== productId);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  },
};
