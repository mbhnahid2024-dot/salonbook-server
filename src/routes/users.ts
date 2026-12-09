import { Router } from "express";
import { col } from "../config/db.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();
router.use(verifyToken);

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
  });
});

export default router;
