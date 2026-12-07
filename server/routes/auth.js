import { Router } from "express";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import { createAuthMiddleware } from "../middleware/auth.js";

const credentialsSchema = z.object({
  email: z.string().email().max(254).transform((value) => value.toLowerCase().trim()),
  password: z.string().min(10).max(128),
});
const registrationSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(80),
});

export function createAuthRouter({ config }) {
  const router = Router();
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: "draft-7", legacyHeaders: false });
  const requireAuth = createAuthMiddleware(config.jwtSecret);

  function setSession(user, response) {
    const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: "12h", issuer: "parkease-api" });
    response.cookie("parkease_token", token, {
      httpOnly: true,
      secure: config.nodeEnv === "production",
      sameSite: "strict",
      maxAge: 12 * 60 * 60 * 1000,
      path: "/",
    });
  }

  router.post("/register", limiter, async (request, response, next) => {
    if (config.demoMode || !request.app.locals.databaseReady) {
      return response.status(503).json({ error: "Account registration requires a connected MongoDB database. Demo mode is read-only." });
    }
    if (!config.jwtSecret) return response.status(503).json({ error: "Set JWT_SECRET before enabling account registration." });

    const parsed = registrationSchema.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0].message });
    try {
      const existing = await User.exists({ email: parsed.data.email });
      if (existing) return response.status(409).json({ error: "An account with this email already exists." });
      const passwordHash = await User.hashPassword(parsed.data.password);
      const user = await User.create({ ...parsed.data, passwordHash, role: "user" });
      setSession(user, response);
      return response.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
      if (error.code === 11000) return response.status(409).json({ error: "An account with this email already exists." });
      return next(error);
    }
  });

  router.post("/login", limiter, async (request, response, next) => {
    if (config.demoMode || !request.app.locals.databaseReady) {
      return response.status(503).json({ error: "Sign-in requires a connected MongoDB database. Demo mode is read-only." });
    }
    if (!config.jwtSecret) return response.status(503).json({ error: "Set JWT_SECRET before enabling sign-in." });
    const parsed = credentialsSchema.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: parsed.error.issues[0].message });

    try {
      const user = await User.findOne({ email: parsed.data.email }).select("+passwordHash");
      if (!user || !(await user.verifyPassword(parsed.data.password))) {
        return response.status(401).json({ error: "Email or password is incorrect." });
      }
      setSession(user, response);
      return response.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/logout", (_request, response) => {
    response.clearCookie("parkease_token", { httpOnly: true, sameSite: "strict", secure: config.nodeEnv === "production", path: "/" });
    return response.json({ message: "Signed out." });
  });

  router.get("/me", requireAuth, (request, response) => {
    response.json({ user: { id: request.user.id, name: request.user.name, email: request.user.email, role: request.user.role } });
  });

  return router;
}
