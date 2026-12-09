import { Router } from "express";
import { col } from "../config/db.js";
import { requireRole, verifyToken } from "../middleware/auth.js";
import { transactionPipeline } from "../utils/pipelines.js";

const router = Router();
router.use(verifyToken, requireRole("admin"));

router.get("/", async (_req, res) => {
  res.json(
    await col("transactions").aggregate(transactionPipeline()).toArray(),
  );
});

export default router;
