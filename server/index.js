import "dotenv/config";
import mongoose from "mongoose";
import { getConfig } from "./config.js";
import { createApp } from "./app.js";
import { loadBoundary } from "./services/mmrBoundary.js";
import User from "./models/User.js";
import { expireEndedBookings } from "./services/bookingExpiry.js";

const config = getConfig();
const mmrBoundary = loadBoundary(config.mmrBoundaryPath);
const app = createApp({ config, mmrBoundary });

async function createBootstrapAdmin() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email && !password) return;
  if (!email || !password || password.length < 16) {
    throw new Error("Set both BOOTSTRAP_ADMIN_EMAIL and a BOOTSTRAP_ADMIN_PASSWORD of at least 16 characters.");
  }
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
    }
    return;
  }
  const passwordHash = await User.hashPassword(password);
  await User.create({ name: "ParkEase Administrator", email, passwordHash, role: "admin" });
}

async function start() {
  if (config.nodeEnv === "production" && (!config.jwtSecret || config.jwtSecret.length < 32)) {
    throw new Error("Production requires a JWT_SECRET of at least 32 characters.");
  }
  if (!config.demoMode && config.mongoUri) {
    await mongoose.connect(config.mongoUri);
    app.locals.databaseReady = true;
    await createBootstrapAdmin();
    try {
      await expireEndedBookings();
    } catch (error) {
      console.error("Could not reconcile expired reservations during startup:", error);
    }
    console.log("MongoDB connected.");
  } else if (!config.demoMode) {
    throw new Error("MONGODB_URI is required when DEMO_MODE=false.");
  } else {
    console.warn("DEMO_MODE is enabled: sample facility search works; accounts and slot bookings are read-only.");
  }

  const host = process.env.HOST || (config.nodeEnv === "production" ? "0.0.0.0" : "127.0.0.1");
  const server = app.listen(config.port, host, () => {
    console.log(`ParkEase API listening on http://${host}:${config.port}`);
    console.log(mmrBoundary ? "MMR boundary loaded." : "MMR boundary not configured; geospatial writes are disabled.");
  });
  let expiryTimer;
  if (!config.demoMode && app.locals.databaseReady) {
    expiryTimer = setInterval(() => {
      expireEndedBookings().catch((error) => console.error("Could not expire ended reservations:", error));
    }, 60_000);
    expiryTimer.unref();
  }

  async function shutdown(signal) {
    console.log(`${signal} received; closing ParkEase API.`);
    if (expiryTimer) clearInterval(expiryTimer);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  }
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error) => {
  console.error("ParkEase API failed to start:", error);
  process.exitCode = 1;
});
