import app from "../dist/app.js";
import { connectDB } from "../dist/config/db.js";
import { processStripeWebhook } from "../dist/controllers/webhook.js";

// Connect to MongoDB once per serverless instance and reuse it.
let ready;

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

// Read the exact bytes Stripe sent. Stripe's signature check needs them unchanged.
async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req)
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  try {
    ready ??= connectDB();
    await ready;
  } catch (err) {
    ready = undefined; // try again on the next request
    console.error("Database connection failed:", err);
    return sendJson(res, 500, { message: "Database connection failed" });
  }

  const path = (req.url || "").split("?")[0];

  // The Stripe webhook is handled here, before anything can touch the body.
  if (req.method === "POST" && path === "/api/webhooks/stripe") {
    try {
      const raw = await readRawBody(req);
      const sig = req.headers["stripe-signature"];
      const result = await processStripeWebhook(
        raw,
        typeof sig === "string" ? sig : undefined,
      );
      return sendJson(res, result.status, result.body);
    } catch (err) {
      console.error("Webhook processing failed:", err);
      return sendJson(res, 500, { message: "Webhook processing failed" }); // Stripe will retry
    }
  }

  return app(req, res);
}
