import mmrGeoJson from '../data/mmrBoundary.json';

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

export const MMR_QUICK_LOCALITIES = [
  'BKC',
  'Dadar',
  'Andheri',
  'Thane',
  'Vashi',
  'Kalyan',
  'Panvel',
  'Mira Road',
  'Vasai',
  'Bhiwandi',
];

export const OUT_OF_REGION_CITIES = [
  'pune',
  'nashik',
  'nagpur',
  'delhi',
  'new delhi',
  'bengaluru',
  'bangalore',
  'hyderabad',
  'chennai',
  'kolkata',
  'ahmedabad',
  'surat',
  'jaipur',
  'goa',
  'aurangabad',
  'solapur',
  'lonavala',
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
    if (!pointInRing(numLng, numLat, geom.coordinates[0])) return false;
    for (let h = 1; h < geom.coordinates.length; h++) {
      if (pointInRing(numLng, numLat, geom.coordinates[h])) return false;
    }
    return true;
  }
  return false;
}

export function detectOutOfRegionQuery(query = '') {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  return OUT_OF_REGION_CITIES.find((c) => q === c || q.includes(c)) || null;
}

export function getMmrGeoJson() {
  return mmrGeoJson;
}
