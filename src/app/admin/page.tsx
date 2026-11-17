import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAdminStats } from "@/lib/adminStats";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

const statusStyles: Record<string, string> = {
  PAID: "bg-green-100 text-green-800",
  SUCCEEDED: "bg-green-100 text-green-800",
  PENDING: "bg-yellow-100 text-yellow-800",
  FAILED: "bg-red-100 text-red-800",
  CANCELLED: "bg-gray-200 text-gray-700",
  EXPIRED: "bg-gray-200 text-gray-700",
};

function Badge({ status }: { status: string }) {
  return (
    <span
      className={`rounded px-2 py-0.5 text-xs font-semibold ${
        statusStyles[status] ?? "bg-gray-100 text-gray-700"
      }`}
    >
      {status}
    </span>
  );
}

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-lg rounded-lg border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-bold text-red-700">Access denied</h1>
        <p className="mt-2 text-gray-600">
          This page is for administrators only.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded bg-black px-4 py-2 text-white hover:bg-gray-800"
        >
          Back to shop
        </Link>
      </div>
    );
  }

  const stats = await getAdminStats();

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold">Admin dashboard</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-500">Total orders</p>
          <p className="mt-1 text-2xl font-bold">{stats.totalOrders}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-500">Successful revenue</p>
          <p className="mt-1 text-2xl font-bold">
            {formatMoney(stats.revenueCents)}
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-500">Successful payments</p>
          <p className="mt-1 text-2xl font-bold">{stats.successfulPayments}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="font-semibold">Orders by status</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {Object.entries(stats.orderStatusCounts).map(([status, n]) => (
              <li key={status} className="flex items-center justify-between">
                <Badge status={status} />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="font-semibold">Payments by status</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {Object.entries(stats.paymentStatusCounts).map(([status, n]) => (
              <li key={status} className="flex items-center justify-between">
                <Badge status={status} />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="font-semibold">Recent purchases</h2>
        {stats.recentPurchases.length === 0 ? (
          <p className="mt-2 text-sm text-gray-600">No orders yet.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500">
                <tr>
                  <th className="py-2 pr-4">Order</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Order status</th>
                  <th className="py-2">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stats.recentPurchases.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2 pr-4 font-mono text-xs">{o.id}</td>
                    <td className="py-2 pr-4">{o.customer}</td>
                    <td className="py-2 pr-4">
                      {o.createdAt.toLocaleString("en-US")}
                    </td>
                    <td className="py-2 pr-4">
                      {formatMoney(o.totalCents, o.currency)}
                    </td>
                    <td className="py-2 pr-4">
                      <Badge status={o.orderStatus} />
                    </td>
                    <td className="py-2">
                      <Badge status={o.paymentStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}