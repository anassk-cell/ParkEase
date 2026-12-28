import { useMemo, useState } from 'react';
import boundary from '../data/mmrBoundary.json';
import facilities from '../data/mmrFacilities.json';

const FEATURE = boundary.features[0];
const RING = FEATURE.geometry.coordinates[0];
const [MIN_LNG, MIN_LAT, MAX_LNG, MAX_LAT] = FEATURE.bbox;

const PAD = 26;
const WIDTH = 640;
const MID_LAT = (MIN_LAT + MAX_LAT) / 2;
const KX = Math.cos((MID_LAT * Math.PI) / 180); // keep true shape at this latitude
const SCALE = (WIDTH - PAD * 2) / ((MAX_LNG - MIN_LNG) * KX);
const HEIGHT = Math.round((MAX_LAT - MIN_LAT) * SCALE + PAD * 2);

function project(lng, lat) {
  return {
    x: PAD + (lng - MIN_LNG) * KX * SCALE,
    y: HEIGHT - PAD - (lat - MIN_LAT) * SCALE,
  };
}

function pointInRing(lng, lat) {
  let inside = false;
  for (let i = 0, j = RING.length - 1; i < RING.length; j = i, i += 1) {
    const [xi, yi] = RING[i];
    const [xj, yj] = RING[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi) inside = !inside;
  }
  return inside;
}

const MAP = (() => {
  const pts = RING.map(([lng, lat]) => project(lng, lat));
  const path = `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z`;

  // Graticule every 0.2 degrees.
  const lines = [];
  for (let lng = 72.8; lng <= 73.4; lng += 0.2) {
    const a = project(lng, MIN_LAT);
    const b = project(lng, MAX_LAT);
    lines.push({ key: `v${lng}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y, label: `${lng.toFixed(1)}°E`, lx: a.x + 4, ly: HEIGHT - 8 });
  }
  for (let lat = 18.8; lat <= 19.5; lat += 0.2) {
    const a = project(MIN_LNG, lat);
    const b = project(MAX_LNG, lat);
    lines.push({ key: `h${lat}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y, label: `${lat.toFixed(1)}°N`, lx: 6, ly: a.y - 4 });
  }

  const pins = facilities.map((f) => {
    const p = project(f.lng, f.lat);
    return { ...f, x: p.x, y: p.y, inside: pointInRing(f.lng, f.lat) };
  });

  return { path, lines, pins };
})();

const TOTAL_BAYS = MAP.pins.reduce((sum, f) => sum + f.totalBays, 0);
const FREE_BAYS = MAP.pins.reduce((sum, f) => sum + f.freeBays, 0);

export default function MmrMap() {
  const [selectedCode, setSelectedCode] = useState(MAP.pins[0].code);
  const selected = useMemo(() => MAP.pins.find((p) => p.code === selectedCode) ?? MAP.pins[0], [selectedCode]);
  const selPos = project(selected.lng, selected.lat);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      {/* Map */}
      <div className="rounded-[24px] p-4 sm:p-5 sheet">
        <div className="relative">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`Map of the Mumbai Metropolitan Region boundary with ${MAP.pins.length} ParkEase hubs`}
          >
            <defs>
              <linearGradient id="mmr-fill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1b3f6e" stopOpacity="0.6" />
                <stop offset="55%" stopColor="#0d2138" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#062019" stopOpacity="0.6" />
              </linearGradient>
              <filter id="mmr-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {MAP.lines.map((l) => (
              <g key={l.key}>
                <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="rgba(160,190,230,0.14)" strokeWidth="1" strokeDasharray="3 6" />
                <text x={l.lx} y={l.ly} fontSize="14" fill="rgba(170,190,220,0.78)" fontFamily="JetBrains Mono, monospace">
                  {l.label}
                </text>
              </g>
            ))}

            <path d={MAP.path} fill="url(#mmr-fill)" stroke="#2ee6a6" strokeWidth="2" strokeLinejoin="round" filter="url(#mmr-glow)" />

            {/* Selected pin guide lines to the axes */}
            <line x1={selPos.x} y1={selPos.y} x2={selPos.x} y2={HEIGHT - PAD} stroke="rgba(46,230,166,0.45)" strokeWidth="1" strokeDasharray="2 4" />
            <line x1={selPos.x} y1={selPos.y} x2={PAD} y2={selPos.y} stroke="rgba(46,230,166,0.45)" strokeWidth="1" strokeDasharray="2 4" />
          </svg>

          {MAP.pins.map((f) => {
            const isSel = f.code === selected.code;
            return (
              <button
                key={f.code}
                type="button"
                onClick={() => setSelectedCode(f.code)}
                aria-label={`Show ${f.name}, ${f.subRegion}`}
                aria-pressed={isSel}
                className="group absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
                style={{ left: `${(f.x / WIDTH) * 100}%`, top: `${(f.y / HEIGHT) * 100}%` }}
              >
                <span
                  className={`block rounded-full transition-[scale,background-color,box-shadow] duration-200 group-hover:scale-125 ${
                    isSel
                      ? 'h-3.5 w-3.5 bg-glow shadow-[0_0_0_5px_rgba(46,230,166,0.22),0_0_22px_rgba(46,230,166,0.9)]'
                      : 'h-2.5 w-2.5 bg-[#8fd9ff] shadow-[0_0_0_3px_rgba(143,217,255,0.18),0_0_12px_rgba(143,217,255,0.6)]'
                  }`}
                />
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-mist">
          Boundary: Mumbai Metropolitan Region, OpenStreetMap relation 13312356 (ODbL). Hubs: ParkEase demo seed,{' '}
          {MAP.pins.length} of {MAP.pins.length} inside the boundary.
        </p>
      </div>

      {/* Hub list + details */}
      <div className="flex flex-col gap-4">
        <div className="rounded-[24px] p-3 sheet">
          <ul className="flex max-h-[300px] flex-col gap-1 overflow-y-auto pr-1" aria-label="ParkEase hubs">
            {MAP.pins.map((f) => {
              const isSel = f.code === selected.code;
              return (
                <li key={f.code}>
                  <button
                    type="button"
                    onClick={() => setSelectedCode(f.code)}
                    aria-pressed={isSel}
                    className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-[14px] px-3 py-2 text-left transition-colors duration-200 ${
                      isSel ? 'bg-glow/[0.12] text-white' : 'text-fog hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{f.name}</span>
                      <span className="block text-xs text-mist">
                        {f.subRegion} · {f.locality}
                      </span>
                    </span>
                    <span className={`tnum shrink-0 font-mono text-xs ${f.freeBays > 0 ? 'text-glow' : 'text-ember'}`}>
                      {f.freeBays}/{f.totalBays} open
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="rounded-[24px] p-6 sheet" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-mist">{selected.code}</p>
              <h3 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-white">{selected.name}</h3>
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
                selected.inside ? 'bg-glow/[0.12] text-glow' : 'bg-ember/[0.15] text-ember'
              }`}
            >
              {selected.inside ? 'Inside MMR' : 'Outside MMR'}
            </span>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <dt className="text-xs text-mist">Sub-region</dt>
              <dd className="mt-0.5 text-sm text-white">{selected.subRegion}</dd>
            </div>
            <div>
              <dt className="text-xs text-mist">Locality</dt>
              <dd className="mt-0.5 text-sm text-white">{selected.locality}</dd>
            </div>
            <div>
              <dt className="text-xs text-mist">Coordinates</dt>
              <dd className="tnum mt-0.5 font-mono text-sm text-white">
                {selected.lat.toFixed(4)}°N, {selected.lng.toFixed(4)}°E
              </dd>
            </div>
            <div>
              <dt className="text-xs text-mist">Bays open</dt>
              <dd className="tnum mt-0.5 font-mono text-sm text-glow">
                {selected.freeBays} of {selected.totalBays}
              </dd>
            </div>
          </dl>

          <p className="mt-5 text-xs text-mist">
            Demo figures from the ParkEase seed across all hubs:{' '}
            <span className="tnum text-fog">
              {FREE_BAYS} of {TOTAL_BAYS} bays open
            </span>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
