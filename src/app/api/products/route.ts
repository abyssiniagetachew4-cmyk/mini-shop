import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handleError } from "@/lib/http";

const SORTS = ["newest", "price_asc", "price_desc", "name"] as const;

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(50).optional(),
  sort: z.enum(SORTS).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(6),
});

// the id is a tie-breaker so pagination order is always stable
const orderByMap: Record<
  (typeof SORTS)[number],
  Prisma.ProductOrderByWithRelationInput[]
> = {
  newest: [{ createdAt: "desc" }, { id: "asc" }],
  price_asc: [{ priceCents: "asc" }, { id: "asc" }],
  price_desc: [{ priceCents: "desc" }, { id: "asc" }],
  name: [{ name: "asc" }, { id: "asc" }],
};

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const { q, category, sort, page, pageSize } = querySchema.parse(
      Object.fromEntries(url.searchParams),
    );

    const where: Prisma.ProductWhereInput = {
      active: true,
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, products, categoryRows] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: orderByMap[sort],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          name: true,
          description: true,
          imageUrl: true,
          priceCents: true,
          stock: true,
          category: true,
        },
      }),
      // all categories (not affected by the filters) for the filter chips
      prisma.product.findMany({
        where: { active: true },
        select: { category: true },
        distinct: ["category"],
        orderBy: { category: "asc" },
      }),
    ]);

    return NextResponse.json({
      products,
      categories: categoryRows.map((c) => c.category),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    return handleError(err);
  }
}