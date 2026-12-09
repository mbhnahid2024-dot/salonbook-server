import { Router } from "express";
import { z } from "zod";
import { col, mustId } from "../config/db.js";
import { requireRole, verifyToken } from "../middleware/auth.js";
import { DATE_RE, TIME_SLOTS, todayInSalonTz } from "../utils/constants.js";
import { HttpError, parse } from "../utils/http.js";
import { appointmentPipeline } from "../utils/pipelines.js";

const router = Router();
router.use(verifyToken, requireRole("customer")); // admins cannot book

const bookingSchema = z.object({
  serviceId: z.string(),
  appointmentDate: z
    .string()
    .regex(DATE_RE, "Please choose a valid date")
    .refine((d) => !Number.isNaN(Date.parse(d)), "Please choose a valid date")
    .refine(
      (d) => d >= todayInSalonTz(),
      "Please choose today or a future date",
    ),
  timeSlot: z.enum(TIME_SLOTS, { message: "Please select a valid time slot" }),
  message: z
    .string()
    .trim()
    .max(300, "Message must be under 300 characters")
    .optional()
    .default(""),
});

// Which slots are already taken for a service on a date
router.get("/slots", async (req, res) => {
  const serviceId = mustId(req.query.serviceId, "service ID");
  const date = String(req.query.date ?? "");
  if (!DATE_RE.test(date)) throw new HttpError(400, "Invalid date");
  const taken = await col("appointments")
    .find({ serviceId, appointmentDate: date, isActive: true })
    .project({ timeSlot: 1 })
    .toArray();
  res.json({ booked: taken.map((a) => a.timeSlot as string) });
});

router.get("/mine", async (req, res) => {
  res.json(
    await col("appointments")
      .aggregate(appointmentPipeline({ customerId: req.user!.id }))
      .toArray(),
  );
});

router.post("/", async (req, res) => {
  const data = parse(bookingSchema, req.body);
  const serviceId = mustId(data.serviceId, "service ID");

  const service = await col("services").findOne({ _id: serviceId });
  if (!service) throw new HttpError(404, "Service not found");
  if (service.status !== "active")
    throw new HttpError(400, "This service is currently unavailable");

  try {
    const r = await col("appointments").insertOne({
      serviceId,
      customerId: req.user!.id,
      appointmentDate: data.appointmentDate,
      timeSlot: data.timeSlot,
      message: data.message,
      servicePrice: service.price, // price comes from the database, never from the browser
      paymentStatus: "unpaid",
      status: "pending",
      isActive: true, // internal flag used by the unique-slot index
      createdAt: new Date(),
    });
    res
      .status(201)
      .json({
        message: "Appointment request submitted successfully",
        _id: r.insertedId,
      });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) {
      throw new HttpError(
        409,
        "This time slot is already booked. Please choose another one.",
      );
    }
    throw e;
  }
});

router.patch("/:id/cancel", async (req, res) => {
  const id = mustId(req.params.id, "appointment ID");
  const updated = await col("appointments").findOneAndUpdate(
    { _id: id, customerId: req.user!.id, status: "pending" },
    { $set: { status: "cancelled", isActive: false } },
  );
  if (!updated) {
    const exists = await col("appointments").findOne({
      _id: id,
      customerId: req.user!.id,
    });
    if (!exists) throw new HttpError(404, "Appointment not found");
    throw new HttpError(
      400,
      "Only pending appointment requests can be cancelled",
    );
  }
  res.json({ message: "Appointment request cancelled" });
});

export default router;
