"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatMoney } from "@/lib/format";

type Product = {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
};

type ProductsResponse = {
  products: Product[];
  page: number;
  totalPages: number;
  total: number;
};

export default function CatalogPage() {
  const { add } = useCart();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProductsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ page: String(page), pageSize: "6" });
    if (q) params.set("q", q);

    fetch(`/api/products?${params}`, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error("Could not load products");
        return r.json();
      })
      .then((d: ProductsResponse) => setData(d))
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [q, page]);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setQ(input.trim());
  }

  function addToCart(p: Product) {
    add({
      productId: p.id,
      name: p.name,
      priceCents: p.priceCents,
      imageUrl: p.imageUrl,
    });
    setJustAdded(p.id);
    setTimeout(() => setJustAdded((cur) => (cur === p.id ? null : cur)), 1200);
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <form onSubmit={submitSearch} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search products..."
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm sm:w-64"
          />
          <button className="rounded bg-black px-4 py-2 text-sm text-white hover:bg-gray-800">
            Search
          </button>
        </form>
      </div>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {loading && !data && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-lg bg-gray-200" />
          ))}
        </div>
      )}

      {data && data.products.length === 0 && !loading && (
        <p className="rounded border border-gray-200 bg-white p-8 text-center text-gray-500">
          No products match &quot;{q}&quot;.
        </p>
      )}

      {data && data.products.length > 0 && (
        <div
          className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${loading ? "opacity-60" : ""}`}
        >
          {data.products.map((p) => (
            <article
              key={p.id}
              className="flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white"
            >
              <div className="relative h-48 w-full bg-gray-100">
                <Image
                  src={p.imageUrl}
                  alt={p.name}
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h2 className="font-semibold">{p.name}</h2>
                <p className="mt-1 flex-1 text-sm text-gray-600">{p.description}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-lg font-bold">
                    {formatMoney(p.priceCents)}
                  </span>
                  <button
                    onClick={() => addToCart(p)}
                    className="rounded bg-black px-4 py-2 text-sm text-white hover:bg-gray-800"
                  >
                    {justAdded === p.id ? "Added ✓" : "Add to cart"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4 text-sm">
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
            className="rounded border border-gray-300 px-4 py-2 disabled:opacity-40"
          >
            Previous
          </button>
          <span>
            Page {data.page} of {data.totalPages}
          </span>
          <button
            disabled={page >= data.totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
            className="rounded border border-gray-300 px-4 py-2 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}