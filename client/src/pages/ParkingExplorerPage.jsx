import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  Search,
  Zap,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import BrandLogo from '../components/BrandLogo';
import MmrMap from '../components/MmrMap';
import StatusBadge from '../components/StatusBadge';
import TelemetryNotice from '../components/TelemetryNotice';
import ReservationModal from '../components/ReservationModal';
import { PageMotion } from '../components/motion/MotionPrimitives';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { detectOutOfRegionQuery, MMR_QUICK_LOCALITIES, MMR_SUBREGIONS } from '../utils/mmrGeo';

export default function ParkingExplorerPage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [facilities, setFacilities] = useState([]);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [facilityDetail, setFacilityDetail] = useState(null);
  const [search, setSearch] = useState('');
  const [subRegion, setSubRegion] = useState('all');
  const [availabilityOnly, setAvailabilityOnly] = useState(false);
  const [reserveSlot, setReserveSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  const outOfRegionHit = useMemo(() => detectOutOfRegionQuery(search), [search]);

  const loadFacilities = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/facilities');
      const list = res.data?.data || [];
      setFacilities(list);
      if (list.length > 0 && !selectedFacility) {
        setSelectedFacility(list[0]);
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load MMR facilities.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedFacility, showToast]);

  useEffect(() => {
    loadFacilities();
  }, [loadFacilities]);

  const loadSelectedDetail = useCallback(
    async (facId) => {
      if (!facId) return;
      setDetailLoading(true);
      try {
        const res = await api.get(`/facilities/${facId}`);
        setFacilityDetail(res.data?.data || null);
      } catch {
        setFacilityDetail(null);
      } finally {
        setDetailLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedFacility?._id) {
      loadSelectedDetail(selectedFacility._id);
    }
  }, [selectedFacility, loadSelectedDetail]);

  const filteredFacilities = useMemo(() => {
    if (outOfRegionHit) return [];
    return facilities.filter((f) => {
      const matchSub = subRegion === 'all' || f.subRegion === subRegion;
      const matchAvail = !availabilityOnly || (f.slotSummary?.available || 0) > 0;
      const q = search.trim().toLowerCase();
      const matchQ =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.locality.toLowerCase().includes(q) ||
        f.subRegion.toLowerCase().includes(q) ||
        f.address.toLowerCase().includes(q) ||
        f.zone.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q);
      return matchSub && matchAvail && matchQ;
    });
  }, [facilities, subRegion, availabilityOnly, search, outOfRegionHit]);

  const handleSlotClick = (slot) => {
    if (slot.status !== 'available') return;
    if (!isAuthenticated) {
      showToast('Please sign in to confirm your slot reservation.', 'info');
      return;
    }
    setReserveSlot(slot);
  };

  const explorerBody = (
    <PageMotion className="space-y-5">
      <TelemetryNotice
        title="DEMO Telemetry & Strict MMR Boundary"
        message="All displayed facilities are validated against the MMRDA Mumbai Metropolitan Region perimeter. Slot occupancy uses simulated telemetry."
        compact
      />

      {/* Search & Filter Toolbar */}
      <div className="saas-card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Bandra, Andheri, Dadar, Thane, Vashi, Panvel…"
              aria-label="Search MMR parking location"
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-[#2475B9] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={subRegion}
              onChange={(e) => setSubRegion(e.target.value)}
              aria-label="Filter by MMR sub-region"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#12345A]"
            >
              <option value="all">All 12 MMR Sub-Regions</option>
              {MMR_SUBREGIONS.map((sr) => (
                <option key={sr} value={sr}>
                  {sr}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setAvailabilityOnly((v) => !v)}
              className={`w-full rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                availabilityOnly
                  ? 'border-[#159B68] bg-[#159B68] text-white'
                  : 'border-slate-200 bg-white text-[#12345A] hover:bg-slate-50'
              }`}
            >
              {availabilityOnly ? 'Showing Open Bays Only' : 'Filter: Open Bays Only'}
            </button>
          </div>
        </div>

        {/* Quick MMR Locality Chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-slate-400 mr-1">Quick Localities:</span>
          {MMR_QUICK_LOCALITIES.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setSearch(loc)}
              className="rounded-lg border border-slate-200 bg-[#F5F8FC] px-2.5 py-1 font-medium text-[#12345A] hover:border-[#2475B9]"
            >
              {loc}
            </button>
          ))}
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="rounded-lg px-2 py-1 font-semibold text-[#2475B9] hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        {outOfRegionHit && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
            <div>
              <strong className="block">Outside Supported Service Region</strong>
              <span>
                "{search}" is outside the Mumbai Metropolitan Region (MMR). ParkEase does not serve locations outside
                MMR (e.g., Pune, Nashik, Nagpur, Delhi, Bengaluru).
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Split-Screen Map (Left) & Synchronized Results + Slot Layout (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Interactive MMR Leaflet Map */}
        <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-3">
          <MmrMap
            facilities={filteredFacilities}
            selectedFacilityId={selectedFacility?._id}
            onSelectFacility={(fac) => setSelectedFacility(fac)}
            heightClass="h-[460px] lg:h-[600px]"
          />
        </div>

        {/* RIGHT: Synchronized Facility List + Selected Facility Slot Layout */}
        <div className="lg:col-span-6 space-y-5">
          <div className="saas-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#12345A]">
                MMR Parking Facilities ({filteredFacilities.length})
              </h2>
              <span className="text-[11px] text-slate-500">Click any card to pan map & inspect bays</span>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-slate-500">Loading MMR parking network…</div>
            ) : filteredFacilities.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No MMR facilities match your active filters.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
                {filteredFacilities.map((fac) => {
                  const selected = selectedFacility?._id === fac._id;
                  return (
                    <button
                      key={fac._id}
                      type="button"
                      onClick={() => setSelectedFacility(fac)}
                      className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#12345A] bg-[#12345A]/[0.04] ring-1 ring-[#12345A]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#12345A]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#12345A]">
                              {fac.code}
                            </span>
                            <span className="text-[11px] font-semibold text-[#2475B9]">{fac.subRegion}</span>
                          </div>
                          <p className="mt-1 font-display text-sm font-bold text-[#12345A]">{fac.name}</p>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>{fac.address}</span>
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-sm font-bold text-[#159B68]">₹{fac.hourlyRate}/hr</p>
                          <p className="text-[11px] font-semibold text-[#12345A] mt-0.5">
                            {fac.slotSummary?.available ?? 0}/{fac.slotSummary?.total ?? 0} open
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Synchronized Facility Slot Visualization */}
          {selectedFacility && (
            <div className="saas-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#12345A]">
                    {selectedFacility.name} — Live Bay Layout
                  </h3>
                  <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#2475B9]" />
                      Est. Availability:{' '}
                      <strong>
                        {selectedFacility.estimatedWaitMinutes === 0
                          ? 'Immediate'
                          : `~${selectedFacility.estimatedWaitMinutes} min`}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>{selectedFacility.operatingHours}</span>
                  </p>
                </div>

                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="rounded-xl bg-[#159B68] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#118257]"
                  >
                    Sign in to Reserve
                  </Link>
                )}
              </div>

              {detailLoading ? (
                <div className="py-8 text-center text-xs text-slate-500">Loading blocks & bays…</div>
              ) : (
                <div className="space-y-4 max-h-[340px] overflow-y-auto pr-1">
                  {(facilityDetail?.blocks || []).map((block) => {
                    const blockSlots = (facilityDetail?.slots || []).filter((s) => s.blockId === block._id);
                    return (
                      <div key={block._id} className="rounded-xl border border-slate-200 bg-[#F5F8FC] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#12345A]">
                            <Layers className="h-3.5 w-3.5 text-[#2475B9]" />
                            {block.name} ({block.level})
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">{block.purpose}</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {blockSlots.map((slot) => {
                            const isAvail = slot.status === 'available';
                            const cls = isAvail
                              ? 'border-[#159B68] bg-[#159B68]/10 hover:bg-[#159B68]/20 cursor-pointer'
                              : slot.status === 'occupied'
                              ? 'border-red-200 bg-red-50/80 opacity-85 cursor-not-allowed'
                              : slot.status === 'reserved'
                              ? 'border-[#2475B9]/40 bg-[#2475B9]/10 opacity-90 cursor-not-allowed'
                              : 'border-slate-300 bg-slate-200/70 opacity-75 cursor-not-allowed';

                            return (
                              <button
                                key={slot._id}
                                type="button"
                                disabled={!isAvail}
                                onClick={() => handleSlotClick(slot)}
                                className={`rounded-xl border p-2.5 text-left transition-all ${cls}`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-mono text-xs font-bold text-[#12345A]">{slot.slotCode}</span>
                                  {slot.slotType === 'ev' && <Zap className="h-3 w-3 text-[#159B68]" />}
                                </div>
                                <div className="mt-1.5">
                                  <StatusBadge status={slot.status} compact />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-[#159B68]" /> Green = Available</span>
                  <span className="text-red-600 font-medium">Red = Occupied</span>
                  <span className="text-[#2475B9] font-medium">Blue = Reserved</span>
                  <span className="text-slate-500 font-medium">Grey = Unavailable</span>
                </div>
                <Link to="/parking-map" className="font-semibold text-[#2475B9] hover:underline">
                  Full Architectural View →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <ReservationModal
        slot={reserveSlot}
        facility={selectedFacility}
        onClose={() => setReserveSlot(null)}
        onSuccess={() => {
          loadFacilities();
          if (selectedFacility?._id) loadSelectedDetail(selectedFacility._id);
        }}
      />
    </PageMotion>
  );

  if (isAuthenticated) {
    return (
      <AppShell
        title="Interactive MMR Parking Explorer"
        subtitle="Geospatial map & synchronized bay reservation strictly within the Mumbai Metropolitan Region"
      >
        {explorerBody}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#172B45]">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link to="/">
              <BrandLogo />
            </Link>
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#12345A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[#12345A] hover:bg-slate-100"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-[#159B68] px-4 py-2 text-xs font-semibold text-white hover:bg-[#118257]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">{explorerBody}</main>
    </div>
  );
}
