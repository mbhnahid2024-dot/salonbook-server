import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/env.js";
import { auth } from "./lib/auth.js";
import { stripeWebhook } from "./controllers/webhook.js";
import apiRouter from "./routes/index.js";
import { errorHandler, notFound } from "./utils/http.js";

const app = express();
app.set("trust proxy", 1);

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// 1) Stripe webhook needs the RAW body, so it goes before express.json()
app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  stripeWebhook,
);

// 2) Better Auth handler also goes before express.json()
app.all("/api/auth/*splat", toNodeHandler(auth));

// 3) Everything else uses JSON
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({ message: "SalonBook API is running" });
});

app.use(apiRouter);
app.use(notFound);
app.use(errorHandler);

export default app;
