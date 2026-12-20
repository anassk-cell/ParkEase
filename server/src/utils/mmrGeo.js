import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const boundaryPath = path.resolve(__dirname, '../data/mmrBoundary.json');
const mmrGeoJson = JSON.parse(fs.readFileSync(boundaryPath, 'utf8'));

export const MMR_FEATURE = mmrGeoJson.features[0];
export const MMR_BBOX = MMR_FEATURE.bbox; // [minLng, minLat, maxLng, maxLat]

export const MMR_SUBREGIONS = [
  'Mumbai City',
  'Mumbai Suburban',
  'Thane',
  'Navi Mumbai',
  'Kalyan-Dombivli',
  'Bhiwandi',
  'Mira-Bhayandar',
  'Vasai-Virar',
  'Panvel',
  'Ulhasnagar',
  'Ambernath',
  'Badlapur',
];

export const MMR_LOCALITY_KEYWORDS = [
  'mumbai', 'bandra', 'bkc', 'andheri', 'dadar', 'lower parel', 'colaba', 'churchgate',
  'nariman point', 'powai', 'borivali', 'kandivali', 'malad', 'goregaon', 'chembur',
  'ghatkopar', 'kurla', 'sion', 'matunga', 'worli', 'juhu', 'santacruz', 'vile parle',
  'thane', 'ghodbunder', 'majiwada', 'navi mumbai', 'vashi', 'nerul', 'belapur', 'kharghar',
  'airoli', 'turbhe', 'seawoods', 'panvel', 'kalyan', 'dombivli', 'bhiwandi',
  'mira', 'bhayandar', 'mira road', 'vasai', 'virar', 'ulhasnagar', 'ambernath',
  'badlapur', 'uran', 'kalwa', 'mulund', 'bhandup', 'byculla', 'fort', 'wadala',
];

export const OUT_OF_REGION_CITIES = [
  'pune', 'nashik', 'nagpur', 'delhi', 'new delhi', 'bengaluru', 'bangalore',
  'hyderabad', 'chennai', 'kolkata', 'ahmedabad', 'surat', 'jaipur', 'goa',
  'aurangabad', 'solapur', 'kolhapur', 'satara', 'lonavala', 'san francisco',
  'oakland', 'san jose',
];

function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Authoritative ray-casting point-in-polygon check against the 6,068-vertex
 * OpenStreetMap / MMRDA Mumbai Metropolitan Region GeoJSON boundary.
 */
export function isPointInMmr(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (Number.isNaN(numLat) || Number.isNaN(numLng)) return false;

  const [minLng, minLat, maxLng, maxLat] = MMR_BBOX;
  if (numLng < minLng || numLng > maxLng || numLat < minLat || numLat > maxLat) {
    return false;
  }

  const geom = MMR_FEATURE.geometry;
  if (geom.type === 'Polygon') {
    const outer = geom.coordinates[0];
    if (!pointInRing(numLng, numLat, outer)) return false;
    for (let h = 1; h < geom.coordinates.length; h++) {
      if (pointInRing(numLng, numLat, geom.coordinates[h])) return false;
    }
    return true;
  }

  if (geom.type === 'MultiPolygon') {
    return geom.coordinates.some((poly) => {
      if (!pointInRing(numLng, numLat, poly[0])) return false;
      for (let h = 1; h < poly.length; h++) {
        if (pointInRing(numLng, numLat, poly[h])) return false;
      }
      return true;
    });
  }

  return false;
}

export function isOutOfRegionSearch(query = '') {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const matched = OUT_OF_REGION_CITIES.find((city) => q === city || q.includes(city));
  return matched || null;
}

export function getMmrGeoJson() {
  return mmrGeoJson;
}
