import { Router } from "express";
import type { Document, Sort } from "mongodb";
import { col, mustId } from "../config/db.js";
import { CATEGORIES } from "../utils/constants.js";
import { HttpError, escapeRegex } from "../utils/http.js";

const router = Router();

// GET /api/services?search=&category=&sort=price_asc|price_desc&limit=
router.get("/", async (req, res) => {
  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim().slice(0, 60)
      : "";
  const category =
    typeof req.query.category === "string" ? req.query.category : "";
  const sortKey = req.query.sort;

  const filter: Document = { status: "active" };
  if (search)
    filter.serviceName = { $regex: escapeRegex(search), $options: "i" };
  if ((CATEGORIES as readonly string[]).includes(category))
    filter.category = category;

  const sort: Sort =
    sortKey === "price_asc"
      ? { price: 1 }
      : sortKey === "price_desc"
        ? { price: -1 }
        : { createdAt: -1 };
  const limit = Math.min(Number(req.query.limit) || 100, 100);

  res.json(
    await col("services").find(filter).sort(sort).limit(limit).toArray(),
  );
});

router.get("/:id", async (req, res) => {
  const service = await col("services").findOne({
    _id: mustId(req.params.id, "service ID"),
    status: "active",
  });
  if (!service)
    throw new HttpError(404, "Service not found or currently unavailable");
  res.json(service);
});

export default router;
