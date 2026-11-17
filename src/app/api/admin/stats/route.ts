import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { handleError } from "@/lib/http";
import { getAdminStats } from "@/lib/adminStats";

// 401 if not logged in, 403 if logged in but not an admin.
export async function GET() {
  try {
    await requireAdmin();
    const stats = await getAdminStats();
    return NextResponse.json(stats);
  } catch (err) {
    return handleError(err);
  }
}