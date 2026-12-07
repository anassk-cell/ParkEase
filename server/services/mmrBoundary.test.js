import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBoundary, pointIsInsideBoundary } from "./mmrBoundary.js";

const square = {
  type: "Feature",
  properties: {},
  geometry: {
    type: "Polygon",
    coordinates: [[[72, 18], [73, 18], [73, 19], [72, 19], [72, 18]]],
  },
};

test("normalizes polygon and checks coordinates in longitude/latitude order", () => {
  const boundary = normalizeBoundary(square);
  assert.equal(pointIsInsideBoundary(boundary, [72.5, 18.5]), true);
  assert.equal(pointIsInsideBoundary(boundary, [75, 20]), false);
  assert.equal(pointIsInsideBoundary(boundary, [72.5]), false);
});

test("includes edge points and rejects unsupported boundary geometry", () => {
  const boundary = normalizeBoundary(square);
  assert.equal(pointIsInsideBoundary(boundary, [72, 18.5]), true);
  assert.throws(() => normalizeBoundary({ type: "Point", coordinates: [72.5, 18.5] }), /Polygon or MultiPolygon/);
});

test("converts Polygon features into a MultiPolygon without widening them", () => {
  const boundary = normalizeBoundary({
    type: "FeatureCollection",
    features: [square, {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [[[74, 18], [75, 18], [75, 19], [74, 19], [74, 18]]],
      },
    }],
  });
  assert.equal(boundary.geometry.type, "MultiPolygon");
  assert.equal(pointIsInsideBoundary(boundary, [72.5, 18.5]), true);
  assert.equal(pointIsInsideBoundary(boundary, [74.5, 18.5]), true);
  assert.equal(pointIsInsideBoundary(boundary, [73.5, 18.5]), false);
});
