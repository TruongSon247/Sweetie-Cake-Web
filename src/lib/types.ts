export type CategoryId =
  | "banh-sinh-nhat"
  | "banh-cuoi-ky-niem"
  | "banh-mousse-entremet"
  | "banh-healthy-diet"
  | "banh-mini-bento"
  | "set-tiec-cupcake";

export interface Category {
  id: CategoryId;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  itemCount: number;
}

export interface CakeVariant {
  id: string;
  name: string; // e.g. "Size 14cm (2-4 người)"
  sizeCm: number;
  servings: string;
  priceDelta: number; // e.g. 0 for base, +100000 for 18cm, +220000 for 22cm
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  categoryId: CategoryId;
  basePrice: number; // in VND, e.g. 380000
  originalPrice?: number; // for discount badges, e.g. 450000
  images: string[];
  shortDescription: string;
  description: string;
  ingredients: string[];
  allergens: string[];
  storageInstructions: string;
  preparationHours: number; // e.g. 2 hours lead time
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isFeatured?: boolean;
  badge?: string;
  badgePosition?: "left" | "right";
  rating: number; // e.g. 4.9
  reviewCount: number;
  stock: number;
  isActive?: boolean;
  variants: CakeVariant[];
}

export interface CartCustomization {
  selectedVariantId: string;
  variantName: string;
  sweetnessLevel: "30% (Ít ngọt)" | "50% (Tiêu chuẩn)" | "70% (Đậm đà)";
  cakeMessage?: string; // Custom writing on cake
  candleOption?: string; // e.g. "Nến số tuổi (ghi chú)" | "Nến nghệ thuật cao cấp" | "Nến tăm pastel"
  includeGiftCard?: boolean;
  giftCardMessage?: string;
}

export interface CartItem {
  id: string; // unique item uuid (product + variant + customizations)
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number; // basePrice + variant priceDelta
  customization: CartCustomization;
}

export interface Coupon {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number; // percent (e.g. 10 for 10%) or fixed VND (e.g. 50000)
  minSpend: number;
  maxDiscount?: number;
  description: string;
}

export type OrderStatus =
  | "pending" // Chờ xác nhận
  | "confirmed" // Đã xác nhận
  | "preparing" // Đang làm bánh
  | "ready" // Bánh hoàn thành
  | "delivering" // Đang giao hàng
  | "delivered" // Đã giao thành công
  | "cancelled"; // Đã hủy

export type PaymentMethod = "cod" | "vietqr" | "card_e_wallet";
export type PaymentStatus = "unpaid" | "paid" | "refunded";

export interface DeliveryInfo {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  ward: string;
  district: string;
  city: string;
  deliveryDate: string; // YYYY-MM-DD
  deliveryTimeSlot: string; // e.g. "09:00 - 12:00" or "Hỏa tốc 2 giờ"
  notes?: string;
}

export interface Order {
  id: string; // e.g. "SW-849201"
  createdAt: string;
  customer: {
    fullName: string;
    phone: string;
    email: string;
  };
  delivery: DeliveryInfo;
  items: {
    productId: string;
    productName: string;
    productImage: string;
    variantName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    customization: CartCustomization;
  }[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  statusHistory: {
    status: OrderStatus;
    timestamp: string;
    note: string;
  }[];
}

export interface CustomCakeRequest {
  id: string; // e.g. "REQ-1029"
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  occasion: string;
  servingsGuests: string;
  tiers: string;
  flavor: string;
  filling: string;
  frostingStyle: string;
  messageOnCake: string;
  desiredDeliveryDate: string;
  desiredDeliveryTime: string;
  referenceImageUrl?: string;
  budgetEstimate: number;
  quotedPrice?: number;
  status: "pending_quote" | "quoted" | "confirmed" | "rejected";
  adminNotes?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
  savedAddresses?: {
    id: string;
    label: string;
    fullName: string;
    phone: string;
    address: string;
    isDefault: boolean;
  }[];
}
