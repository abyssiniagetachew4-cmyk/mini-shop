import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "My orders" };

const statusStyles: Record<string, string> = {
  PAID: "bg-green-100 text-green-800",
  SUCCEEDED: "bg-green-100 text-green-800",
  PENDING: "bg-amber-100 text-amber-800",
  FAILED: "bg-red-100 text-red-800",
  CANCELLED: "bg-slate-200 text-slate-700",
  EXPIRED: "bg-slate-200 text-slate-700",
};

const statusLabels: Record<string, string> = {
  PAID: "Paid",
  SUCCEEDED: "Succeeded",
  PENDING: "Pending",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

function Badge({ status }: { status: string }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        statusStyles[status] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {statusLabels[status] ?? status}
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
      <h1 className="text-2xl font-bold tracking-tight">My orders</h1>
      <p className="mt-1 text-sm text-slate-500">
        {orders.length === 0
          ? "Your orders will appear here."
          : `${orders.length} order${orders.length === 1 ? "" : "s"}`}
      </p>

      {orders.length === 0 ? (
        <div className="card mt-6 p-10 text-center">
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
              <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
              <path d="M3 8l9 5 9-5M12 13v8" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-semibold">No orders yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            When you buy something, you can track it here.
          </p>
          <Link href="/" className="btn-primary mt-6">
            Browse products
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((order) => {
            const paymentStatus = order.payment?.status ?? "PENDING";
            // show the payment badge only when it adds information
            const showPayment =
              (order.status === "PAID" ? "SUCCEEDED" : order.status) !== paymentStatus;

            return (
              <li key={order.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">Order</p>
                    <p className="font-mono text-sm text-slate-700">{order.id}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {order.createdAt.toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge status={order.status} />
                    {showPayment && <Badge status={paymentStatus} />}
                  </div>
                </div>

                <ul className="mt-4 divide-y divide-slate-100 text-sm">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-4 py-2">
                      <span className="text-slate-700">
                        {item.name}{" "}
                        <span className="text-slate-400">× {item.quantity}</span>
                      </span>
                      <span className="font-medium">
                        {formatMoney(
                          item.unitPriceCents * item.quantity,
                          order.currency,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
                  <span className="text-sm text-slate-500">Total</span>
                  <span className="text-lg font-bold">
                    {formatMoney(order.totalCents, order.currency)}
                  </span>
                </div>

                {(order.status === "FAILED" || order.status === "EXPIRED") && (
                  <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                    This payment was not completed and you were not charged. You can
                    add the items to your cart again and check out.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}