import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Zap,
  Accessibility,
  Shield,
  ArrowRightLeft,
  Info,
  Building2,
  Clock,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import StatusBadge from '../components/StatusBadge';
import TelemetryNotice from '../components/TelemetryNotice';
import ReservationModal from '../components/ReservationModal';
import { PageMotion } from '../components/motion/MotionPrimitives';
import { api, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

const LEGEND_ITEMS = [
  { key: 'available', label: 'Available', color: 'bg-[#159B68]' },
  { key: 'occupied', label: 'Occupied', color: 'bg-red-600' },
  { key: 'reserved', label: 'Reserved', color: 'bg-[#2475B9]' },
  { key: 'unavailable', label: 'Unavailable', color: 'bg-slate-400' },
];

export default function SmartParkingMapPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialFacilityId = searchParams.get('facility');

  const [facilities, setFacilities] = useState([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState(initialFacilityId || '');
  const [facilityDetail, setFacilityDetail] = useState(null);
  const [selectedBlockId, setSelectedBlockId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reserveModalSlot, setReserveModalSlot] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/facilities')
      .then((res) => {
        const list = res.data?.data || [];
        setFacilities(list);
        if (!selectedFacilityId && list.length > 0) {
          setSelectedFacilityId(list[0]._id);
        }
      })
      .catch((err) => showToast(getErrorMessage(err, 'Failed to load MMR facilities.'), 'error'));
  }, [selectedFacilityId, showToast]);

  const loadFacilityLayout = useCallback(async () => {
    if (!selectedFacilityId) return;
    setLoading(true);
    try {
      const res = await api.get(`/facilities/${selectedFacilityId}`);
      setFacilityDetail(res.data?.data || null);
      setSelectedBlockId('all');
      const firstSlot = res.data?.data?.slots?.[0] || null;
      setSelectedSlot(firstSlot);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load parking layout.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedFacilityId, showToast]);

  useEffect(() => {
    loadFacilityLayout();
  }, [loadFacilityLayout]);

  const blocks = useMemo(() => facilityDetail?.blocks || [], [facilityDetail]);
  const slots = useMemo(() => facilityDetail?.slots || [], [facilityDetail]);
  const facility = facilityDetail?.facility || null;

  const visibleBlocks = useMemo(() => {
    if (selectedBlockId === 'all') return blocks;
    return blocks.filter((b) => b._id === selectedBlockId);
  }, [blocks, selectedBlockId]);

  const slotVisualStyle = (slot) => {
    const isSelected = selectedSlot?._id === slot._id;
    const ring = isSelected ? 'ring-2 ring-[#12345A] ring-offset-2' : '';

    if (slot.status === 'available') {
      return `border-[#159B68] bg-[#159B68]/12 text-[#12345A] hover:bg-[#159B68]/20 ${ring}`;
    }
    if (slot.status === 'occupied') {
      return `border-red-400 bg-red-50 text-red-900 hover:bg-red-100/80 ${ring}`;
    }
    if (slot.status === 'reserved') {
      return `border-[#2475B9] bg-[#2475B9]/12 text-[#12345A] hover:bg-[#2475B9]/20 ${ring}`;
    }
    return `border-slate-300 bg-slate-200/80 text-slate-600 hover:bg-slate-200 ${ring}`;
  };

  const renderSlotIcon = (slotType) => {
    if (slotType === 'ev') return <Zap className="h-3.5 w-3.5 text-[#159B68]" />;
    if (slotType === 'accessible') return <Accessibility className="h-3.5 w-3.5 text-[#2475B9]" />;
    if (slotType === 'rental') return <Shield className="h-3.5 w-3.5 text-[#12345A]" />;
    return null;
  };

  return (
    <AppShell
      title="Architectural Slot Layout Map"
      subtitle="Explore parking blocks, inspect simulated bay telemetry, and reserve available green slots"
      actions={
        <Link
          to="/explorer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#12345A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0e2947]"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>MMR Geospatial Map</span>
        </Link>
      }
    >
      <PageMotion className="space-y-6">
        <TelemetryNotice compact />

        <div className="saas-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="map-fac" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                MMR Parking Facility
              </label>
              <select
                id="map-fac"
                value={selectedFacilityId}
                onChange={(e) => setSelectedFacilityId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#12345A]"
              >
                {facilities.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name} ({f.subRegion})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="map-blk" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Filter Block
              </label>
              <select
                id="map-blk"
                value={selectedBlockId}
                onChange={(e) => setSelectedBlockId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#172B45]"
              >
                <option value="all">All Blocks ({blocks.length})</option>
                {blocks.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name} ({b.level})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="map-st" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Slot Status
              </label>
              <select
                id="map-st"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#172B45]"
              >
                <option value="all">All Statuses</option>
                <option value="available">Available (Green)</option>
                <option value="occupied">Occupied (Red)</option>
                <option value="reserved">Reserved (Blue)</option>
                <option value="unavailable">Unavailable (Grey)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {LEGEND_ITEMS.map((item) => (
              <div key={item.key} className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <span className={`h-3 w-3 rounded-sm ${item.color}`} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8 space-y-5">
            {loading ? (
              <div className="saas-card p-12 text-center text-sm text-slate-500">
                Loading architectural parking layout…
              </div>
            ) : (
              visibleBlocks.map((block) => {
                const blockSlots = slots.filter((s) => s.blockId === block._id);
                const filtered =
                  statusFilter === 'all' ? blockSlots : blockSlots.filter((s) => s.status === statusFilter);
                const row1 = filtered.filter((s) => s.rowLabel === 'R1');
                const row2 = filtered.filter((s) => s.rowLabel !== 'R1');
                const availCount = blockSlots.filter((s) => s.status === 'available').length;

                return (
                  <div key={block._id} className="saas-card overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#12345A] px-2 py-0.5 font-mono text-xs font-bold text-white">
                            BLOCK {block.code}
                          </span>
                          <h3 className="font-display text-sm sm:text-base font-bold text-[#12345A]">{block.name}</h3>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {block.level} • {block.purpose}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#159B68]/10 px-3 py-1 text-xs font-semibold text-[#159B68]">
                        {availCount} / {blockSlots.length} Available
                      </span>
                    </div>

                    <div className="p-5 bg-[#EEF2F7]">
                      <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-[#F8FAFC] p-4 space-y-3">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 px-1">
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[#159B68]">
                            IN ▸ FASTag / ANPR Entry
                          </span>
                          <span>Pedestrian Lift Lobby ↑</span>
                          <span className="inline-flex items-center gap-1 rounded bg-slate-200 px-2 py-0.5 text-slate-700">
                            Exit Ramp ▸ OUT
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {row1.map((slot) => (
                            <button
                              key={slot._id}
                              type="button"
                              onClick={() => setSelectedSlot(slot)}
                              className={`relative rounded-xl border-2 p-3 text-left transition-all min-h-[88px] flex flex-col justify-between cursor-pointer ${slotVisualStyle(
                                slot
                              )}`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="font-mono text-xs font-bold">{slot.slotCode}</span>
                                {renderSlotIcon(slot.slotType)}
                              </div>
                              <div className="space-y-1">
                                <p className="text-[10px] font-semibold uppercase tracking-wide opacity-75">
                                  {slot.slotType}
                                </p>
                                <StatusBadge status={slot.status} compact />
                              </div>
                            </button>
                          ))}
                        </div>

                        <div className="relative flex items-center justify-between rounded-xl bg-[#12345A] px-4 py-2.5 text-xs font-medium text-slate-200 shadow-inner">
                          <span className="flex items-center gap-2">
                            <ArrowRightLeft className="h-4 w-4 text-emerald-300" />
                            <span>Two-Way Drive Aisle — Block {block.code}</span>
                          </span>
                          <span className="hidden sm:inline font-mono text-[11px] tracking-widest text-slate-300">
                            — — — 15 KM/H MAX — — —
                          </span>
                        </div>

                        {row2.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {row2.map((slot) => (
                              <button
                                key={slot._id}
                                type="button"
                                onClick={() => setSelectedSlot(slot)}
                                className={`relative rounded-xl border-2 p-3 text-left transition-all min-h-[88px] flex flex-col justify-between cursor-pointer ${slotVisualStyle(
                                  slot
                                )}`}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span className="font-mono text-xs font-bold">{slot.slotCode}</span>
                                  {renderSlotIcon(slot.slotType)}
                                </div>
                                <div className="space-y-1">
                                  <p className="text-[10px] font-semibold uppercase tracking-wide opacity-75">
                                    {slot.slotType}
                                  </p>
                                  <StatusBadge status={slot.status} compact />
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="xl:col-span-4 space-y-5">
            {facility && (
              <div className="saas-card p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#12345A]">
                  <Building2 className="h-5 w-5 text-[#2475B9]" />
                  <h3 className="font-display text-base font-bold">MMR Facility Information</h3>
                </div>
                <div className="text-sm space-y-1.5">
                  <p className="font-bold text-[#12345A]">{facility.name}</p>
                  <p className="text-xs text-slate-500">
                    {facility.address} • {facility.subRegion}
                  </p>
                  <p className="text-xs text-slate-600">
                    Hours: <strong>{facility.operatingHours}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    Standard Rate: <strong className="text-[#159B68]">₹{Number(facility.hourlyRate).toFixed(0)}/hr</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {(facility.amenities || []).map((am) => (
                    <span key={am} className="rounded-lg bg-[#F5F8FC] border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                      {am}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="saas-card p-5 space-y-4 sticky top-20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Info className="h-5 w-5 text-[#2475B9]" />
                  <h3 className="font-display text-base font-bold text-[#12345A]">Selected Bay Details</h3>
                </div>
                {selectedSlot && <StatusBadge status={selectedSlot.status} compact />}
              </div>

              {!selectedSlot ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  Click any parking bay on the layout to inspect its details and reservation options.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-[#F5F8FC] p-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Slot Code</p>
                      <p className="font-mono text-lg font-bold text-[#12345A]">{selectedSlot.slotCode}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Bay Category</p>
                      <p className="font-semibold capitalize text-[#12345A]">{selectedSlot.slotType}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Row / Position</p>
                      <p className="font-medium text-slate-700">
                        {selectedSlot.rowLabel} • Pos #{selectedSlot.positionIndex}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Coverage</p>
                      <p className="font-medium text-slate-700">{selectedSlot.isCovered ? 'Covered Bay' : 'Open Deck'}</p>
                    </div>
                  </div>

                  {selectedSlot.status === 'occupied' && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <Clock className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                      <span>
                        DEMO simulated turnover in{' '}
                        <strong>~{selectedSlot.estimatedReleaseMinutes || 20} minutes</strong>. Check green bays for
                        immediate entry.
                      </span>
                    </div>
                  )}

                  {selectedSlot.status === 'available' ? (
                    <button
                      type="button"
                      onClick={() => setReserveModalSlot(selectedSlot)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#159B68] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#118257] transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Reserve Slot {selectedSlot.slotCode}</span>
                    </button>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs font-medium text-slate-500">
                      Slot {selectedSlot.slotCode} is currently <strong>{selectedSlot.status}</strong> and cannot be
                      booked. Select a green available slot.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <ReservationModal
          slot={reserveModalSlot}
          facility={facility}
          onClose={() => setReserveModalSlot(null)}
          onSuccess={loadFacilityLayout}
        />
      </PageMotion>
    </AppShell>
  );
}
