import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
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

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // only this user's orders are ever queried
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: true, payment: true },
  });

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">My orders</h1>

      {orders.length === 0 ? (
        <div className="mt-6 rounded-lg border border-gray-200 bg-white p-8 text-center">
          <p className="text-gray-600">You have no orders yet.</p>
          <Link
            href="/"
            className="mt-4 inline-block rounded bg-black px-4 py-2 text-white hover:bg-gray-800"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((order) => (
            <li
              key={order.id}
              className="rounded-lg border border-gray-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-gray-500">Order ID</p>
                  <p className="font-mono text-sm">{order.id}</p>
                </div>
                <div className="text-sm text-gray-600">
                  {order.createdAt.toLocaleString("en-US")}
                </div>
              </div>

              <ul className="mt-3 divide-y divide-gray-100 text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between py-1">
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span>
                      {formatMoney(
                        item.unitPriceCents * item.quantity,
                        order.currency,
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500">Order:</span>
                  <Badge status={order.status} />
                  <span className="text-gray-500">Payment:</span>
                  <Badge status={order.payment?.status ?? "PENDING"} />
                </div>
                <div className="font-semibold">
                  {formatMoney(order.totalCents, order.currency)}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}