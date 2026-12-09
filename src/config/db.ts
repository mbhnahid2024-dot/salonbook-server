import { MongoClient, ObjectId, type Document } from "mongodb";
import { env } from "./env.js";
import { HttpError } from "../utils/http.js";

export { ObjectId };
export const client = new MongoClient(env.MONGODB_URI);
export const db = client.db(env.DB_NAME);
export const col = (name: string) => db.collection<Document>(name);

export const toId = (v: unknown) =>
  typeof v === "string" && v.length === 24 && ObjectId.isValid(v)
    ? new ObjectId(v)
    : null;

export function mustId(v: unknown, label = "ID") {
  const id = toId(v);
  if (!id) throw new HttpError(400, `Invalid ${label}`);
  return id;
}

export async function connectDB() {
  await client.connect();
  await Promise.all([
    col("services").createIndex({ status: 1, category: 1 }),
    col("services").createIndex({ serviceName: 1 }),
    col("appointments").createIndex({ customerId: 1, createdAt: -1 }),
    // Only ONE active (pending/confirmed) booking per service + date + slot.
    col("appointments").createIndex(
      { serviceId: 1, appointmentDate: 1, timeSlot: 1 },
      {
        unique: true,
        partialFilterExpression: { isActive: true },
        name: "unique_active_slot",
      },
    ),
    // One transaction per Stripe session -> repeated webhooks cannot duplicate payments.
    col("transactions").createIndex({ stripeSessionId: 1 }, { unique: true }),
    col("transactions").createIndex({ customerId: 1, createdAt: -1 }),
  ]);
  console.log("MongoDB connected");
}
