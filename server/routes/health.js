import { Router } from "express";

export function createHealthRouter() {
  const router = Router();
  router.get("/", (request, response) => {
    const boundaryReady = Boolean(request.app.locals.mmrBoundary);
    const databaseReady = Boolean(request.app.locals.databaseReady);
    response.json({
      status: "ok",
      mode: request.app.locals.config.demoMode ? "demo" : "production",
      services: {
        database: databaseReady ? "connected" : "disconnected",
        mmrBoundary: boundaryReady ? "configured" : "not-configured",
        googleMaps: request.app.locals.config.googleMapsKey ? "configured" : "not-configured",
      },
      capabilities: {
        demoFacilitySearch: request.app.locals.config.demoMode,
        accountAndReservationWrites: databaseReady && !request.app.locals.config.demoMode && boundaryReady,
        mapDisplay: boundaryReady && Boolean(request.app.locals.config.googleMapsKey),
      },
    });
  });
  return router;
}
