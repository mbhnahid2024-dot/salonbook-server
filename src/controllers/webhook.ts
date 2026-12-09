import type { Request, Response } from "express";
import type Stripe from "stripe";
import { col, toId } from "../config/db.js";
import { env } from "../config/env.js";
import { getStripe } from "../config/stripe.js";

async function record(
  session: Stripe.Checkout.Session,
  status: "paid" | "failed",
) {
  const appointmentId = toId(session.metadata?.appointmentId);
  const customerId = toId(session.metadata?.customerId);
  if (!appointmentId || !customerId) {
    console.warn("Webhook: session has no appointment metadata", session.id);
    return;
  }

  const appt = await col("appointments").findOne({
    _id: appointmentId,
    customerId,
  });
  if (!appt) {
    console.warn("Webhook: appointment not found", appointmentId.toString());
    return;
  }

  // Upsert on stripeSessionId (unique): processing the same event twice changes nothing.
  await col("transactions").updateOne(
    { stripeSessionId: session.id },
    {
      $setOnInsert: {
        appointmentId,
        customerId,
        amount: (session.amount_total ?? 0) / 100,
        currency: session.currency ?? "usd",
        status,
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );

  if (status === "paid") {
    await col("appointments").updateOne(
      { _id: appointmentId, paymentStatus: "unpaid" },
      { $set: { paymentStatus: "paid" } },
    );
  }
}

// Shared by the Express route (local) and the Vercel handler (production).
export async function processStripeWebhook(
  raw: Buffer,
  signature: string | undefined,
): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    console.error("Webhook: STRIPE_WEBHOOK_SECRET is empty");
    return {
      status: 500,
      body: { message: "Webhook secret is not configured" },
    };
  }

  let event: Stripe.Event;
  try {
    if (!signature) throw new Error("Missing stripe-signature header");
    if (!raw.length) throw new Error("Empty request body");
    event = getStripe().webhooks.constructEvent(
      raw,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invalid signature";
    console.error("Webhook signature check failed:", msg);
    return { status: 400, body: { message: `Webhook Error: ${msg}` } };
  }

  const session = event.data.object as Stripe.Checkout.Session;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      if (session.payment_status === "paid") await record(session, "paid");
      break;
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired":
      await record(session, "failed");
      break;
    default:
      break;
  }
  console.log(`Webhook processed: ${event.type}`);
  return { status: 200, body: { received: true } };
}

// Express version (used by npm run dev)
export async function stripeWebhook(req: Request, res: Response) {
  const raw = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === "string" ? req.body : "");
  const sig = req.headers["stripe-signature"];
  const result = await processStripeWebhook(
    raw,
    typeof sig === "string" ? sig : undefined,
  );
  res.status(result.status).json(result.body);
}
