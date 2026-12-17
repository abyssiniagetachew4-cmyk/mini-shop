"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatMoney } from "@/lib/format";

export default function CartPage() {
  const router = useRouter();
  const { items, ready, count, totalCents, setQuantity, remove } = useCart();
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
    return <div className="h-48 animate-pulse rounded-xl bg-slate-200" />;
  }

  if (items.length === 0) {
    return (
      <div className="card mx-auto max-w-md p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-7 w-7"
            aria-hidden="true"
          >
            <circle cx="9" cy="20" r="1.5" />
            <circle cx="18" cy="20" r="1.5" />
            <path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L21 7H6" />
          </svg>
        </div>
        <h1 className="mt-4 text-xl font-bold">Your cart is empty</h1>
        <p className="mt-1 text-sm text-slate-500">
          Looks like you have not added anything yet.
        </p>
        <Link href="/" className="btn-primary mt-6">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Your cart</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* items */}
        <ul className="card divide-y divide-slate-200 lg:col-span-2">
          {items.map((i) => {
            const atMax = i.quantity >= i.stock;
            return (
              <li key={i.productId} className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap">
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  {i.imageUrl && (
                    <Image
                      src={i.imageUrl}
                      alt={i.name}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-900">{i.name}</p>
                  <p className="text-sm text-slate-500">
                    {formatMoney(i.priceCents)} each
                  </p>
                  {i.stock <= 5 && (
                    <p className="mt-0.5 text-xs text-amber-600">
                      {atMax
                        ? `Maximum available: ${i.stock}`
                        : `Only ${i.stock} in stock`}
                    </p>
                  )}
                  <button
                    onClick={() => remove(i.productId)}
                    className="mt-1 text-xs font-medium text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>

                <div className="flex items-center gap-1 rounded-lg border border-slate-300">
                  <button
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity(i.productId, i.quantity - 1)}
                    className="h-9 w-9 rounded-l-lg text-slate-600 hover:bg-slate-100"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-medium">
                    {i.quantity}
                  </span>
                  <button
                    aria-label="Increase quantity"
                    disabled={atMax}
                    onClick={() => setQuantity(i.productId, i.quantity + 1)}
                    className="h-9 w-9 rounded-r-lg text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </div>

                <p className="w-24 text-right font-semibold text-slate-900">
                  {formatMoney(i.priceCents * i.quantity)}
                </p>
              </li>
            );
          })}
        </ul>

        {/* summary */}
        <aside className="lg:col-span-1">
          <div className="card sticky top-24 p-6">
            <h2 className="text-lg font-semibold">Order summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Items</dt>
                <dd>{count}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
                <dt>Total</dt>
                <dd>{formatMoney(totalCents)}</dd>
              </div>
            </dl>

            {error && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              onClick={checkout}
              disabled={busy}
              className="btn-primary mt-5 w-full py-3"
            >
              {busy ? "Redirecting..." : "Checkout with Stripe"}
            </button>
            <Link href="/" className="btn-secondary mt-3 w-full">
              Continue shopping
            </Link>
            <p className="mt-4 text-center text-xs text-slate-500">
              Prices and stock are confirmed on the server at checkout.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}