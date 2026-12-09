import type { ErrorRequestHandler, RequestHandler } from "express";
import multer from "multer";
import { z } from "zod";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Validate input with Zod and throw a friendly 400 error.
export function parse<S extends z.ZodType>(
  schema: S,
  data: unknown,
): z.infer<S> {
  const r = schema.safeParse(data);
  if (!r.success) {
    const i = r.error.issues[0];
    const field = i?.path.length ? `${i.path.join(".")}: ` : "";
    throw new HttpError(400, `${field}${i?.message ?? "Invalid input"}`);
  }
  return r.data;
}

export const escapeRegex = (s: string) =>
  s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ message: "Route not found" });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  if (err instanceof multer.MulterError) {
    res
      .status(400)
      .json({
        message:
          err.code === "LIMIT_FILE_SIZE"
            ? "Image must be smaller than 3MB"
            : err.message,
      });
    return;
  }
  if (err?.code === 11000) {
    res.status(409).json({ message: "This record already exists" });
    return;
  }
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
};
