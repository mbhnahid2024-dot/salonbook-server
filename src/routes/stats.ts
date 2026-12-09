import { Router } from "express";
import { col } from "../config/db.js";
import { requireRole, verifyToken } from "../middleware/auth.js";

export const customerStats = Router();
customerStats.use(verifyToken, requireRole("customer"));
customerStats.get("/", async (req, res) => {
  const base = { customerId: req.user!.id };
  const [total, pending, confirmed, cancelled] = await Promise.all([
    col("appointments").countDocuments(base),
    col("appointments").countDocuments({ ...base, status: "pending" }),
    col("appointments").countDocuments({ ...base, status: "confirmed" }),
    col("appointments").countDocuments({ ...base, status: "cancelled" }),
  ]);
  res.json({ total, pending, confirmed, cancelled });
});

export const adminStats = Router();
adminStats.use(verifyToken, requireRole("admin"));
adminStats.get("/", async (_req, res) => {
  const [
    totalCustomers,
    activeServices,
    totalAppointments,
    pending,
    confirmed,
    successfulPayments,
    revenue,
  ] = await Promise.all([
    col("user").countDocuments({ role: { $ne: "admin" } }),
    col("services").countDocuments({ status: "active" }),
    col("appointments").countDocuments(),
    col("appointments").countDocuments({ status: "pending" }),
    col("appointments").countDocuments({ status: "confirmed" }),
    col("transactions").countDocuments({ status: "paid" }),
    col("transactions")
      .aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ])
      .toArray(),
  ]);
  res.json({
    totalCustomers,
    activeServices,
    totalAppointments,
    pending,
    confirmed,
    successfulPayments,
    revenue: (revenue[0]?.total as number | undefined) ?? 0,
  });
});
