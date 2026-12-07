import { Router } from "express";
import { z } from "zod";
import Facility from "../models/Facility.js";
import { createAuthMiddleware, requireRoles } from "../middleware/auth.js";
import { pointIsInsideBoundary } from "../services/mmrBoundary.js";
import { demoFacilities } from "../data/demoFacilities.js";

const facilitySchema = z.object({
  name: z.string().trim().min(2).max(100),
  area: z.string().trim().min(2).max(80),
  address: z.string().trim().min(4).max(200),
  coordinates: z.tuple([
    z.number().min(-180).max(180),
    z.number().min(-90).max(90),
  ]),
  blocks: z.array(z.object({
    name: z.string().trim().min(1).max(30),
    spaces: z.number().int().min(1).max(100),
  })).min(1).max(30).refine(
    (blocks) => new Set(blocks.map((block) => block.name.toLowerCase())).size === blocks.length,
    "Block names must be unique within a facility.",
  ),
});

function publicFacility(facility) {
  const slots = facility.slots || [];
  return {
    id: facility.id || String(facility._id),
    name: facility.name,
    area: facility.area,
    address: facility.address,
    coordinates: facility.location.coordinates,
    totalSpaces: slots.length,
    availableSpaces: slots.filter((slot) => slot.status === "available").length,
    occupiedSpaces: slots.filter((slot) => slot.status === "occupied").length,
    reservedSpaces: slots.filter((slot) => slot.status === "reserved").length,
    availableSlotNumbers: slots.filter((slot) => slot.status === "available").map((slot) => slot.number),
    slots: slots.map((slot) => ({ number: slot.number, block: slot.block, status: slot.status })),
    dataMode: "LIVE",
    bookable: facility.status === "active",
  };
}

export function createFacilitiesRouter({ config }) {
  const router = Router();
  const requireAuth = createAuthMiddleware(config.jwtSecret);

  router.get("/", async (request, response, next) => {
    const area = typeof request.query.area === "string" ? request.query.area.trim().slice(0, 80) : "";
    const queryText = typeof request.query.q === "string" ? request.query.q.trim().slice(0, 100) : "";
    if (config.demoMode) {
      const query = queryText.toLowerCase();
      const facilities = demoFacilities.filter((facility) => (
        (!area || area === "all" || facility.area.toLowerCase() === area.toLowerCase())
        && (!query || `${facility.name} ${facility.area} ${facility.address}`.toLowerCase().includes(query))
      ));
      return response.json({ facilities, dataMode: "DEMO", geofenceEnforced: false });
    }

    const boundary = request.app.locals.mmrBoundary;
    if (!boundary) return response.status(503).json({ error: "Facility search is unavailable until an official MMR boundary GeoJSON is configured." });
    if (!request.app.locals.databaseReady) return response.status(503).json({ error: "The facility database is not connected." });
    try {
      const filter = {
        status: "active",
        location: { $geoWithin: { $geometry: boundary.geometry } },
      };
      if (area) filter.area = area;
      if (queryText) filter.$text = { $search: queryText };
      const records = await Facility.find(filter).limit(100).lean();
      const facilities = records
        .filter((facility) => pointIsInsideBoundary(boundary, facility.location.coordinates))
        .map((facility) => publicFacility(facility));
      return response.json({ facilities, dataMode: "LIVE", geofenceEnforced: true });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/", requireAuth, requireRoles("operator", "admin"), async (request, response, next) => {
    if (config.demoMode) return response.status(503).json({ error: "Facility registration is disabled in read-only demo mode." });
    const boundary = request.app.locals.mmrBoundary;
    if (!boundary) return response.status(503).json({ error: "Facility registration is blocked until an authoritative MMR boundary is configured." });
    if (!request.app.locals.databaseReady) return response.status(503).json({ error: "The facility database is not connected." });
    const parsed = facilitySchema.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0].message });
    if (!pointIsInsideBoundary(boundary, parsed.data.coordinates)) {
      return response.status(422).json({ error: "This facility location is outside the configured MMR boundary." });
    }

    try {
      const slots = parsed.data.blocks.flatMap((block) => Array.from(
        { length: block.spaces },
        (_value, index) => ({ number: `${block.name}-${String(index + 1).padStart(2, "0")}`, block: block.name }),
      ));
      const facility = await Facility.create({
        name: parsed.data.name,
        area: parsed.data.area,
        address: parsed.data.address,
        location: { type: "Point", coordinates: parsed.data.coordinates },
        operatorId: request.user.id,
        slots,
      });
      return response.status(201).json({ facility: publicFacility(facility) });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/mine", requireAuth, requireRoles("operator", "admin"), async (request, response, next) => {
    if (!request.app.locals.databaseReady) return response.status(503).json({ error: "The facility database is not connected." });
    const boundary = request.app.locals.mmrBoundary;
    if (!boundary) return response.status(503).json({ error: "Facility management is blocked until an authoritative MMR boundary is configured." });
    try {
      const filter = {
        location: { $geoWithin: { $geometry: boundary.geometry } },
      };
      if (request.user.role !== "admin") filter.operatorId = request.user.id;
      const records = await Facility.find(filter).sort({ createdAt: -1 }).limit(100).lean();
      const facilities = records
        .filter((facility) => pointIsInsideBoundary(boundary, facility.location.coordinates))
        .map(publicFacility);
      return response.json({ facilities });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/:facilityId", async (request, response, next) => {
    if (config.demoMode) {
      const facility = demoFacilities.find((item) => item.id === request.params.facilityId);
      if (!facility) return response.status(404).json({ error: "Facility not found." });
      return response.json({ facility });
    }
    if (!request.app.locals.mmrBoundary) {
      return response.status(503).json({ error: "Facility details are unavailable until an official MMR boundary is configured." });
    }
    if (!request.app.locals.databaseReady) return response.status(503).json({ error: "The facility database is not connected." });
    try {
      const facility = await Facility.findOne({
        _id: request.params.facilityId,
        status: "active",
        location: { $geoWithin: { $geometry: request.app.locals.mmrBoundary.geometry } },
      }).lean();
      if (!facility || !pointIsInsideBoundary(request.app.locals.mmrBoundary, facility.location.coordinates)) {
        return response.status(404).json({ error: "Facility not found within the MMR boundary." });
      }
      return response.json({ facility: publicFacility(facility) });
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/:facilityId/slots/:slotNumber", requireAuth, requireRoles("operator", "admin"), async (request, response, next) => {
    if (config.demoMode) return response.status(503).json({ error: "Facility updates are disabled in read-only demo mode." });
    if (!request.app.locals.databaseReady) return response.status(503).json({ error: "The facility database is not connected." });
    const boundary = request.app.locals.mmrBoundary;
    if (!boundary) return response.status(503).json({ error: "Facility updates are blocked until an authoritative MMR boundary is configured." });
    const status = z.enum(["available", "occupied"]).safeParse(request.body?.status);
    if (!status.success) return response.status(400).json({ error: "Slot status must be available or occupied." });
    try {
      const filter = { _id: request.params.facilityId };
      if (request.user.role !== "admin") filter.operatorId = request.user.id;
      const facility = await Facility.findOneAndUpdate(
        {
          ...filter,
          location: { $geoWithin: { $geometry: boundary.geometry } },
          slots: { $elemMatch: { number: request.params.slotNumber, status: { $in: ["available", "occupied"] } } },
        },
        { $set: { "slots.$.status": status.data, "slots.$.bookingId": null } },
        { new: true },
      );
      if (!facility) {
        const existingFacility = await Facility.findOne(filter).select("slots").lean();
        if (!existingFacility) return response.status(404).json({ error: "Facility not found." });
        const existingSlot = existingFacility.slots.find((item) => item.number === request.params.slotNumber);
        if (!existingSlot) return response.status(404).json({ error: "Parking slot not found." });
        if (existingSlot.status === "reserved") return response.status(409).json({ error: "A reserved slot cannot be changed manually." });
        return response.status(409).json({ error: "This facility is outside the configured MMR boundary or the slot changed. Refresh and retry." });
      }
      if (!pointIsInsideBoundary(boundary, facility.location.coordinates)) {
        return response.status(422).json({ error: "This facility is outside the configured MMR boundary." });
      }
      const slot = facility.slots.find((item) => item.number === request.params.slotNumber);
      if (!slot) return response.status(404).json({ error: "Parking slot not found." });
      return response.json({ facility: publicFacility(facility) });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

export { publicFacility };
