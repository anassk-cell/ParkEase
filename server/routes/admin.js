import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Booking from "../models/Booking.js";
import Facility from "../models/Facility.js";
import User from "../models/User.js";
import { createAuthMiddleware, requireRoles } from "../middleware/auth.js";

export function createAdminRouter({ config }) {
  const router = Router();
  const requireAuth = createAuthMiddleware(config.jwtSecret);
  router.use(requireAuth, requireRoles("admin"));

  router.get("/overview", async (request, response, next) => {
    if (!request.app.locals.databaseReady) return response.status(503).json({ error: "The admin dashboard requires a connected database." });
    try {
      const [users, facilities, bookings] = await Promise.all([
        User.countDocuments(),
        Facility.countDocuments(),
        Booking.countDocuments({ status: "confirmed" }),
      ]);
      return response.json({ users, facilities, confirmedBookings: bookings, boundaryReady: Boolean(request.app.locals.mmrBoundary) });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/users", async (request, response, next) => {
    if (!request.app.locals.databaseReady) return response.status(503).json({ error: "The admin dashboard requires a connected database." });
    try {
      const users = await User.find().select("name email role createdAt").sort({ createdAt: -1 }).limit(200).lean();
      return response.json({ users });
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/users/:userId/role", async (request, response, next) => {
    if (!request.app.locals.databaseReady) return response.status(503).json({ error: "The admin dashboard requires a connected database." });
    if (!mongoose.isValidObjectId(request.params.userId)) return response.status(400).json({ error: "A valid user ID is required." });
    const parsed = z.object({ role: z.enum(["user", "operator"]) }).safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: "Role must be user or operator." });
    if (request.params.userId === request.user.id) return response.status(409).json({ error: "You cannot change your own administrator role." });
    try {
      const user = await User.findByIdAndUpdate(request.params.userId, { role: parsed.data.role }, { new: true }).select("name email role");
      if (!user) return response.status(404).json({ error: "User not found." });
      return response.json({ user });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
