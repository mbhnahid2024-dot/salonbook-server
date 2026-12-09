import { z } from "zod";
import { CATEGORIES } from "./constants.js";

export const serviceSchema = z.object({
  serviceName: z.string().trim().min(2, "Service name is required").max(100),
  category: z.enum(CATEGORIES, { message: "Please select a valid category" }),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(1000),
  price: z.coerce
    .number({ message: "Price must be a number" })
    .positive("Price must be a positive number"),
  duration: z.coerce
    .number({ message: "Duration must be a number" })
    .int()
    .positive("Duration must be a positive number"),
  image: z.string().url("Service image is required"),
  status: z.enum(["active", "inactive"]).default("active"),
});
