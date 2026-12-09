"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartItem } from "@alamine/shared";

const STORAGE_KEY = "alamine_shop_cart_v1";

export function getCartLineKey(productId: string, variantId?: string | null): string {
  return `${productId}::${variantId ?? "default"}`;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  isHydrated: boolean;
  itemCount: number;
  subtotal: number;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string | null) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setItems(parsed as CartItem[]);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota errors
    }
  }, [items, isHydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const toggleCart = useCallback(() => setIsOpen((prev) => !prev), []);

  const addItem = useCallback((incoming: Omit<CartItem, "quantity">, quantity = 1) => {
    const safeQty = Math.max(1, Math.floor(quantity));
    const targetKey = getCartLineKey(incoming.productId, incoming.variantId);
    setItems((prev) => {
      const existing = prev.find(
        (i) => getCartLineKey(i.productId, i.variantId) === targetKey
      );
      if (existing) {
        const nextQty = Math.min(incoming.maxStock, existing.quantity + safeQty);
        return prev.map((i) =>
          getCartLineKey(i.productId, i.variantId) === targetKey
            ? { ...i, ...incoming, quantity: nextQty }
            : i
        );
      }
      return [...prev, { ...incoming, quantity: Math.min(incoming.maxStock, safeQty) }];
    });
  }, []);

  const updateQuantity = useCallback(
    (productId: string, quantity: number, variantId?: string | null) => {
      const targetKey = getCartLineKey(productId, variantId);
      setItems((prev) => {
        if (quantity <= 0) {
          return prev.filter((i) => getCartLineKey(i.productId, i.variantId) !== targetKey);
        }
        return prev.map((i) =>
          getCartLineKey(i.productId, i.variantId) === targetKey
            ? { ...i, quantity: Math.min(i.maxStock, Math.floor(quantity)) }
            : i
        );
      });
    },
    []
  );

  const removeItem = useCallback((productId: string, variantId?: string | null) => {
    const targetKey = getCartLineKey(productId, variantId);
    setItems((prev) =>
      prev.filter((i) => getCartLineKey(i.productId, i.variantId) !== targetKey)
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 1000) / 1000,
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isOpen,
      isHydrated,
      itemCount,
      subtotal,
      openCart,
      closeCart,
      toggleCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      isOpen,
      isHydrated,
      itemCount,
      subtotal,
      openCart,
      closeCart,
      toggleCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside a CartProvider");
  }
  return ctx;
}
