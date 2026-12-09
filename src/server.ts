import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

async function main() {
  await connectDB();
  app.listen(env.PORT, () =>
    console.log(`SalonBook API running on http://localhost:${env.PORT}`),
  );
}

main().catch((e) => {
  console.error("Failed to start server:", e);
  process.exit(1);
});
