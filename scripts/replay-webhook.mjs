import Stripe from "stripe";

const eventId = process.argv[2];
if (!eventId) {
  console.error("Usage: node --env-file=.env scripts/replay-webhook.mjs evt_xxx");
  process.exit(1);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const secret = process.env.STRIPE_WEBHOOK_SECRET;
const url = `${process.env.APP_URL ?? "http://localhost:3000"}/api/webhooks/stripe`;

// fetch the real event from Stripe, then re-send it signed with our webhook secret
const event = await stripe.events.retrieve(eventId);
const payload = JSON.stringify(event);

for (let i = 1; i <= 2; i++) {
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "stripe-signature": signature },
    body: payload,
  });
  console.log(`Delivery ${i}:`, res.status, await res.text());
}