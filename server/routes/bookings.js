import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Booking from "../models/Booking.js";
import Facility from "../models/Facility.js";
import { createAuthMiddleware } from "../middleware/auth.js";
import { pointIsInsideBoundary } from "../services/mmrBoundary.js";

const createBookingSchema = z.object({
  facilityId: z.string().regex(/^[a-f\d]{24}$/i, "A valid facility ID is required."),
  slotNumber: z.string().trim().min(1).max(40),
  startsAt: z.string().datetime().optional(),
  durationHours: z.number().int().min(1).max(12).default(2),
});

export function createBookingsRouter({ config }) {
  const router = Router();
  const requireAuth = createAuthMiddleware(config.jwtSecret);

  router.get("/mine", requireAuth, async (request, response, next) => {
    if (config.demoMode || !request.app.locals.databaseReady) {
      return response.status(503).json({ error: "Booking history requires a connected database; demo mode has no real reservations." });
    }
    try {
      const bookings = await Booking.find({ userId: request.user.id })
        .populate("facilityId", "name area address")
        .sort({ startsAt: -1 })
        .limit(100)
        .lean();
      return response.json({ bookings });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/", requireAuth, async (request, response, next) => {
    if (config.demoMode) return response.status(503).json({ error: "Demo mode is read-only. No parking slot can be reserved." });
    const boundary = request.app.locals.mmrBoundary;
    if (!boundary) return response.status(503).json({ error: "Reservations are blocked until the official MMR boundary is configured." });
    if (!request.app.locals.databaseReady) return response.status(503).json({ error: "The booking database is not connected." });
    const parsed = createBookingSchema.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0].message });

    const startsAt = parsed.data.startsAt ? new Date(parsed.data.startsAt) : new Date();
    const now = Date.now();
    if (startsAt.getTime() < now - 60_000 || startsAt.getTime() > now + 90 * 24 * 60 * 60 * 1000) {
      return response.status(400).json({ error: "Choose a start time from now through the next 90 days." });
    }
    const endsAt = new Date(startsAt.getTime() + parsed.data.durationHours * 60 * 60 * 1000);
    const bookingId = new mongoose.Types.ObjectId();

    try {
      const facility = await Facility.findOneAndUpdate(
        {
          _id: parsed.data.facilityId,
          status: "active",
          location: { $geoWithin: { $geometry: boundary.geometry } },
          slots: { $elemMatch: { number: parsed.data.slotNumber, status: "available" } },
        },
        { $set: { "slots.$.status": "reserved", "slots.$.bookingId": bookingId } },
        { new: true },
      );
      if (!facility) return response.status(409).json({ error: "That slot is no longer available. Refresh facility availability and choose another." });
      if (!pointIsInsideBoundary(boundary, facility.location.coordinates)) {
        await Facility.updateOne(
          { _id: facility.id, "slots.bookingId": bookingId },
          { $set: { "slots.$.status": "available", "slots.$.bookingId": null } },
        );
        return response.status(422).json({ error: "This facility is outside the configured MMR boundary." });
      }

      try {
        const booking = await Booking.create({
          _id: bookingId,
          userId: request.user.id,
          facilityId: facility.id,
          slotNumber: parsed.data.slotNumber,
          block: facility.slots.find((slot) => slot.number === parsed.data.slotNumber)?.block || "Unassigned",
          startsAt,
          endsAt,
        });
        return response.status(201).json({ booking });
      } catch (error) {
        await Facility.updateOne(
          { _id: facility.id, "slots.bookingId": bookingId },
          { $set: { "slots.$.status": "available", "slots.$.bookingId": null } },
        );
        throw error;
      }
    } catch (error) {
      return next(error);
    }
  });

  router.delete("/:bookingId", requireAuth, async (request, response, next) => {
    if (config.demoMode || !request.app.locals.databaseReady) {
      return response.status(503).json({ error: "Booking changes require a connected database and are unavailable in demo mode." });
    }
    if (!mongoose.isValidObjectId(request.params.bookingId)) {
      return response.status(400).json({ error: "A valid booking ID is required." });
    }
    try {
      const booking = await Booking.findOneAndUpdate(
        { _id: request.params.bookingId, userId: request.user.id, status: "confirmed", startsAt: { $gt: new Date() } },
        { $set: { status: "cancelled" } },
        { new: true },
      );
      if (!booking) return response.status(404).json({ error: "Upcoming booking not found or it can no longer be cancelled." });
      await Facility.updateOne(
        { _id: booking.facilityId, "slots.number": booking.slotNumber, "slots.bookingId": booking.id },
        { $set: { "slots.$.status": "available", "slots.$.bookingId": null } },
      );
      return response.json({ booking });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
