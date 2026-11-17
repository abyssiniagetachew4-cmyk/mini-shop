import { prisma } from "@/lib/prisma";

export async function getAdminStats() {
  const [totalOrders, revenue, orderGroups, paymentGroups, recent] =
    await Promise.all([
      prisma.order.count(),
      prisma.payment.aggregate({
        where: { status: "SUCCEEDED" },
        _sum: { amountCents: true },
        _count: { _all: true },
      }),
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.payment.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          status: true,
          totalCents: true,
          currency: true,
          createdAt: true,
          user: { select: { email: true, name: true } },
          payment: { select: { status: true } },
        },
      }),
    ]);

  return {
    totalOrders,
    successfulPayments: revenue._count._all,
    revenueCents: revenue._sum.amountCents ?? 0,
    orderStatusCounts: Object.fromEntries(
      orderGroups.map((g) => [g.status, g._count._all]),
    ),
    paymentStatusCounts: Object.fromEntries(
      paymentGroups.map((g) => [g.status, g._count._all]),
    ),
    recentPurchases: recent.map((o) => ({
      id: o.id,
      customer: o.user.email,
      customerName: o.user.name,
      totalCents: o.totalCents,
      currency: o.currency,
      orderStatus: o.status,
      paymentStatus: o.payment?.status ?? "PENDING",
      createdAt: o.createdAt,
    })),
  };
}