import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ApiError, handleError, readJson } from "@/lib/http";
import { productUpdateSchema } from "@/lib/product-schema";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function isNotFound(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025";
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    await requireAdmin();
    const { id } = await params;
    const data = productUpdateSchema.parse(await readJson(req));
    if (Object.keys(data).length === 0) {
      throw new ApiError(400, "Nothing to update");
    }
    try {
      const product = await prisma.product.update({ where: { id }, data });
      return NextResponse.json({ product });
    } catch (e) {
      if (isNotFound(e)) throw new ApiError(404, "Product not found");
      throw e;
    }
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    await requireAdmin();
    const { id } = await params;
    try {
      // products that were ordered must stay for order history: hide them instead
      const used = await prisma.orderItem.count({ where: { productId: id } });
      if (used > 0) {
        await prisma.product.update({ where: { id }, data: { active: false } });
        return NextResponse.json({ deleted: false, deactivated: true });
      }
      await prisma.product.delete({ where: { id } });
      return NextResponse.json({ deleted: true, deactivated: false });
    } catch (e) {
      if (isNotFound(e)) throw new ApiError(404, "Product not found");
      throw e;
    }
  } catch (err) {
    return handleError(err);
  }
}