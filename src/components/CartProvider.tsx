'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { products, type Product } from '@/data/site';

export type CartLine = { key: string; product: Product; size?: string; qty: number };

type Cart = {
  lines: CartLine[];
  count: number;
  total: number | null; // null if any product still has no price
  add: (id: string, size?: string) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<Cart | null>(null);
const STORAGE_KEY = 'senorita-miel-cart';

type Stored = Record<string, number>; // "id|size" -> qty

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Stored>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* storage blocked: the cart just doesn't persist */
    }
  }, []);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* ignore */ }
  }, [items]);

  const value = useMemo<Cart>(() => {
    const lines: CartLine[] = Object.entries(items).flatMap(([key, qty]) => {
      const [id, size] = key.split('|');
      const product = products.find((p) => p.id === id);
      return product && qty > 0 ? [{ key, product, size: size || undefined, qty }] : [];
    });
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const total = lines.some((l) => l.product.price == null)
      ? null
      : lines.reduce((s, l) => s + (l.product.price ?? 0) * l.qty, 0);
    return {
      lines,
      count,
      total,
      add: (id, size) => setItems((it) => { const k = `${id}|${size ?? ''}`; return { ...it, [k]: (it[k] || 0) + 1 }; }),
      remove: (key) => setItems((it) => { const n = { ...it }; n[key] = (n[key] || 0) - 1; if (n[key] <= 0) delete n[key]; return n; }),
      clear: () => setItems({}),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error('useCart must be used inside <CartProvider>');
  return c;
}
