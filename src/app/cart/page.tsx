"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatMoney } from "@/lib/format";

export default function CartPage() {
  const router = useRouter();
  const { items, ready, totalCents, setQuantity, remove } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkout() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // only IDs and quantities: the server decides the prices
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
        }),
      });
      if (res.status === 401) {
        router.push("/login?next=/cart");
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.error ?? "Could not start checkout");
      }
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    }
  }

  if (!ready) {
    return <div className="h-40 animate-pulse rounded-lg bg-gray-200" />;
  }

  if (items.length === 0) {
    return (
      <div className="rounded border border-gray-200 bg-white p-10 text-center">
        <h1 className="text-xl font-bold">Your cart is empty</h1>
        <Link
          href="/"
          className="mt-4 inline-block rounded bg-black px-4 py-2 text-white hover:bg-gray-800"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Your cart</h1>
      <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
        {items.map((i) => (
          <li key={i.productId} className="flex items-center gap-4 p-4">
            <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded bg-gray-100">
              <Image
                src={i.imageUrl}
                alt={i.name}
                fill
                sizes="96px"
                className="object-cover"
              />
            </div>
            <div className="flex-1">
              <p className="font-medium">{i.name}</p>
              <p className="text-sm text-gray-500">{formatMoney(i.priceCents)} each</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                aria-label="Decrease quantity"
                onClick={() => setQuantity(i.productId, i.quantity - 1)}
                className="h-8 w-8 rounded border border-gray-300 hover:bg-gray-100"
              >
                −
              </button>
              <span className="w-8 text-center">{i.quantity}</span>
              <button
                aria-label="Increase quantity"
                onClick={() => setQuantity(i.productId, i.quantity + 1)}
                className="h-8 w-8 rounded border border-gray-300 hover:bg-gray-100"
              >
                +
              </button>
            </div>
            <p className="w-24 text-right font-medium">
              {formatMoney(i.priceCents * i.quantity)}
            </p>
            <button
              onClick={() => remove(i.productId)}
              className="text-sm text-red-600 hover:underline"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-col items-end gap-3">
        <p className="text-xl font-bold">Total: {formatMoney(totalCents)}</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          onClick={checkout}
          disabled={busy}
          className="rounded bg-black px-6 py-3 text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {busy ? "Redirecting..." : "Checkout with Stripe"}
        </button>
        <p className="text-xs text-gray-500">
          Final prices are confirmed on the server at checkout.
        </p>
      </div>
    </div>
  );
}