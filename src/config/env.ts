import "dotenv/config";
import { z } from "zod";

const url = z
  .string()
  .url()
  .transform((s) => s.replace(/\/+$/, ""));

const schema = z.object({
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  DB_NAME: z.string().default("salonbook"),
  CLIENT_URL: url,
  SERVER_URL: url,
  BETTER_AUTH_SECRET: z
    .string()
    .min(16, "BETTER_AUTH_SECRET must be at least 16 characters"),
  BETTER_AUTH_URL: url,
  GOOGLE_CLIENT_ID: z.string().default(""),
  GOOGLE_CLIENT_SECRET: z.string().default(""),
  STRIPE_SECRET_KEY: z.string().default(""),
  STRIPE_WEBHOOK_SECRET: z.string().default(""),
  IMGBB_API_KEY: z.string().default(""),
  ADMIN_NAME: z.string().default("Salon Admin"),
  ADMIN_EMAIL: z.string().default(""),
  ADMIN_PASSWORD: z.string().default(""),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:");
  for (const i of parsed.error.issues)
    console.error(` - ${i.path.join(".")}: ${i.message}`);
  process.exit(1);
}
export const env = parsed.data;
