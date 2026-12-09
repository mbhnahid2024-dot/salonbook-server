import { Router } from "express";
import users from "./users.js";
import adminUsers from "./adminUsers.js";
import services from "./services.js";
import adminServices from "./adminServices.js";
import uploads from "./uploads.js";
import appointments from "./appointments.js";
import adminAppointments from "./adminAppointments.js";

const router = Router();
router.use("/api/users", users);
router.use("/api/admin/users", adminUsers);
router.use("/api/services", services);
router.use("/api/admin/services", adminServices);
router.use("/api/uploads", uploads);
router.use("/api/appointments", appointments);
router.use("/api/admin/appointments", adminAppointments);

export default router;
