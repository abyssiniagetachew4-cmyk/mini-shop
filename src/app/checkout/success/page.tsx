import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import ClearCart from "@/components/ClearCart";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export const metadata = { title: "Order confirmation" };

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string }>;
}) {
  const { order_id } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!order_id) redirect("/orders");

  // only the owner can see the order
  const order = await prisma.order.findFirst({
    where: { id: order_id, userId: user.id },
    include: { items: true },
  });
  if (!order) redirect("/orders");

  const paid = order.status === "PAID";
  const pending = order.status === "PENDING";
  const failed = !paid && !pending; // FAILED, EXPIRED or CANCELLED

  return (
    <div className="mx-auto max-w-xl">
      <div className="card p-8 text-center">
        {paid && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight">
              Payment confirmed
            </h1>
            <p className="mt-2 text-slate-600">
              Thank you for your order! A receipt was sent to your email by Stripe.
            </p>
          </>
        )}

        {pending && (
          <>
            <AutoRefresh />
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
              <span className="h-7 w-7 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight">
              Processing your payment
            </h1>
            <p className="mt-2 text-slate-600">
              We are waiting for confirmation from Stripe. This page updates by
              itself, usually within a few seconds.
            </p>
          </>
        )}

        {failed && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
                className="h-7 w-7"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight">
              Payment was not completed
            </h1>
            <p className="mt-2 text-slate-600">
              Your order is marked <strong>{order.status}</strong> and you have not
              been charged. Your cart is still saved, so you can try again.
            </p>
          </>
        )}

        {/* the customer did pay on Stripe's page, so the cart can be emptied */}
        {!failed && <ClearCart />}

        {/* order summary */}
        <div className="mt-8 border-t border-slate-200 pt-6 text-left">
          <p className="text-xs text-slate-500">
            Order <span className="font-mono">{order.id}</span>
          </p>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {order.items.map((it) => (
              <li key={it.id} className="flex justify-between gap-4 py-2">
                <span className="text-slate-700">
                  {it.name}{" "}
                  <span className="text-slate-400">× {it.quantity}</span>
                </span>
                <span className="font-medium">
                  {formatMoney(it.unitPriceCents * it.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-base font-bold">
            <span>Total</span>
            <span>{formatMoney(order.totalCents)}</span>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {failed ? (
            <Link href="/cart" className="btn-primary">
              Back to cart
            </Link>
          ) : (
            <Link href="/orders" className="btn-primary">
              View my orders
            </Link>
          )}
          <Link href="/" className="btn-secondary">
            Keep shopping
          </Link>
        </div>
      </div>
    </div>
  );
}