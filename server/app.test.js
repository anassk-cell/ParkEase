import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./app.js";

const config = {
  port: 4000,
  nodeEnv: "test",
  clientOrigin: "http://127.0.0.1:5173",
  mongoUri: "",
  jwtSecret: "",
  demoMode: true,
  mmrBoundaryPath: "",
  googleMapsKey: "",
};
let server;
let baseUrl;

before(async () => {
  server = createApp({ config }).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("health reports read-only demo capabilities and missing production services", async () => {
  const response = await fetch(`${baseUrl}/health`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.mode, "demo");
  assert.equal(body.services.mmrBoundary, "not-configured");
  assert.equal(body.capabilities.demoFacilitySearch, true);
  assert.equal(body.capabilities.accountAndReservationWrites, false);
  assert.equal(body.capabilities.mapDisplay, false);
});

test("demo facility search filters only the labelled sample records", async () => {
  const response = await fetch(`${baseUrl}/facilities?area=Thane`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.dataMode, "DEMO");
  assert.equal(body.geofenceEnforced, false);
  assert.equal(body.facilities.length, 1);
  assert.equal(body.facilities[0].area, "Thane");
  assert.equal(body.facilities[0].bookable, false);
});

test("ETA endpoint validates input and marks computed times as estimates", async () => {
  const response = await fetch(`${baseUrl}/eta/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ distanceKm: 5, traffic: "moderate" }),
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.minutes, 19);
  assert.equal(body.source, "demo-estimate");
  assert.equal(body.isLive, false);

  const invalid = await fetch(`${baseUrl}/eta/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ distanceKm: 500, traffic: "unknown" }),
  });
  assert.equal(invalid.status, 400);
});

test("map and booking writes fail closed without verified MMR data", async () => {
  const mapResponse = await fetch(`${baseUrl}/geo/boundary`);
  assert.equal(mapResponse.status, 503);
  assert.match((await mapResponse.json()).error, /authoritative MMR boundary/);

  const bookingResponse = await fetch(`${baseUrl}/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ facilityId: "507f1f77bcf86cd799439011", slotNumber: "A-01" }),
  });
  assert.equal(bookingResponse.status, 401);
});
