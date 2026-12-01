import { createClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { config } from "./config.ts";

export function supabaseAdmin() {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) throw new Error("Production database is unavailable");
  return createClient(config.supabaseUrl, config.supabaseServiceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function processStripeEvent(event: Stripe.Event): Promise<void> {
  const db = supabaseAdmin();
  const existing = await db.from("stripe_webhook_events").select("event_id").eq("event_id", event.id).maybeSingle();
  if (existing.data) return;
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.client_reference_id) await db.from("subscriptions").upsert({
      user_id: session.client_reference_id,
      stripe_customer_id: typeof session.customer === "string" ? session.customer : session.customer?.id,
      stripe_subscription_id: typeof session.subscription === "string" ? session.subscription : session.subscription?.id,
      status: "active", updated_at: new Date().toISOString(),
    });
  }
  if (event.type.startsWith("customer.subscription.")) {
    const subscription = event.data.object as Stripe.Subscription;
    const userId = subscription.metadata.user_id;
    const periodEnd = subscription.items.data[0]?.current_period_end;
    if (userId) await db.from("subscriptions").upsert({
      user_id: userId, stripe_customer_id: String(subscription.customer), stripe_subscription_id: subscription.id,
      stripe_price_id: subscription.items.data[0]?.price.id,
      status: ["trialing", "active", "past_due", "canceled", "unpaid"].includes(subscription.status) ? subscription.status : "inactive",
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: subscription.cancel_at_period_end, updated_at: new Date().toISOString(),
    });
  }
  const inserted = await db.from("stripe_webhook_events").insert({ event_id: event.id, event_type: event.type });
  if (inserted.error) throw new Error("Could not record billing event");
}
