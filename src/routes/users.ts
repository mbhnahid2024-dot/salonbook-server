import { Router } from "express";
import { z } from "zod";
import { col } from "../config/db.js";
import { verifyToken } from "../middleware/auth.js";
import { parse } from "../utils/http.js";

const router = Router();
router.use(verifyToken);

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Invalid phone number")
    .or(z.literal(""))
    .default(""),
  image: z
    .string()
    .trim()
    .url("Image must be a valid URL")
    .or(z.literal(""))
    .default(""),
});

router.get("/me", async (req, res) => {
  const u = await col("user").findOne({ _id: req.user!.id });
  res.json({
    _id: u!._id,
    name: u!.name,
    email: u!.email,
    image: u!.image ?? "",
    phone: u!.phone ?? "",
    role: u!.role ?? "customer",
    isBlocked: !!u!.isBlocked,
    createdAt: u!.createdAt,
  });
});

// Only name, phone and image can change. Anything else in the body (role, isBlocked...) is ignored.
// The id comes from the verified token, so nobody can edit another user's profile.
router.patch("/me", async (req, res) => {
  const { name, phone, image } = parse(profileSchema, req.body);
  await col("user").updateOne(
    { _id: req.user!.id },
    { $set: { name, phone, image, updatedAt: new Date() } },
  );
  res.json({ message: "Profile updated successfully" });
});

export default router;
