import { Router } from "express";
import { z } from "zod";

const estimateSchema = z.object({
  distanceKm: z.number().positive().max(100),
  traffic: z.enum(["light", "moderate", "heavy"]),
});

export function createEtaRouter() {
  const router = Router();
  router.post("/estimate", (request, response) => {
    const parsed = estimateSchema.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0].message });
    const factors = { light: 1, moderate: 1.5, heavy: 2.2 };
    const minutes = Math.max(1, Math.round((parsed.data.distanceKm / 24) * 60 * factors[parsed.data.traffic]));
    return response.json({
      minutes,
      source: "demo-estimate",
      isLive: false,
      notice: "Illustrative estimate only. No live routing, traffic, or production ETA model was used.",
    });
  });
  return router;
}
