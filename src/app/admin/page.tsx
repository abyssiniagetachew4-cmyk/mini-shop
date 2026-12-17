import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-guard";
import { getAdminStats } from "@/lib/adminStats";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin dashboard" };

const LOW_STOCK = 5;

const statusStyles: Record<string, string> = {
  PAID: "bg-green-100 text-green-800",
  SUCCEEDED: "bg-green-100 text-green-800",
  PENDING: "bg-amber-100 text-amber-800",
  FAILED: "bg-red-100 text-red-800",
  CANCELLED: "bg-slate-200 text-slate-700",
  EXPIRED: "bg-slate-200 text-slate-700",
};

function Badge({ status }: { status: string }) {
  return (
    <span
      className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
        statusStyles[status] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}

export default async function AdminDashboardPage() {
  await requireAdminPage();

  const [stats, productCount, lowStock] = await Promise.all([
    getAdminStats(),
    prisma.product.count({ where: { active: true } }),
    prisma.product.findMany({
      where: { active: true, stock: { lte: LOW_STOCK } },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
      take: 8,
      select: { id: true, name: true, stock: true },
    }),
  ]);

  const cards = [
    { label: "Total orders", value: String(stats.totalOrders) },
    { label: "Successful revenue", value: formatMoney(stats.revenueCents) },
    { label: "Successful payments", value: String(stats.successfulPayments) },
    { label: "Active products", value: String(productCount) },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <p className="text-sm text-slate-500">{c.label}</p>
            <p className="mt-1 text-2xl font-bold tracking-tight">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="card p-5">
          <h2 className="font-semibold">Orders by status</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {Object.entries(stats.orderStatusCounts).length === 0 && (
              <li className="text-slate-500">No orders yet.</li>
            )}
            {Object.entries(stats.orderStatusCounts).map(([status, n]) => (
              <li key={status} className="flex items-center justify-between">
                <Badge status={status} />
                <span className="font-medium">{n}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Payments by status</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {Object.entries(stats.paymentStatusCounts).length === 0 && (
              <li className="text-slate-500">No payments yet.</li>
            )}
            {Object.entries(stats.paymentStatusCounts).map(([status, n]) => (
              <li key={status} className="flex items-center justify-between">
                <Badge status={status} />
                <span className="font-medium">{n}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Low stock</h2>
            <Link
              href="/admin/products"
              className="text-sm font-medium text-brand-600 hover:underline"
            >
              Manage
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              All products have more than {LOW_STOCK} in stock.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2">
                  <span className="truncate text-slate-700">{p.name}</span>
                  <span
                    className={`shrink-0 rounded-full px-3 py-0.5 text-xs font-semibold ${
                      p.stock === 0
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card p-5">
        <h2 className="font-semibold">Recent purchases</h2>
        {stats.recentPurchases.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No orders yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-180 text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Order</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Order status</th>
                  <th className="py-2">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentPurchases.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                      {o.id}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-800">{o.customerName}</p>
                      <p className="text-xs text-slate-500">{o.customer}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {o.createdAt.toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="py-3 pr-4 font-medium">
                      {formatMoney(o.totalCents, o.currency)}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge status={o.orderStatus} />
                    </td>
                    <td className="py-3">
                      <Badge status={o.paymentStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}