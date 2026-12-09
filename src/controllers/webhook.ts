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
  if (!appointmentId || !customerId) return;

  const appt = await col("appointments").findOne({
    _id: appointmentId,
    customerId,
  });
  if (!appt) return;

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

export async function stripeWebhook(req: Request, res: Response) {
  const signature = req.headers["stripe-signature"];
  let event: Stripe.Event;
  try {
    if (!signature) throw new Error("Missing stripe-signature header");
    event = getStripe().webhooks.constructEvent(
      req.body as Buffer,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    res
      .status(400)
      .send(
        `Webhook Error: ${err instanceof Error ? err.message : "Invalid signature"}`,
      );
    return;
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
  res.json({ received: true });
}
