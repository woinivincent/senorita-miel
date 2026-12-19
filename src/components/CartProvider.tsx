'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Product } from '@/data/site';

export type CartLine = { key: string; product: Product; size?: string; qty: number };

type Cart = {
  lines: CartLine[];
  count: number;
  total: number | null; // null if any product still has no price
  ready: boolean; // true once the saved cart has been read from the browser
  add: (id: string, size?: string) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<Cart | null>(null);
const STORAGE_KEY = 'senorita-miel-cart';

type Stored = Record<string, number>; // "id|size" -> qty

// Keeps only lines that can still be bought: the product exists, isn't sold out,
// the size is one it has (or none if it has no sizes) and the quantity is a positive number.
function sanitize(raw: unknown, products: Product[]): Stored {
  const out: Stored = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, qty] of Object.entries(raw as Record<string, unknown>)) {
    const [id, size = ''] = key.split('|');
    const p = products.find((x) => x.id === id);
    const n = Math.floor(Number(qty));
    if (!p || p.soldOut || !(n > 0)) continue;
    if (p.sizes ? !p.sizes.includes(size) : size !== '') continue;
    out[key] = Math.min(n, 20);
  }
  return out;
}

// `products` is the current list from the admin panel (passed down by the root layout).
export function CartProvider({ products, children }: { products: Product[]; children: ReactNode }) {
  const [items, setItems] = useState<Stored>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      // Merge so nothing added before this ran is lost.
      if (raw) setItems((it) => ({ ...sanitize(JSON.parse(raw), products), ...it }));
    } catch {
      /* storage blocked or corrupt: start with an empty cart */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    // Don't save until the saved cart has been read, or it would be overwritten with an empty one.
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* ignore */ }
  }, [items, ready]);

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
      ready,
      add: (id, size) => setItems((it) => { const k = `${id}|${size ?? ''}`; return { ...it, [k]: Math.min(20, (it[k] || 0) + 1) }; }),
      remove: (key) => setItems((it) => { const n = { ...it }; n[key] = (n[key] || 0) - 1; if (n[key] <= 0) delete n[key]; return n; }),
      clear: () => setItems({}),
    };
  }, [items, ready, products]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error('useCart must be used inside <CartProvider>');
  return c;
}
