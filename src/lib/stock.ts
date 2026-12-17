import { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

// Give reserved stock back to the products. Safe to call many times:
// the stockReleased flag makes sure it only happens once per order.
export async function releaseStock(tx: Tx, orderId: string) {
  const claimed = await tx.order.updateMany({
    where: { id: orderId, stockReleased: false },
    data: { stockReleased: true },
  });
  if (claimed.count === 0) return;

  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: { productId: true, quantity: true },
  });
  for (const item of items) {
    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
  }
}

// Used when a payment succeeds AFTER its stock was already released
// (for example: a late payment on an expired session).
// Returns false when there is not enough stock anymore (nothing is changed then).
export async function reserveStockAgain(tx: Tx, orderId: string) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      stockReleased: true,
      items: { select: { productId: true, quantity: true } },
    },
  });
  if (!order || !order.stockReleased) return true;

  const taken: { productId: string; quantity: number }[] = [];
  for (const item of order.items) {
    const res = await tx.product.updateMany({
      where: { id: item.productId, stock: { gte: item.quantity } },
      data: { stock: { decrement: item.quantity } },
    });
    if (res.count === 0) {
      // undo what we already took, so stock stays consistent
      for (const t of taken) {
        await tx.product.update({
          where: { id: t.productId },
          data: { stock: { increment: t.quantity } },
        });
      }
      return false;
    }
    taken.push(item);
  }

  await tx.order.update({
    where: { id: orderId },
    data: { stockReleased: false },
  });
  return true;
}