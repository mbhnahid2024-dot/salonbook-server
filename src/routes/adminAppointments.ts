import { Router } from "express";
import { col, mustId } from "../config/db.js";
import { requireRole, verifyToken } from "../middleware/auth.js";
import { HttpError } from "../utils/http.js";
import { appointmentPipeline } from "../utils/pipelines.js";

const router = Router();
router.use(verifyToken, requireRole("admin"));

router.get("/", async (req, res) => {
  const s = req.query.status;
  const match =
    s === "pending" || s === "confirmed" || s === "cancelled"
      ? { status: s }
      : {};
  res.json(
    await col("appointments").aggregate(appointmentPipeline(match)).toArray(),
  );
});

router.patch("/:id/confirm", async (req, res) => {
  const id = mustId(req.params.id, "appointment ID");
  const updated = await col("appointments").findOneAndUpdate(
    { _id: id, status: "pending" },
    { $set: { status: "confirmed" } },
  );
  if (!updated)
    throw new HttpError(400, "Only pending appointments can be confirmed");
  res.json({ message: "Appointment confirmed" });
});

router.patch("/:id/cancel", async (req, res) => {
  const id = mustId(req.params.id, "appointment ID");
  const updated = await col("appointments").findOneAndUpdate(
    {
      _id: id,
      status: { $in: ["pending", "confirmed"] },
      paymentStatus: "unpaid",
    },
    { $set: { status: "cancelled", isActive: false } },
  );
  if (!updated)
    throw new HttpError(
      400,
      "Only unpaid pending or confirmed appointments can be cancelled",
    );
  res.json({ message: "Appointment cancelled" });
});

export default router;
