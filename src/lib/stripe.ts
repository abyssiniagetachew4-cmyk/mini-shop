import Stripe from "stripe";

let client: Stripe | null = null;

export function getStripe() {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key || !key.startsWith("sk_test_")) {
      // refuse anything that is not a test-mode key
      throw new Error("STRIPE_SECRET_KEY must be set to a Stripe test key (sk_test_...)");
    }
    client = new Stripe(key);
  }
  return client;
}