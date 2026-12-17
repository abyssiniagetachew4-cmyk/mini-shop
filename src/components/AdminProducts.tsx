"use client";

import Image from "next/image";
import { useState } from "react";
import { formatMoney } from "@/lib/format";

export type AdminProduct = {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  stock: number;
  category: string;
  active: boolean;
};

type FormState = {
  name: string;
  description: string;
  category: string;
  imageUrl: string;
  price: string; // dollars, converted to cents on save
  stock: string;
  active: boolean;
};

const emptyForm: FormState = {
  name: "",
  description: "",
  category: "",
  imageUrl: "/images/products/",
  price: "",
  stock: "10",
  active: true,
};

function toForm(p: AdminProduct): FormState {
  return {
    name: p.name,
    description: p.description,
    category: p.category,
    imageUrl: p.imageUrl,
    price: (p.priceCents / 100).toFixed(2),
    stock: String(p.stock),
    active: p.active,
  };
}

function parsePrice(v: string): number | null {
  const n = Number(v.replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none";

export default function AdminProducts({ initial }: { initial: AdminProduct[] }) {
  const [products, setProducts] = useState<AdminProduct[]>(initial);
  const [editing, setEditing] = useState<string | null>(null); // "new" or a product id
  const [form, setForm] = useState<FormState>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function field<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function load() {
    const res = await fetch("/api/admin/products");
    if (res.ok) {
      const d = await res.json();
      setProducts(d.products);
    }
  }

  function startNew() {
    setError(null);
    setMessage(null);
    setForm(emptyForm);
    setEditing("new");
  }

  function startEdit(p: AdminProduct) {
    setError(null);
    setMessage(null);
    setForm(toForm(p));
    setEditing(p.id);
  }

  async function patch(id: string, body: Record<string, unknown>, okMessage: string) {
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.details?.[0]?.message ?? data.error ?? "Could not update");
      return false;
    }
    await load();
    setMessage(okMessage);
    return true;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const priceCents = parsePrice(form.price);
    if (priceCents === null) {
      setError("Enter a valid price, for example 49.99");
      return;
    }
    const stock = Number(form.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a whole number, 0 or more");
      return;
    }

    const body = {
      name: form.name,
      description: form.description,
      category: form.category,
      imageUrl: form.imageUrl,
      priceCents,
      stock,
      active: form.active,
    };

    setBusy(true);
    if (editing === "new") {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.details?.[0]?.message ?? data.error ?? "Could not save");
        setBusy(false);
        return;
      }
      await load();
      setMessage("Product created");
      setEditing(null);
    } else if (editing) {
      const ok = await patch(editing, body, "Product updated");
      if (ok) setEditing(null);
    }
    setBusy(false);
  }

  async function remove(p: AdminProduct) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Could not delete");
      return;
    }
    await load();
    setMessage(
      data.deactivated
        ? "This product appears in past orders, so it was hidden instead of deleted."
        : "Product deleted",
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {products.length} product{products.length === 1 ? "" : "s"}
        </p>
        {editing === null && (
          <button onClick={startNew} className="btn-primary">
            Add product
          </button>
        )}
      </div>

      {message && (
        <p
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
        >
          {message}
        </p>
      )}
      {error && editing === null && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {editing !== null && (
        <form onSubmit={save} className="card space-y-4 p-6">
          <h2 className="text-lg font-semibold">
            {editing === "new" ? "Add product" : "Edit product"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-name" className="mb-1 block text-sm font-medium text-slate-700">
                Name
              </label>
              <input
                id="p-name"
                required
                value={form.name}
                onChange={(e) => field("name", e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="p-category" className="mb-1 block text-sm font-medium text-slate-700">
                Category
              </label>
              <input
                id="p-category"
                required
                value={form.category}
                onChange={(e) => field("category", e.target.value)}
                placeholder="Audio, Peripherals, Displays..."
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="p-price" className="mb-1 block text-sm font-medium text-slate-700">
                Price (USD)
              </label>
              <input
                id="p-price"
                required
                inputMode="decimal"
                value={form.price}
                onChange={(e) => field("price", e.target.value)}
                placeholder="49.99"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="p-stock" className="mb-1 block text-sm font-medium text-slate-700">
                Stock
              </label>
              <input
                id="p-stock"
                required
                type="number"
                min={0}
                step={1}
                value={form.stock}
                onChange={(e) => field("stock", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="p-image" className="mb-1 block text-sm font-medium text-slate-700">
              Image path or https link
            </label>
            <input
              id="p-image"
              required
              value={form.imageUrl}
              onChange={(e) => field("imageUrl", e.target.value)}
              placeholder="/images/products/keyboard.png"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-slate-500">
              Put the file in <code>public/images/products/</code> and use the path
              above. External https images also need their host allowed in{" "}
              <code>next.config.ts</code>.
            </p>
          </div>

          <div>
            <label htmlFor="p-desc" className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="p-desc"
              required
              rows={4}
              value={form.description}
              onChange={(e) => field("description", e.target.value)}
              className={inputClass}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => field("active", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Visible in the shop
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button disabled={busy} className="btn-primary">
              {busy ? "Saving..." : "Save product"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setEditing(null);
                setError(null);
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.id} className={p.active ? "" : "bg-slate-50 text-slate-500"}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded bg-slate-100">
                      <Image
                        src={p.imageUrl}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <span className="font-medium text-slate-900">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3">{p.category}</td>
                <td className="px-4 py-3">{formatMoney(p.priceCents)}</td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min={0}
                    aria-label={`Stock for ${p.name}`}
                    defaultValue={p.stock}
                    key={`${p.id}-${p.stock}`}
                    onBlur={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isInteger(n) && n >= 0 && n !== p.stock) {
                        patch(p.id, { stock: n }, "Stock updated");
                      } else {
                        e.target.value = String(p.stock);
                      }
                    }}
                    className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                      p.active
                        ? "bg-green-100 text-green-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {p.active ? "Visible" : "Hidden"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-sm font-medium">
                    <button
                      onClick={() => startEdit(p)}
                      className="text-brand-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() =>
                        patch(
                          p.id,
                          { active: !p.active },
                          p.active ? "Product hidden" : "Product visible again",
                        )
                      }
                      className="text-slate-600 hover:underline"
                    >
                      {p.active ? "Hide" : "Show"}
                    </button>
                    <button
                      onClick={() => remove(p)}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No products yet. Click &quot;Add product&quot; to create one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-slate-500">
        Stock is the amount available to buy right now. Items reserved by checkouts
        that are still open are already taken out of this number.
      </p>
    </div>
  );
}