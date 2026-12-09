import Stripe from "stripe";
import { env } from "./env.js";
import { HttpError } from "../utils/http.js";

let stripe: Stripe | null = null;
export function getStripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY)
    throw new HttpError(500, "Stripe is not configured");
  return (stripe ??= new Stripe(env.STRIPE_SECRET_KEY));
}
