"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatMoney } from "@/lib/format";

type Product = {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  stock: number;
  category: string;
};

type ProductsResponse = {
  products: Product[];
  categories: string[];
  page: number;
  totalPages: number;
  total: number;
};

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]["value"];

const LOW_STOCK = 5;

export default function CatalogPage() {
  const { items, add } = useCart();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<SortValue>("newest");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProductsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "6",
      sort,
    });
    if (q) params.set("q", q);
    if (category) params.set("category", category);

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
  }, [q, category, sort, page]);

  // clear the toast timer if the page is left
  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setQ(input.trim());
  }

  function clearFilters() {
    setInput("");
    setQ("");
    setCategory("");
    setPage(1);
  }

  function chooseCategory(c: string) {
    setCategory(c);
    setPage(1);
  }

  function addToCart(p: Product) {
    add({
      productId: p.id,
      name: p.name,
      priceCents: p.priceCents,
      imageUrl: p.imageUrl,
      stock: p.stock,
    });
    setJustAdded(p.id);
    setTimeout(() => setJustAdded((cur) => (cur === p.id ? null : cur)), 1200);

    setToast(`${p.name} added to your cart`);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }

  const hasFilters = q !== "" || category !== "";

  return (
    <div>
      {/* hero */}
      <section className="relative mb-10 overflow-hidden rounded-2xl bg-brand-700">
        <Image
          src="/images/hero.png"
          alt=""
          fill
          priority
          sizes="(max-width: 1152px) 100vw, 1152px"
          className="object-cover"
        />
        {/* dark gradient on the left keeps the white text readable */}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-700/95 via-brand-700/70 to-transparent" />
        <div className="relative px-6 py-12 text-white sm:px-10 sm:py-16">
          <p className="text-sm font-medium uppercase tracking-wider text-brand-100">
            Tech for your desk
          </p>
          <h1 className="mt-2 max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">
            Gear you will actually enjoy using
          </h1>
          <p className="mt-3 max-w-md text-brand-100">
            Headphones, keyboards, monitors and more. Secure checkout powered by
            Stripe.
          </p>
          <Link
            href="#products"
            className="mt-6 inline-flex items-center rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50"
          >
            Shop now
          </Link>
        </div>
      </section>

      <div
        id="products"
        className="mb-6 flex scroll-mt-24 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <h2 className="text-2xl font-bold tracking-tight">Products</h2>
        <div className="flex flex-col gap-2 sm:flex-row">
          <form onSubmit={submitSearch} className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none sm:w-64"
            />
            <button className="btn-primary">Search</button>
          </form>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as SortValue);
              setPage(1);
            }}
            aria-label="Sort products"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {data && data.categories.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {["", ...data.categories].map((c) => (
            <button
              key={c || "all"}
              onClick={() => chooseCategory(c)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                category === c
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-slate-300 bg-white text-slate-600 hover:border-brand-500 hover:text-brand-700"
              }`}
            >
              {c || "All"}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {loading && !data && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-96 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      )}

      {data && data.products.length === 0 && !loading && (
        <div className="card p-10 text-center text-slate-500">
          <p>
            No products found
            {q ? ` for "${q}"` : ""}
            {category ? ` in ${category}` : ""}.
          </p>
          {hasFilters && (
            <button onClick={clearFilters} className="btn-secondary mt-4">
              Clear filters
            </button>
          )}
        </div>
      )}

      {data && data.products.length > 0 && (
        <div
          className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${loading ? "opacity-60" : ""}`}
        >
          {data.products.map((p) => {
            const inCart = items.find((i) => i.productId === p.id)?.quantity ?? 0;
            const soldOut = p.stock <= 0;
            const maxedOut = !soldOut && inCart >= p.stock;
            const lowStock = !soldOut && p.stock <= LOW_STOCK;

            return (
              <article
                key={p.id}
                className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative h-52 w-full overflow-hidden bg-slate-100">
                  <Image
                    src={p.imageUrl}
                    alt={p.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className={`object-cover transition duration-300 group-hover:scale-105 ${
                      soldOut ? "grayscale" : ""
                    }`}
                  />
                                    <Link
                    href={`/products/${p.id}`}
                    aria-label={`View ${p.name}`}
                    className="absolute inset-0"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
                    {p.category}
                  </span>
                  {soldOut && (
                    <span className="absolute right-3 top-3 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                      Out of stock
                    </span>
                  )}
                  {lowStock && (
                    <span className="absolute right-3 top-3 rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                      Only {p.stock} left
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                                    <h3 className="font-semibold text-slate-900">
                    <Link href={`/products/${p.id}`} className="hover:text-brand-600">
                      {p.name}
                    </Link>
                  </h3>
                  <p className="mt-1 line-clamp-2 flex-1 text-sm text-slate-600">
                    {p.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-xl font-bold text-slate-900">
                      {formatMoney(p.priceCents)}
                    </span>
                    <button
                      onClick={() => addToCart(p)}
                      disabled={soldOut || maxedOut}
                      className="btn-primary"
                    >
                      {soldOut
                        ? "Sold out"
                        : maxedOut
                          ? "Max in cart"
                          : justAdded === p.id
                            ? "Added ✓"
                            : "Add to cart"}
                    </button>
                  </div>
                  {inCart > 0 && (
                    <p className="mt-2 text-xs text-slate-500">
                      {inCart} in your cart
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-4 text-sm">
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
            className="btn-secondary"
          >
            Previous
          </button>
          <span className="text-slate-600">
            Page {data.page} of {data.totalPages}
          </span>
          <button
            disabled={page >= data.totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
            className="btn-secondary"
          >
            Next
          </button>
        </div>
      )}

      {/* toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-4 rounded-xl bg-slate-900 px-5 py-3 text-sm text-white shadow-lg"
        >
          <span>{toast}</span>
          <Link href="/cart" className="font-semibold text-brand-100 hover:underline">
            View cart
          </Link>
        </div>
      )}
    </div>
  );
}