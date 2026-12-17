import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, readJson } from "@/lib/http";
import { productSchema } from "@/lib/product-schema";

export const dynamic = "force-dynamic";

// list ALL products, including hidden ones
export async function GET() {
  try {
    await requireAdmin();
    const products = await prisma.product.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    return NextResponse.json({ products });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const data = productSchema.parse(await readJson(req));
    const product = await prisma.product.create({
      data: { ...data, active: data.active ?? true },
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}