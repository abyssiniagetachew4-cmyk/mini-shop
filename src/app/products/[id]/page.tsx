import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/format";
import AddToCart from "@/components/AddToCart";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

async function getProduct(id: string) {
  return prisma.product.findFirst({ where: { id, active: true } });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return { title: "Product not found" };
  return { title: product.name, description: product.description };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  const related = await prisma.product.findMany({
    where: { active: true, category: product.category, id: { not: product.id } },
    orderBy: { createdAt: "desc" },
    take: 3,
  });

  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= 5;

  return (
    <div>
      <nav className="mb-6 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-slate-900">
          Products
        </Link>
        <span className="mx-2">/</span>
        <span>{product.category}</span>
        <span className="mx-2">/</span>
        <span className="text-slate-900">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="card relative aspect-[3/2] overflow-hidden bg-slate-100">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 576px"
            className={`object-cover ${soldOut ? "grayscale" : ""}`}
          />
        </div>

        <div className="flex flex-col">
          <span className="w-fit rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            {product.category}
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">{product.name}</h1>
          <p className="mt-4 text-3xl font-bold text-slate-900">
            {formatMoney(product.priceCents)}
          </p>

          <p className="mt-2 text-sm font-medium">
            {soldOut ? (
              <span className="text-red-600">Out of stock</span>
            ) : lowStock ? (
              <span className="text-amber-600">Only {product.stock} left in stock</span>
            ) : (
              <span className="text-green-600">In stock</span>
            )}
          </p>

          <p className="mt-6 leading-relaxed text-slate-600">{product.description}</p>

          <div className="mt-8 border-t border-slate-200 pt-6">
            <AddToCart
              product={{
                id: product.id,
                name: product.name,
                priceCents: product.priceCents,
                imageUrl: product.imageUrl,
                stock: product.stock,
              }}
            />
          </div>

          <ul className="mt-6 space-y-2 text-sm text-slate-500">
            <li>Secure payment with Stripe</li>
            <li>Order tracking in your account</li>
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-bold tracking-tight">
            More in {product.category}
          </h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/products/${r.id}`}
                className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                  <Image
                    src={r.imageUrl}
                    alt={r.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <p className="font-semibold text-slate-900">{r.name}</p>
                  <p className="mt-1 text-sm font-bold text-slate-700">
                    {formatMoney(r.priceCents)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}