import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";
import { requireRole, verifyToken } from "../middleware/auth.js";
import { HttpError } from "../utils/http.js";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.includes(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(400, "Only JPG, PNG, WEBP or GIF images are allowed")),
});

async function toImgbb(file?: Express.Multer.File): Promise<string> {
  if (!file) throw new HttpError(400, "No image file provided");
  if (!env.IMGBB_API_KEY)
    throw new HttpError(500, "Image upload is not configured");
  const body = new URLSearchParams();
  body.append("image", file.buffer.toString("base64"));
  const res = await fetch(
    `https://api.imgbb.com/1/upload?key=${env.IMGBB_API_KEY}`,
    { method: "POST", body },
  );
  const json = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    data?: { display_url?: string };
  };
  if (!res.ok || !json.success || !json.data?.display_url)
    throw new HttpError(502, "Image upload failed. Please try again.");
  return json.data.display_url;
}

const router = Router();

// Admin only: service images
router.post(
  "/service",
  verifyToken,
  requireRole("admin"),
  upload.single("image"),
  async (req, res) => {
    res.json({ url: await toImgbb(req.file) });
  },
);

// Any logged-in user: profile image
router.post(
  "/profile",
  verifyToken,
  upload.single("image"),
  async (req, res) => {
    res.json({ url: await toImgbb(req.file) });
  },
);

// Before login (sign-up form): strictly rate limited
const signupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many uploads. Please try again later." },
});
router.post(
  "/signup",
  signupLimiter,
  upload.single("image"),
  async (req, res) => {
    res.json({ url: await toImgbb(req.file) });
  },
);

export default router;
