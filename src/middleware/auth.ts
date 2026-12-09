import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { ObjectId } from "mongodb";
import { col, toId } from "../config/db.js";
import { env } from "../config/env.js";
import { HttpError } from "../utils/http.js";

export type Role = "customer" | "admin";
export interface AuthUser {
  id: ObjectId;
  email: string;
  name: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// Better Auth publishes its public keys here. jose downloads and caches them.
const jwks = createRemoteJWKSet(new URL(`${env.SERVER_URL}/api/auth/jwks`));

export async function verifyToken(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization ?? "";
  if (!header.startsWith("Bearer "))
    throw new HttpError(401, "Authentication required");

  let sub: string | undefined;
  try {
    const { payload } = await jwtVerify(header.slice(7), jwks);
    sub =
      typeof payload.sub === "string"
        ? payload.sub
        : (payload.id as string | undefined);
  } catch (e) {
    const code = (e as { code?: string }).code;
    throw new HttpError(
      401,
      code === "ERR_JWT_EXPIRED"
        ? "Session expired. Please sign in again."
        : "Invalid token",
    );
  }

  const id = toId(sub);
  if (!id) throw new HttpError(401, "Invalid token");

  // Always read role/blocked status from the database, never from the token.
  const user = await col("user").findOne({ _id: id });
  if (!user) throw new HttpError(401, "User not found");
  if (user.isBlocked) throw new HttpError(403, "Your account has been blocked");

  req.user = {
    id,
    email: user.email,
    name: user.name,
    role: user.role === "admin" ? "admin" : "customer",
  };
  next();
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role))
      throw new HttpError(403, "Access denied");
    next();
  };
