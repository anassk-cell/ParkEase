import fs from "node:fs";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";

function isPosition(position) {
  return Array.isArray(position)
    && position.length >= 2
    && Number.isFinite(position[0])
    && Number.isFinite(position[1])
    && position[0] >= -180
    && position[0] <= 180
    && position[1] >= -90
    && position[1] <= 90;
}

function extractPolygonGeometry(input) {
  if (!input || typeof input !== "object") throw new Error("Boundary GeoJSON must be an object.");
  if (input.type === "Feature") return extractPolygonGeometry(input.geometry);
  if (input.type === "FeatureCollection") {
    if (!Array.isArray(input.features) || input.features.length === 0) {
      throw new Error("Boundary FeatureCollection must contain at least one feature.");
    }
    const geometries = input.features.map((feature) => extractPolygonGeometry(feature));
    const coordinates = geometries.flatMap((geometry) => (
      geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates
    ));
    return { type: "MultiPolygon", coordinates };
  }
  if (input.type !== "Polygon" && input.type !== "MultiPolygon") {
    throw new Error("Boundary must contain Polygon or MultiPolygon geometry.");
  }
  if (!Array.isArray(input.coordinates) || input.coordinates.length === 0) {
    throw new Error("Boundary polygon coordinates are missing.");
  }
  const polygons = input.type === "Polygon" ? [input.coordinates] : input.coordinates;
  for (const polygon of polygons) {
    if (!Array.isArray(polygon) || polygon.length === 0) throw new Error("Boundary polygon has no rings.");
    for (const ring of polygon) {
      if (!Array.isArray(ring) || ring.length < 4 || !ring.every(isPosition)) {
        throw new Error("Every boundary ring must have at least four valid longitude/latitude positions.");
      }
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        throw new Error("Boundary rings must be closed.");
      }
    }
  }
  return input;
}

export function normalizeBoundary(input) {
  const geometry = extractPolygonGeometry(input);
  return { type: "Feature", properties: {}, geometry };
}

export function loadBoundary(filePath) {
  if (!filePath) return null;
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    throw new Error(`Could not read MMR boundary GeoJSON at "${filePath}": ${error.message}`);
  }
  return normalizeBoundary(parsed);
}

export function pointIsInsideBoundary(boundary, coordinates) {
  if (!boundary) return false;
  if (!Array.isArray(coordinates) || !isPosition(coordinates)) return false;
  return booleanPointInPolygon(
    { type: "Feature", properties: {}, geometry: { type: "Point", coordinates } },
    boundary,
    { ignoreBoundary: false },
  );
}
