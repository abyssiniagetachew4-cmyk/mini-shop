import Link from "next/link";

export default function CancelPage() {
  return (
    <div className="mx-auto max-w-lg rounded-lg border border-gray-200 bg-white p-8 text-center">
      <h1 className="text-2xl font-bold">Payment cancelled</h1>
      <p className="mt-2 text-gray-600">
        No payment was taken. Your cart is still saved, so you can try again
        whenever you like.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/cart" className="rounded bg-black px-4 py-2 text-white hover:bg-gray-800">
          Back to cart
        </Link>
        <Link href="/orders" className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-100">
          My orders
        </Link>
      </div>
    </div>
  );
}