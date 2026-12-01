import Stripe from "stripe";
import { config } from "./config.ts";

function client(): Stripe {
  if (!config.billingEnabled || !config.stripeSecretKey) throw new Error("Billing is not enabled");
  return new Stripe(config.stripeSecretKey);
}

export async function createCheckout(userId: string, email: string | null, interval: "monthly" | "annual"): Promise<string> {
  const price = interval === "monthly" ? config.stripeMonthlyPriceId : config.stripeAnnualPriceId;
  if (!price) throw new Error("Billing price is not configured");
  const session = await client().checkout.sessions.create({
    mode: "subscription", customer_email: email ?? undefined, client_reference_id: userId,
    line_items: [{ price, quantity: 1 }], allow_promotion_codes: true,
    success_url: `${config.appOrigin}/?billing=success`, cancel_url: `${config.appOrigin}/?billing=cancelled`,
    subscription_data: { metadata: { user_id: userId } },
  });
  if (!session.url) throw new Error("Checkout session did not return a URL");
  return session.url;
}

export function verifyStripeEvent(payload: Buffer, signature: string): Stripe.Event {
  if (!config.stripeWebhookSecret) throw new Error("Stripe webhook is not configured");
  return client().webhooks.constructEvent(payload, signature, config.stripeWebhookSecret);
}
