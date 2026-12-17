"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";

type Props = {
  product: {
    id: string;
    name: string;
    priceCents: number;
    imageUrl: string;
    stock: number;
  };
};

export default function AddToCart({ product }: Props) {
  const { items, add } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const inCart = items.find((i) => i.productId === product.id)?.quantity ?? 0;
  const available = Math.max(0, product.stock - inCart);
  const safeQty = Math.min(qty, Math.max(1, available));

  if (product.stock <= 0) {
    return (
      <button disabled className="btn-primary w-full py-3">
        Out of stock
      </button>
    );
  }

  if (available <= 0) {
    return (
      <div className="space-y-3">
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          You already have all {product.stock} available units in your cart.
        </p>
        <Link href="/cart" className="btn-primary w-full py-3">
          View cart
        </Link>
      </div>
    );
  }

  function handleAdd() {
    add(
      {
        productId: product.id,
        name: product.name,
        priceCents: product.priceCents,
        imageUrl: product.imageUrl,
        stock: product.stock,
      },
      safeQty,
    );
    setQty(1);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-slate-700">Quantity</span>
        <div className="flex items-center rounded-lg border border-slate-300">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQty(Math.max(1, safeQty - 1))}
            disabled={safeQty <= 1}
            className="h-10 w-10 rounded-l-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40"
          >
            −
          </button>
          <span className="w-10 text-center text-sm font-medium">{safeQty}</span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQty(Math.min(available, safeQty + 1))}
            disabled={safeQty >= available}
            className="h-10 w-10 rounded-r-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40"
          >
            +
          </button>
        </div>
        {inCart > 0 && (
          <span className="text-xs text-slate-500">{inCart} already in cart</span>
        )}
      </div>

      <button onClick={handleAdd} className="btn-primary w-full py-3">
        {added ? "Added to cart ✓" : "Add to cart"}
      </button>

      {added && (
        <Link
          href="/cart"
          className="block text-center text-sm font-medium text-brand-600 hover:underline"
        >
          View cart
        </Link>
      )}
    </div>
  );
}