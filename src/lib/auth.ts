import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { db, toId } from "../config/db.js";
import { env } from "../config/env.js";

export const auth = betterAuth({
  database: mongodbAdapter(db),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL, // the CLIENT url, because the client proxies /api/auth to this server
  trustedOrigins: [env.CLIENT_URL],
  emailAndPassword: { enabled: true, minPasswordLength: 6 },
  socialProviders: env.GOOGLE_CLIENT_ID
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
        },
      }
    : {},
  user: {
    additionalFields: {
      // input:false => the browser can NEVER set these. Public sign-up is always a customer.
      role: { type: "string", defaultValue: "customer", input: false },
      isBlocked: { type: "boolean", defaultValue: false, input: false },
      phone: { type: "string", required: false, input: true },
    },
  },
  plugins: [
    jwt({
      jwt: {
        expirationTime: "15m",
        definePayload: ({ user }) => ({ id: user.id, email: user.email }),
      },
    }),
  ],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const p = String(
          (ctx.body as { password?: string } | undefined)?.password ?? "",
        );
        if (!/[A-Z]/.test(p) || !/[a-z]/.test(p)) {
          throw new APIError("BAD_REQUEST", {
            message:
              "Password must contain at least one uppercase and one lowercase letter",
          });
        }
      }
    }),
  },
  databaseHooks: {
    session: {
      create: {
        // Blocked users cannot start a new session (email or Google).
        before: async (session) => {
          const id = toId(session.userId);
          if (!id) return;
          const u = await db.collection("user").findOne({ _id: id });
          if (u?.isBlocked)
            throw new APIError("FORBIDDEN", {
              message: "Your account has been blocked",
            });
        },
      },
    },
  },
});
