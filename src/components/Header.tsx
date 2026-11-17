"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/components/CartProvider";

type User = { id: string; email: string; name: string; role: "USER" | "ADMIN" };

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { count, ready } = useCart();
  const [user, setUser] = useState<User | null>(null);

  // re-check who is logged in whenever the page changes
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setUser(d.user ?? null);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="border-b border-gray-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-gray-900">
          Mini Shop
        </Link>
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700">
          <Link href="/" className="hover:text-black">
            Products
          </Link>
          <Link href="/cart" className="hover:text-black">
            Cart{ready && count > 0 ? ` (${count})` : ""}
          </Link>
          {user ? (
            <>
              <Link href="/orders" className="hover:text-black">
                Orders
              </Link>
              {user.role === "ADMIN" && (
                <Link href="/admin" className="hover:text-black">
                  Admin
                </Link>
              )}
              <span className="hidden text-gray-500 sm:inline">{user.name}</span>
              <button
                onClick={logout}
                className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-100"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-black">
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded bg-black px-3 py-1 text-white hover:bg-gray-800"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}