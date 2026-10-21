"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { CartItem, Product, CartCustomization } from "@/lib/types";
import { calculateDiscount } from "@/data/coupons";
import { useToast } from "./ToastContext";

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  appliedCoupon: string | null;
  discountAmount: number;
  totalAmount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addItem: (
    product: Product,
    customization: CartCustomization,
    quantity?: number
  ) => void;
  updateQuantity: (itemId: string, newQty: number) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "sweetie_cake_cart_v1";
const COUPON_STORAGE_KEY = "sweetie_cake_coupon_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const toast = useToast();

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      if (stored) {
        setItems(JSON.parse(stored));
      }
      const storedCoupon = localStorage.getItem(COUPON_STORAGE_KEY);
      if (storedCoupon) {
        setAppliedCoupon(storedCoupon);
      }
    } catch (e) {
      console.error("Failed to load cart from localStorage", e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save to localStorage on change
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      if (appliedCoupon) {
        localStorage.setItem(COUPON_STORAGE_KEY, appliedCoupon);
      } else {
        localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch (e) {
      console.error("Failed to save cart to localStorage", e);
    }
  }, [items, appliedCoupon, isLoaded]);

  // Total count of items
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  // Subtotal calculation
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  // Shipping calculation: Free shipping for orders >= 500.000 ₫
  const deliveryFee = subtotal >= 500000 || subtotal === 0 ? 0 : 30000;

  // Discount calculation
  let discountAmount = 0;
  if (appliedCoupon && subtotal > 0) {
    const res = calculateDiscount(subtotal, appliedCoupon);
    if (res.isValid) {
      discountAmount = res.discountAmount;
    }
  }

  // Final total
  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

  const addItem = (
    product: Product,
    customization: CartCustomization,
    quantity: number = 1
  ) => {
    // Find variant delta
    const variant = product.variants.find(
      (v) => v.id === customization.selectedVariantId
    );
    const priceDelta = variant ? variant.priceDelta : 0;
    const unitPrice = product.basePrice + priceDelta;

    // Generate unique ID based on customization options
    const customKey = `${product.id}-${customization.selectedVariantId}-${
      customization.sweetnessLevel
    }-${customization.cakeMessage || ""}-${customization.candleOption || ""}`;
    const itemId = btoa(encodeURIComponent(customKey)).replace(/=/g, "");

    setItems((prev) => {
      const existing = prev.find((i) => i.id === itemId);
      if (existing) {
        return prev.map((i) =>
          i.id === itemId ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          id: itemId,
          productId: product.id,
          product,
          quantity,
          unitPrice,
          customization,
        },
      ];
    });

    toast.success(
      "Đã thêm vào giỏ hàng!",
      `${product.name} (${customization.variantName})`
    );
    setIsCartOpen(true);
  };

  const updateQuantity = (itemId: string, newQty: number) => {
    if (newQty <= 0) {
      removeItem(itemId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, quantity: newQty } : i))
    );
  };

  const removeItem = (itemId: string) => {
    setItems((prev) => {
      const removed = prev.find((i) => i.id === itemId);
      if (removed) {
        toast.info("Đã xoá bánh khỏi giỏ hàng", removed.product.name);
      }
      return prev.filter((i) => i.id !== itemId);
    });
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
  };

  const applyCoupon = (code: string): { success: boolean; message: string } => {
    const res = calculateDiscount(subtotal, code);
    if (res.isValid) {
      setAppliedCoupon(code.toUpperCase());
      toast.success("Áp dụng mã giảm giá thành công!", res.message);
      return { success: true, message: res.message };
    } else {
      toast.error("Không thể áp dụng mã", res.message);
      return { success: false, message: res.message };
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    toast.info("Đã gỡ mã giảm giá");
  };

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        deliveryFee,
        appliedCoupon,
        discountAmount,
        totalAmount,
        isCartOpen,
        setIsCartOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
