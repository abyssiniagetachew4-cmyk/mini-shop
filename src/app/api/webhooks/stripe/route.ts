import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Tx = Prisma.TransactionClient;

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  // the signature is computed over the exact raw body, so do not use req.json()
  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const duplicate = await prisma.$transaction(async (tx) => {
      // ON CONFLICT DO NOTHING: count is 0 if this event id was already processed
      const inserted = await tx.webhookEvent.createMany({
        data: [{ id: event.id, type: event.type }],
        skipDuplicates: true,
      });
      if (inserted.count === 0) return true;

      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object as Stripe.Checkout.Session;
          if (session.payment_status === "paid") await markPaid(tx, session);
          break;
        }
        case "checkout.session.async_payment_succeeded":
          await markPaid(tx, event.data.object as Stripe.Checkout.Session);
          break;
        case "checkout.session.async_payment_failed":
        case "checkout.session.expired":
          await markSessionEnded(
            tx,
            event.data.object as Stripe.Checkout.Session,
            event.type === "checkout.session.expired" ? "EXPIRED" : "FAILED",
          );
          break;
        case "payment_intent.payment_failed":
          await markPaymentFailed(tx, event.data.object as Stripe.PaymentIntent);
          break;
        default:
          break; // other events are recorded but ignored
      }
      return false;
    });

    return NextResponse.json({ received: true, duplicate });
  } catch (err) {
    // 500 makes Stripe retry later; the transaction rolled back, so nothing is half-done
    console.error("Webhook processing failed", err);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}

async function findOrder(tx: Tx, session: Stripe.Checkout.Session) {
  const bySession = await tx.order.findUnique({
    where: { stripeSessionId: session.id },
  });
  if (bySession) return bySession;
  const orderId = session.metadata?.orderId;
  return orderId ? tx.order.findUnique({ where: { id: orderId } }) : null;
}

async function markPaid(tx: Tx, session: Stripe.Checkout.Session) {
  const order = await findOrder(tx, session);
  if (!order) {
    console.warn("Webhook: no order for session", session.id);
    return;
  }
  // never trust the event blindly: amount and currency must match our records
  if (
    session.amount_total !== order.totalCents ||
    session.currency?.toLowerCase() !== order.currency
  ) {
    console.error("Webhook: amount mismatch for order", order.id);
    return;
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? null);

  // only one delivery can flip the order to PAID
  const updated = await tx.order.updateMany({
    where: { id: order.id, status: { not: "PAID" } },
    data: { status: "PAID", paidAt: new Date() },
  });
  if (updated.count === 0) return;

  await tx.payment.update({
    where: { orderId: order.id },
    data: { status: "SUCCEEDED", stripePaymentIntentId: paymentIntentId },
  });
}

async function markSessionEnded(
  tx: Tx,
  session: Stripe.Checkout.Session,
  status: "EXPIRED" | "FAILED",
) {
  const order = await findOrder(tx, session);
  if (!order) return;
  const updated = await tx.order.updateMany({
    where: { id: order.id, status: { in: ["PENDING", "FAILED"] } },
    data: { status },
  });
  if (updated.count === 0) return;
  await tx.payment.updateMany({
    where: { orderId: order.id, status: { not: "SUCCEEDED" } },
    data: { status: "FAILED" },
  });
}

async function markPaymentFailed(tx: Tx, intent: Stripe.PaymentIntent) {
  const orderId = intent.metadata?.orderId;
  if (!orderId) return;
  // a failed card attempt does not close the Checkout page: the customer can
  // retry with another card, and a later success can still turn this PAID
  await tx.order.updateMany({
    where: { id: orderId, status: "PENDING" },
    data: { status: "FAILED" },
  });
  await tx.payment.updateMany({
    where: { orderId, status: "PENDING" },
    data: { status: "FAILED" },
  });
}