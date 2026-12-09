import { Router } from "express";
import { col, mustId } from "../config/db.js";
import { getStripe } from "../config/stripe.js";
import { env } from "../config/env.js";
import { requireRole, verifyToken } from "../middleware/auth.js";
import { HttpError } from "../utils/http.js";
import { transactionPipeline } from "../utils/pipelines.js";

const router = Router();
router.use(verifyToken, requireRole("customer"));

router.post("/checkout", async (req, res) => {
  const id = mustId(req.body?.appointmentId, "appointment ID");

  // Must be MY appointment (customerId comes from the verified token)
  const appt = await col("appointments").findOne({
    _id: id,
    customerId: req.user!.id,
  });
  if (!appt) throw new HttpError(404, "Appointment not found");
  if (appt.status !== "confirmed")
    throw new HttpError(400, "Only confirmed appointments can be paid");
  if (appt.paymentStatus === "paid")
    throw new HttpError(400, "This appointment is already paid");

  const service = await col("services").findOne({ _id: appt.serviceId });

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: req.user!.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          // Amount comes from our database (stored when booking), never from the browser.
          unit_amount: Math.round(Number(appt.servicePrice) * 100),
          product_data: {
            name: service?.serviceName ?? "Salon service",
            description: `${appt.appointmentDate} at ${appt.timeSlot}`,
          },
        },
      },
    ],
    metadata: {
      appointmentId: appt._id.toString(),
      customerId: req.user!.id.toString(),
    },
    success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.CLIENT_URL}/payment/cancel`,
  });

  res.json({ url: session.url });
});

// The success page polls this. It only READS what the webhook saved.
router.get("/session/:sessionId", async (req, res) => {
  const tx = await col("transactions").findOne({
    stripeSessionId: req.params.sessionId,
    customerId: req.user!.id,
  });
  res.json({ status: tx ? tx.status : "processing" });
});

router.get("/mine", async (req, res) => {
  res.json(
    await col("transactions")
      .aggregate(transactionPipeline({ customerId: req.user!.id }))
      .toArray(),
  );
});

export default router;
