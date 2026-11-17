import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleError } from "@/lib/http";

// Returns only the orders of the logged-in user.
export async function GET() {
  try {
    const user = await requireUser();

    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        totalCents: true,
        currency: true,
        createdAt: true,
        paidAt: true,
        items: {
          select: {
            id: true,
            name: true,
            unitPriceCents: true,
            quantity: true,
          },
        },
        payment: {
          select: { status: true },
        },
      },
    });

    return NextResponse.json({ orders });
  } catch (err) {
    return handleError(err);
  }
}