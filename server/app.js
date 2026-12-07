import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAuthRouter } from "./routes/auth.js";
import { createAdminRouter } from "./routes/admin.js";
import { createBookingsRouter } from "./routes/bookings.js";
import { createEtaRouter } from "./routes/eta.js";
import { createFacilitiesRouter } from "./routes/facilities.js";
import { createGeoRouter } from "./routes/geo.js";
import { createHealthRouter } from "./routes/health.js";

export function createApp({ config, mmrBoundary = null }) {
  const app = express();
  app.disable("x-powered-by");
  app.locals.config = config;
  app.locals.mmrBoundary = mmrBoundary;
  app.locals.databaseReady = false;

  app.use(helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://maps.googleapis.com", "https://maps.gstatic.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "https://maps.googleapis.com", "https://maps.gstatic.com"],
        connectSrc: ["'self'", "https://maps.googleapis.com", "https://maps.gstatic.com"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
  }));
  app.use(cors({
    origin: config.clientOrigin,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type"],
  }));
  app.use(express.json({ limit: "32kb" }));
  app.use(cookieParser());
  app.use("/api", rateLimit({ windowMs: 60 * 1000, limit: 180, standardHeaders: "draft-7", legacyHeaders: false }));

  app.use("/api/health", createHealthRouter());
  app.use("/api/auth", createAuthRouter({ config }));
  app.use("/api/facilities", createFacilitiesRouter({ config }));
  app.use("/api/bookings", createBookingsRouter({ config }));
  app.use("/api/eta", createEtaRouter());
  app.use("/api/geo", createGeoRouter());
  app.use("/api/admin", createAdminRouter({ config }));

  app.use("/api", (_request, response) => response.status(404).json({ error: "API endpoint not found." }));
  if (config.nodeEnv === "production") {
    const distPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
    app.use(express.static(distPath, { index: false, maxAge: "1h" }));
    app.get("*", (_request, response) => response.sendFile(path.join(distPath, "index.html")));
  }
  app.use((error, _request, response, _next) => {
    console.error("API request failed:", error);
    if (response.headersSent) return;
    if (error.name === "ValidationError") return response.status(400).json({ error: error.message });
    if (error.name === "CastError") return response.status(400).json({ error: "Invalid resource identifier." });
    return response.status(500).json({ error: "An unexpected server error occurred." });
  });
  return app;
}
