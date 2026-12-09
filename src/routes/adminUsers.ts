import { Router } from "express";
import type { Document } from "mongodb";
import { col, mustId } from "../config/db.js";
import { requireRole, verifyToken } from "../middleware/auth.js";
import { HttpError, escapeRegex } from "../utils/http.js";

const router = Router();
router.use(verifyToken, requireRole("admin"));

router.get("/", async (req, res) => {
  const filter: Document = { role: { $ne: "admin" } };
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const users = await col("user")
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();
  res.json(
    users.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      image: u.image ?? "",
      phone: u.phone ?? "",
      isBlocked: !!u.isBlocked,
      createdAt: u.createdAt,
    })),
  );
});

router.patch("/:id/block", async (req, res) => {
  const id = mustId(req.params.id, "user ID");
  const isBlocked = req.body?.isBlocked === true;
  const target = await col("user").findOne({ _id: id });
  if (!target) throw new HttpError(404, "User not found");
  if (target.role === "admin")
    throw new HttpError(400, "Admin accounts cannot be blocked");

  await col("user").updateOne({ _id: id }, { $set: { isBlocked } });
  // Sign the user out everywhere right now.
  if (isBlocked)
    await col("session").deleteMany({ userId: { $in: [id, id.toString()] } });
  res.json({ message: isBlocked ? "User blocked" : "User unblocked" });
});

export default router;
