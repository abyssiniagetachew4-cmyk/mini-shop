import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// For admin PAGES: send visitors away unless they are a logged-in admin.
// (API routes use requireAdmin() from "@/lib/auth" instead.)
export async function requireAdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") redirect("/");
  return user;
}