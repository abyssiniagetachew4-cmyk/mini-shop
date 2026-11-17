import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";
import { ApiError, handleError, readJson } from "@/lib/http";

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
    const totalCents = lines.reduce(
      (sum, l) => sum + l.product.priceCents * l.quantity,
      0,
    );

    // 1. create the order as PENDING (never PAID here)
    const order = await prisma.order.create({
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
      // Stripe failed: don't leave a dangling pending order
      await prisma.order.update({
        where: { id: order.id },
        data: { status: "FAILED" },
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