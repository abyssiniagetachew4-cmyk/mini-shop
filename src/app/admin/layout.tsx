import AdminNav from "@/components/AdminNav";
import { requireAdminPage } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminPage();

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
      <div className="mt-4">
        <AdminNav />
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}