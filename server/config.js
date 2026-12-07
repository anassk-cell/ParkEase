export function getConfig(env = process.env) {
  const demoMode = env.DEMO_MODE !== "false";
  return {
    port: Number(env.PORT || 4000),
    nodeEnv: env.NODE_ENV || "development",
    clientOrigin: env.CLIENT_ORIGIN || "http://127.0.0.1:5173",
    mongoUri: env.MONGODB_URI || "",
    jwtSecret: env.JWT_SECRET || "",
    demoMode,
    mmrBoundaryPath: env.MMR_BOUNDARY_GEOJSON || "",
    googleMapsKey: env.GOOGLE_MAPS_API_KEY || env.VITE_GOOGLE_MAPS_API_KEY || "",
  };
}
