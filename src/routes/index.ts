import { Router } from "express";
import users from "./users.js";
import services from "./services.js";
import adminServices from "./adminServices.js";
import uploads from "./uploads.js";
import appointments from "./appointments.js";

const router = Router();
router.use("/api/users", users);
router.use("/api/services", services);
router.use("/api/admin/services", adminServices);
router.use("/api/uploads", uploads);
router.use("/api/appointments", appointments);

export default router;
