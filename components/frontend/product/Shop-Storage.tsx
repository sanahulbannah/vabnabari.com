"use client";

import { useSyncExternalStore } from "react";

export type CartItem = {
  productId: string;
  variantId: string;
  name: string;
  variantName: string;
  price: number;
  image?: string;
  quantity: number;
};

const EVENT = "shop-storage";

function read<T>(key: string): T[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function addToCart(item: Omit<CartItem, "qty">) {
  const cart = read<CartItem>("cart");
  const exists = cart.some((c) => c.variantId === item.variantId);
  const next = exists
    ? cart.map((c) => (c.variantId === item.variantId ? { ...c, qty: c.quantity + 1 } : c))
    : [...cart, { ...item, qty: 1 }];
  return write("cart", next);
}

export function useWishlist(productId: string) {
  const wished = useSyncExternalStore(
    subscribe,
    () => read<string>("wishlist").includes(productId),
    () => false,
  );

  const toggle = () => {
    const list = read<string>("wishlist");
    write("wishlist", wished ? list.filter((id) => id !== productId) : [...list, productId]);
  };

  return [wished, toggle] as const;
}