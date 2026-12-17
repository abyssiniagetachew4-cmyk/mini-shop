import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";
import { ApiError, handleError, readJson } from "@/lib/http";
import { releaseStock } from "@/lib/stock";

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(100),
        quantity: z.number().int().min(1).max(99),
      }),
    )
    .min(1, "Cart is empty")
    .max(50),
});

// Stripe requires a Checkout Session to live at least 30 minutes
const SESSION_MINUTES = 31;

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const { items } = checkoutSchema.parse(await readJson(req));

    // merge duplicate product ids so each product appears once
    const merged = new Map<string, number>();
    for (const i of items) {
      merged.set(i.productId, Math.min(99, (merged.get(i.productId) ?? 0) + i.quantity));
    }

    // trusted prices come from the database, never from the client
    const products = await prisma.product.findMany({
      where: { id: { in: [...merged.keys()] }, active: true },
    });
    if (products.length !== merged.size) {
      throw new ApiError(400, "One or more products are unavailable");
    }

    const lines = products.map((p) => ({
      product: p,
      quantity: merged.get(p.id)!,
    }));

    // friendly stock check first (the real, race-free check is in the transaction below)
    for (const l of lines) {
      if (l.product.stock <= 0) {
        throw new ApiError(409, `"${l.product.name}" is out of stock`);
      }
      if (l.product.stock < l.quantity) {
        throw new ApiError(
          409,
          `Only ${l.product.stock} of "${l.product.name}" left. Please lower the quantity.`,
        );
      }
    }

    const totalCents = lines.reduce(
      (sum, l) => sum + l.product.priceCents * l.quantity,
      0,
    );

    // 1. reserve the stock AND create the PENDING order in one transaction.
    //    The "stock >= quantity" condition makes the decrement atomic, so two
    //    customers can never both take the last item. If anything fails, everything rolls back.
    const order = await prisma.$transaction(
      async (tx) => {
        for (const l of lines) {
          const reserved = await tx.product.updateMany({
            where: {
              id: l.product.id,
              active: true,
              stock: { gte: l.quantity },
            },
            data: { stock: { decrement: l.quantity } },
          });
          if (reserved.count === 0) {
            throw new ApiError(
              409,
              `"${l.product.name}" just sold out or has less stock than you asked for. Please review your cart.`,
            );
          }
        }

        return tx.order.create({
          data: {
            userId: user.id,
            totalCents,
            status: "PENDING",
            items: {
              create: lines.map((l) => ({
                productId: l.product.id,
                name: l.product.name,
                unitPriceCents: l.product.priceCents,
                quantity: l.quantity,
              })),
            },
          },
        });
      },
      { maxWait: 10_000, timeout: 15_000 },
    );

    // 2. create the Stripe Checkout Session
    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    let session;
    try {
      session = await getStripe().checkout.sessions.create({
        mode: "payment",
        customer_email: user.email,
        client_reference_id: order.id,
        metadata: { orderId: order.id },
        payment_intent_data: { metadata: { orderId: order.id } },
        expires_at: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60,
        line_items: lines.map((l) => ({
          quantity: l.quantity,
          price_data: {
            currency: "usd",
            unit_amount: l.product.priceCents,
            product_data: { name: l.product.name },
          },
        })),
        success_url: `${appUrl}/checkout/success?order_id=${order.id}`,
        cancel_url: `${appUrl}/checkout/cancel?order_id=${order.id}`,
      });
    } catch (e) {
      // Stripe failed: mark the order FAILED and give the reserved stock back
      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: { status: "FAILED" },
        });
        await releaseStock(tx, order.id);
      });
      console.error("Stripe session creation failed", e);
      throw new ApiError(502, "Payment provider error, please try again");
    }

    // 3. link the order to the Stripe session and create the payment record
    await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: { stripeSessionId: session.id },
      }),
      prisma.payment.create({
        data: {
          orderId: order.id,
          stripeSessionId: session.id,
          amountCents: totalCents,
          currency: "usd",
          status: "PENDING",
        },
      }),
    ]);

    return NextResponse.json({ url: session.url, orderId: order.id }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}