import { Router } from "express";
import type { Document } from "mongodb";
import { col, mustId } from "../config/db.js";
import { requireRole, verifyToken } from "../middleware/auth.js";
import { HttpError, escapeRegex, parse } from "../utils/http.js";
import { serviceSchema } from "../utils/schemas.js";

const router = Router();
router.use(verifyToken, requireRole("admin"));

router.get("/", async (req, res) => {
  const filter: Document = {};
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    filter.serviceName = {
      $regex: escapeRegex(req.query.search.trim()),
      $options: "i",
    };
  }
  res.json(
    await col("services").find(filter).sort({ createdAt: -1 }).toArray(),
  );
});

router.get("/:id", async (req, res) => {
  const s = await col("services").findOne({
    _id: mustId(req.params.id, "service ID"),
  });
  if (!s) throw new HttpError(404, "Service not found");
  res.json(s);
});

router.post("/", async (req, res) => {
  const data = parse(serviceSchema, req.body);
  const r = await col("services").insertOne({ ...data, createdAt: new Date() });
  res
    .status(201)
    .json({ message: "Service created successfully", _id: r.insertedId });
});

router.put("/:id", async (req, res) => {
  const id = mustId(req.params.id, "service ID");
  const data = parse(serviceSchema, req.body);
  const r = await col("services").updateOne(
    { _id: id },
    { $set: { ...data, updatedAt: new Date() } },
  );
  if (!r.matchedCount) throw new HttpError(404, "Service not found");
  res.json({ message: "Service updated successfully" });
});

router.patch("/:id/status", async (req, res) => {
  const id = mustId(req.params.id, "service ID");
  const status = req.body?.status;
  if (status !== "active" && status !== "inactive")
    throw new HttpError(400, "Invalid status");
  const r = await col("services").updateOne({ _id: id }, { $set: { status } });
  if (!r.matchedCount) throw new HttpError(404, "Service not found");
  res.json({
    message: status === "active" ? "Service activated" : "Service deactivated",
  });
});

router.delete("/:id", async (req, res) => {
  const id = mustId(req.params.id, "service ID");
  const active = await col("appointments").countDocuments({
    serviceId: id,
    isActive: true,
  });
  if (active)
    throw new HttpError(
      409,
      "This service has active appointments. Deactivate it instead.",
    );
  const r = await col("services").deleteOne({ _id: id });
  if (!r.deletedCount) throw new HttpError(404, "Service not found");
  res.json({ message: "Service deleted successfully" });
});

export default router;
