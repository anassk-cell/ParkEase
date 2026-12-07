import { Router } from "express";
import Facility from "../models/Facility.js";
import { pointIsInsideBoundary } from "../services/mmrBoundary.js";

export function createGeoRouter() {
  const router = Router();
  router.get("/boundary", async (request, response, next) => {
    const boundary = request.app.locals.mmrBoundary;
    if (!boundary) return response.status(503).json({ error: "Map is disabled until an authoritative MMR boundary GeoJSON is configured." });
    if (!request.app.locals.config.googleMapsKey) {
      return response.status(503).json({ error: "Map is disabled until a restricted Google Maps browser key is configured." });
    }
    if (!request.app.locals.databaseReady) {
      return response.json({ boundary, facilities: [], dataMode: request.app.locals.config.demoMode ? "DEMO" : "LIVE" });
    }
    try {
      const facilities = await Facility.find({
        status: "active",
        location: { $geoWithin: { $geometry: boundary.geometry } },
      }).limit(200).lean();
      const visible = facilities
        .filter((facility) => pointIsInsideBoundary(boundary, facility.location.coordinates))
        .map((facility) => ({
          id: String(facility._id),
          name: facility.name,
          area: facility.area,
          coordinates: facility.location.coordinates,
          availableSpaces: facility.slots.filter((slot) => slot.status === "available").length,
        }));
      return response.json({ boundary, facilities: visible, dataMode: "LIVE" });
    } catch (error) {
      return next(error);
    }
  });
  return router;
}
