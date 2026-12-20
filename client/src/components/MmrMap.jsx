import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { getMmrGeoJson, isPointInMmr, MMR_FEATURE } from '../utils/mmrGeo';

export default function MmrMap({
  facilities = [],
  selectedFacilityId = '',
  onSelectFacility,
  heightClass = 'h-[480px]',
  showLegend = true,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);

  const validMmrFacilities = useMemo(
    () => facilities.filter((f) => isPointInMmr(f.coordinates?.lat, f.coordinates?.lng)),
    [facilities]
  );

  // Initialize Leaflet map + MMR boundary polygon once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const mmrBounds = L.latLngBounds([18.48, 72.58], [19.65, 73.58]);
    const map = L.map(containerRef.current, {
      center: [19.145, 72.975],
      zoom: 10,
      minZoom: 9,
      maxZoom: 16,
      maxBounds: mmrBounds,
      maxBoundsViscosity: 0.85,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO | MMRDA Boundary',
      maxZoom: 18,
    }).addTo(map);

    // Build outer mask polygon with hole = MMR boundary so areas outside MMR are visually muted
    const outerRing = MMR_FEATURE.geometry.coordinates[0];
    const worldBox = [
      [-180, -85],
      [180, -85],
      [180, 85],
      [-180, 85],
      [-180, -85],
    ];
    const maskFeature = {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [worldBox, outerRing],
      },
    };
    L.geoJSON(maskFeature, {
      style: {
        stroke: false,
        fillColor: '#12345A',
        fillOpacity: 0.14,
      },
      interactive: false,
    }).addTo(map);

    // Draw crisp MMR boundary outline
    L.geoJSON(getMmrGeoJson(), {
      style: {
        color: '#12345A',
        weight: 2.2,
        dashArray: '6 4',
        fillColor: '#159B68',
        fillOpacity: 0.05,
      },
      interactive: false,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Render & synchronize facility markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    validMmrFacilities.forEach((fac) => {
      const avail = fac.slotSummary?.available ?? 0;
      const total = fac.slotSummary?.total ?? fac.totalSlots ?? 0;
      const isSelected = selectedFacilityId === fac._id;

      const badgeBg =
        avail >= 4 ? '#159B68' : avail > 0 ? '#2475B9' : '#DC2626';
      const ringShadow = isSelected
        ? '0 0 0 4px rgba(18,52,90,0.28), 0 8px 18px rgba(18,52,90,0.32)'
        : '0 4px 12px rgba(18,52,90,0.22)';

      const icon = L.divIcon({
        className: 'parkease-marker-wrap',
        iconSize: [110, 36],
        iconAnchor: [55, 18],
        html: `
          <div style="
            display:inline-flex;
            align-items:center;
            gap:6px;
            background:${isSelected ? '#12345A' : '#FFFFFF'};
            color:${isSelected ? '#FFFFFF' : '#12345A'};
            border:2px solid ${isSelected ? '#159B68' : badgeBg};
            border-radius:9999px;
            padding:4px 10px;
            font-size:11px;
            font-weight:700;
            box-shadow:${ringShadow};
            white-space:nowrap;
            cursor:pointer;
          ">
            <span style="width:8px;height:8px;border-radius:9999px;background:${badgeBg};display:inline-block;"></span>
            <span>${fac.locality?.split(' ')[0] || fac.code}</span>
            <span style="font-family:monospace;opacity:0.85;">${avail}/${total}</span>
          </div>
        `,
      });

      const marker = L.marker([fac.coordinates.lat, fac.coordinates.lng], { icon });

      marker.bindPopup(`
        <div style="min-width:190px;font-family:Inter,sans-serif;">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#2475B9;margin-bottom:2px;">
            ${fac.subRegion} • ${fac.code}
          </div>
          <div style="font-size:13px;font-weight:700;color:#12345A;margin-bottom:4px;">
            ${fac.name}
          </div>
          <div style="font-size:11px;color:#475569;margin-bottom:6px;">
            ${fac.address}
          </div>
          <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:600;border-top:1px solid #E2E8F0;padding-top:6px;">
            <span style="color:#159B68;">${avail} / ${total} bays open</span>
            <span style="color:#12345A;">₹${fac.hourlyRate}/hr</span>
          </div>
        </div>
      `);

      marker.on('click', () => {
        onSelectFacility?.(fac);
      });

      marker.addTo(layer);
    });
  }, [validMmrFacilities, selectedFacilityId, onSelectFacility]);

  // Smooth flyTo when selectedFacilityId changes from right panel or search
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedFacilityId) return;
    const target = validMmrFacilities.find((f) => f._id === selectedFacilityId);
    if (target?.coordinates) {
      map.flyTo([target.coordinates.lat, target.coordinates.lng], Math.max(map.getZoom(), 12), {
        duration: 0.65,
      });
    }
  }, [selectedFacilityId, validMmrFacilities]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 bg-[#E8EEF6]`}>
      <div ref={containerRef} className="h-full w-full z-0" aria-label="Mumbai Metropolitan Region Interactive Parking Map" />

      {/* Top MMR Boundary Pill */}
      <div className="pointer-events-none absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#12345A]/20 bg-white/95 px-3 py-1 text-[11px] font-bold text-[#12345A] shadow-sm backdrop-blur-xs">
          <span className="h-2 w-2 rounded-full bg-[#159B68]" />
          MMR Service Boundary Enforced
        </span>
      </div>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-[11px] font-semibold text-[#172B45] shadow-sm backdrop-blur-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#159B68]" /> 4+ Open
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2475B9]" /> 1–3 Open
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Full
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span className="inline-block w-4 border-t-2 border-dashed border-[#12345A]" /> MMRDA Perimeter
          </span>
        </div>
      )}
    </div>
  );
}
