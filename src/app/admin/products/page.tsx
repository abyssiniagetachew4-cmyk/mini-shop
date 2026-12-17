import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin-guard";
import AdminProducts from "@/components/AdminProducts";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin: products" };

export default async function AdminProductsPage() {
  await requireAdminPage();

  const products = await prisma.product.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      imageUrl: true,
      priceCents: true,
      stock: true,
      category: true,
      active: true,
    },
  });

  return <AdminProducts initial={products} />;
}