import app from "../dist/app.js";
import { connectDB } from "../dist/config/db.js";

// Reuse the database connection in the same serverless instance.
let ready;

export default async function handler(req, res) {
  try {
    ready ??= connectDB();
    await ready;
  } catch (err) {
    ready = undefined;

    console.error("Database connection failed:", err);

    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ message: "Database connection failed" }));

    return;
  }

  return app(req, res);
}
