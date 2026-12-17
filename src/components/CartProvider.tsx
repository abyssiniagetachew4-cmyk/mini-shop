"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type CartItem = {
  productId: string;
  name: string;
  priceCents: number;
  imageUrl: string;
  quantity: number;
  stock: number; // max the customer can buy (from the catalog)
};

type NewItem = Omit<CartItem, "quantity">;

type CartContextValue = {
  items: CartItem[];
  ready: boolean;
  count: number;
  totalCents: number;
  add: (item: NewItem, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "mini-shop-cart";
const MAX_QTY = 99;

function limitOf(stock: number) {
  return Math.max(0, Math.min(MAX_QTY, stock));
}

// accepts carts saved by older versions (no stock field) and drops bad data
function normalize(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  const result: CartItem[] = [];
  for (const r of raw) {
    if (
      !r ||
      typeof r.productId !== "string" ||
      typeof r.name !== "string" ||
      typeof r.priceCents !== "number" ||
      typeof r.quantity !== "number"
    ) {
      continue;
    }
    const stock = typeof r.stock === "number" ? r.stock : MAX_QTY;
    const quantity = Math.min(limitOf(stock), Math.floor(r.quantity));
    if (quantity < 1) continue;
    result.push({
      productId: r.productId,
      name: r.name,
      priceCents: r.priceCents,
      imageUrl: typeof r.imageUrl === "string" ? r.imageUrl : "",
      quantity,
      stock,
    });
  }
  return result;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  // load once on the client
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(normalize(JSON.parse(raw)));
    } catch {
      // ignore corrupted storage
    }
    setReady(true);
  }, []);

  // save on every change (after the first load)
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage full or blocked: cart still works in memory
    }
  }, [items, ready]);

  const add = useCallback((item: NewItem, quantity = 1) => {
    const max = limitOf(item.stock);
    if (max < 1) return; // sold out
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === item.productId
            ? {
                ...i,
                stock: item.stock, // refresh with the latest stock
                quantity: Math.min(max, i.quantity + quantity),
              }
            : i,
        );
      }
      return [...prev, { ...item, quantity: Math.min(max, quantity) }];
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.productId !== productId)
        : prev.map((i) =>
            i.productId === productId
              ? { ...i, quantity: Math.min(limitOf(i.stock), quantity) }
              : i,
          ),
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      ready,
      count: items.reduce((n, i) => n + i.quantity, 0),
      totalCents: items.reduce((n, i) => n + i.priceCents * i.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
    }),
    [items, ready, add, setQuantity, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}