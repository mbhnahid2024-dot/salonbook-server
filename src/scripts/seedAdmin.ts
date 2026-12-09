import { client, col, connectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { auth } from "../lib/auth.js";

async function run() {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first");
  }
  await connectDB();
  const email = env.ADMIN_EMAIL.toLowerCase();

  if (!(await col("user").findOne({ email }))) {
    await auth.api.signUpEmail({
      body: { name: env.ADMIN_NAME, email, password: env.ADMIN_PASSWORD },
    });
    console.log("Admin account created");
  }
  await col("user").updateOne(
    { email },
    { $set: { role: "admin", isBlocked: false } },
  );
  console.log(`${email} is now an admin`);
}

run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => client.close());
