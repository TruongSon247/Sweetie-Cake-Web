import { Order, CustomCakeRequest, Product } from "./types";
import { PRODUCTS } from "@/data/products";

const STORAGE_KEYS = {
  ORDERS: "sweetie_cake_orders",
  CUSTOM_REQUESTS: "sweetie_cake_custom_requests",
  PRODUCTS: "sweetie_cake_products",
  USER: "sweetie_cake_user",
};

// Helper for safe client-side localStorage access
function isClient(): boolean {
  return typeof window !== "undefined";
}

export const StorageService = {
  // --- Orders ---
  getOrders(): Order[] {
    if (!isClient()) return [];
    const stored = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (!stored) {
      return [];
    }
    try {
      return JSON.parse(stored);
    } catch {
      return [];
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
    if (!isClient()) return [];
    const stored = localStorage.getItem(STORAGE_KEYS.CUSTOM_REQUESTS);
    if (!stored) {
      return [];
    }
    try {
      return JSON.parse(stored);
    } catch {
      return [];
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
