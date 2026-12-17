import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import Header from "@/components/Header";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "Abyssinia Mini Shop",
    template: "%s | Abyssinia Mini Shop",
  },
  description: "Abyssinia Mini Shop: mini e-commerce demo with Stripe Checkout (test mode)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <CartProvider>
          <Header />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
            {children}
          </main>
          <footer className="border-t border-slate-200 bg-white">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row">
              <p>
                © {new Date().getFullYear()} Abyssinia Mini Shop. Demo store, Stripe
                test mode.
              </p>
              <nav className="flex gap-4">
                <Link href="/" className="hover:text-slate-900">
                  Products
                </Link>
                <Link href="/cart" className="hover:text-slate-900">
                  Cart
                </Link>
              </nav>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}