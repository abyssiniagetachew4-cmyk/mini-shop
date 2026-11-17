import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import ClearCart from "@/components/ClearCart";

export const dynamic = "force-dynamic";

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
  });
  if (!order) redirect("/orders");

  const paid = order.status === "PAID";

  return (
    <div className="mx-auto max-w-lg rounded-lg border border-gray-200 bg-white p-8 text-center">
      {paid ? (
        <>
          <h1 className="text-2xl font-bold text-green-700">Payment confirmed</h1>
          <p className="mt-2 text-gray-600">
            Thank you! Order <span className="font-mono text-sm">{order.id}</span> for{" "}
            {formatMoney(order.totalCents)} is paid.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold">Processing your payment</h1>
          <p className="mt-2 text-gray-600">
            We are waiting for confirmation from Stripe. Your order is currently{" "}
            <strong>{order.status}</strong>. This usually takes a few seconds, so
            refresh this page shortly.
          </p>
        </>
      )}
      <ClearCart />
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/orders" className="rounded bg-black px-4 py-2 text-white hover:bg-gray-800">
          View my orders
        </Link>
        <Link href="/" className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-100">
          Keep shopping
        </Link>
      </div>
    </div>
  );
}