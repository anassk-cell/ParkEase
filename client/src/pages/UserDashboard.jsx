import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Calendar,
  Activity,
  XCircle,
  Compass,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import AppShell from '../components/AppShell';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import TelemetryNotice from '../components/TelemetryNotice';
import ReservationModal from '../components/ReservationModal';
import { PageMotion } from '../components/motion/MotionPrimitives';
import { api, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { detectOutOfRegionQuery, MMR_SUBREGIONS } from '../utils/mmrGeo';

export default function UserDashboard() {
  const { showToast } = useToast();
  const [facilities, setFacilities] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [activities, setActivities] = useState([]);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [facilitySlots, setFacilitySlots] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [subRegionFilter, setSubRegionFilter] = useState('all');
  const [bookingFilter, setBookingFilter] = useState('all');
  const [modalSlot, setModalSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [facRes, resvRes, actRes] = await Promise.all([
        api.get('/facilities'),
        api.get('/reservations'),
        api.get('/reservations/activity/feed?limit=8'),
      ]);
      const facList = facRes.data?.data || [];
      setFacilities(facList);
      setReservations(resvRes.data?.data || []);
      setActivities(actRes.data?.data || []);

      if (facList.length > 0 && !selectedFacility) {
        setSelectedFacility(facList[0]);
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load dashboard data.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedFacility, showToast]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    if (!selectedFacility?._id) return;
    let cancelled = false;
    setSlotsLoading(true);
    api
      .get(`/slots?facilityId=${selectedFacility._id}`)
      .then((res) => {
        if (!cancelled) setFacilitySlots(res.data?.data || []);
      })
      .catch(() => {
        if (!cancelled) setFacilitySlots([]);
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFacility]);

  const handleCancelReservation = async (reservationId) => {
    try {
      await api.patch(`/reservations/${reservationId}/cancel`);
      showToast('Reservation cancelled and slot released back to available pool.');
      await loadDashboardData();
      if (selectedFacility?._id) {
        const slotsRes = await api.get(`/slots?facilityId=${selectedFacility._id}`);
        setFacilitySlots(slotsRes.data?.data || []);
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not cancel reservation.'), 'error');
    }
  };

  const outOfRegionHit = useMemo(() => detectOutOfRegionQuery(searchQuery), [searchQuery]);

  const filteredFacilities = useMemo(() => {
    if (outOfRegionHit) return [];
    return facilities.filter((f) => {
      const matchesSub = subRegionFilter === 'all' || f.subRegion === subRegionFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.locality.toLowerCase().includes(q) ||
        f.subRegion.toLowerCase().includes(q) ||
        f.address.toLowerCase().includes(q) ||
        f.zone.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q);
      return matchesSub && matchesQuery;
    });
  }, [facilities, subRegionFilter, searchQuery, outOfRegionHit]);

  const filteredReservations = useMemo(() => {
    if (bookingFilter === 'all') return reservations;
    return reservations.filter((r) => r.status === bookingFilter);
  }, [reservations, bookingFilter]);

  const totals = useMemo(() => {
    const availableSpaces = facilities.reduce((acc, f) => acc + (f.slotSummary?.available || 0), 0);
    const occupiedSpaces = facilities.reduce(
      (acc, f) => acc + (f.slotSummary?.occupied || 0) + (f.slotSummary?.reserved || 0),
      0
    );
    const activeCount = reservations.filter((r) => r.status === 'active').length;
    const upcomingCount = reservations.filter((r) => r.status === 'upcoming').length;
    return { availableSpaces, occupiedSpaces, activeCount, upcomingCount };
  }, [facilities, reservations]);

  const availabilityChartData = useMemo(
    () =>
      facilities.map((f) => ({
        name: f.code.replace('MMR-', ''),
        Available: f.slotSummary?.available || 0,
        Occupied: f.slotSummary?.occupied || 0,
        Reserved: f.slotSummary?.reserved || 0,
      })),
    [facilities]
  );

  return (
    <AppShell
      title="Commuter Parking Dashboard (MMR)"
      subtitle="Search Mumbai Metropolitan Region hubs, inspect estimated availability, and manage reservations"
      actions={
        <>
          <button
            type="button"
            onClick={loadDashboardData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#12345A] hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <Link
            to="/explorer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#159B68] px-4 py-2 text-xs font-semibold text-white hover:bg-[#118257]"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Open MMR Explorer</span>
          </Link>
        </>
      }
    >
      <PageMotion className="space-y-6">
        <TelemetryNotice compact />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Available MMR Spaces"
            value={loading ? '—' : totals.availableSpaces}
            subtitle="Across active MMR hubs"
            icon={CheckCircle2}
            accent="green"
          />
          <KpiCard
            title="Occupied / Reserved"
            value={loading ? '—' : totals.occupiedSpaces}
            subtitle="DEMO simulated bay telemetry"
            icon={Car}
            accent="red"
          />
          <KpiCard
            title="Active Reservations"
            value={loading ? '—' : totals.activeCount}
            subtitle="Currently parked or checked-in"
            icon={Clock}
            accent="blue"
          />
          <KpiCard
            title="Upcoming Bookings"
            value={loading ? '—' : totals.upcomingCount}
            subtitle="Scheduled future arrivals"
            icon={Calendar}
            accent="navy"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 saas-card p-5">
            <div className="mb-4">
              <h2 className="font-display text-base font-bold text-[#12345A]">MMR Parking Availability Trends</h2>
              <p className="text-xs text-slate-500">Available vs occupied & reserved bays across MMR hubs (DEMO)</p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={availabilityChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#475569', fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Available" fill="#159B68" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Reserved" fill="#2475B9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Occupied" fill="#DC2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 saas-card p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#12345A]">Recent Parking Activity</h2>
                <p className="text-xs text-slate-500">Gate movements & reservation log</p>
              </div>
              <Activity className="h-4 w-4 text-[#2475B9]" />
            </div>

            {activities.length === 0 ? (
              <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No recent parking activity recorded yet.
              </div>
            ) : (
              <ul className="space-y-2.5 overflow-y-auto max-h-64 pr-1">
                {activities.map((act) => (
                  <li key={act._id} className="rounded-xl border border-slate-100 bg-[#F5F8FC]/70 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#12345A]">{act.vehicleNumber}</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(act.occurredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 leading-snug">{act.summary}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Search MMR Facilities & Slot Picker */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 saas-card p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">Search MMR Parking Facilities</h2>
              <p className="text-xs text-slate-500">Restricted exclusively to the Mumbai Metropolitan Region</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Bandra, Dadar, Thane, Vashi…"
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-[#2475B9] focus:outline-none"
                />
              </div>
              <select
                value={subRegionFilter}
                onChange={(e) => setSubRegionFilter(e.target.value)}
                aria-label="Filter by MMR sub-region"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#2475B9] focus:outline-none"
              >
                <option value="all">All MMR Areas</option>
                {MMR_SUBREGIONS.map((sr) => (
                  <option key={sr} value={sr}>
                    {sr}
                  </option>
                ))}
              </select>
            </div>

            {outOfRegionHit && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>"{searchQuery}" is outside MMR. ParkEase only serves MMR facilities.</span>
              </div>
            )}

            {filteredFacilities.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No MMR facilities match your current filter.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {filteredFacilities.map((fac) => {
                  const isSelected = selectedFacility?._id === fac._id;
                  return (
                    <button
                      key={fac._id}
                      type="button"
                      onClick={() => setSelectedFacility(fac)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                        isSelected
                          ? 'border-[#12345A] bg-[#12345A]/[0.04] ring-1 ring-[#12345A]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-bold text-[#12345A]">{fac.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="h-3 w-3 text-[#2475B9]" />
                            <span>
                              {fac.locality}, {fac.subRegion}
                            </span>
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#159B68]">₹{fac.hourlyRate}/hr</span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#159B68] tabular-nums">
                          {fac.slotSummary?.available ?? 0} available of {fac.slotSummary?.total ?? 0}
                        </span>
                        <span className="text-slate-500">
                          Est. availability:{' '}
                          <strong className="text-[#12345A]">
                            {fac.estimatedWaitMinutes === 0 ? 'Immediate' : `~${fac.estimatedWaitMinutes} min`}
                          </strong>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 saas-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#12345A]">
                  {selectedFacility ? `${selectedFacility.name} — Slot Picker` : 'Select a Facility'}
                </h2>
                <p className="text-xs text-slate-500">Click any green available slot to create a reservation</p>
              </div>
              {selectedFacility && (
                <Link
                  to={`/parking-map?facility=${selectedFacility._id}`}
                  className="text-xs font-semibold text-[#2475B9] hover:underline"
                >
                  Open Architectural Slot Map →
                </Link>
              )}
            </div>

            {slotsLoading ? (
              <div className="py-12 text-center text-sm text-slate-500">Loading parking bays…</div>
            ) : facilitySlots.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                No slots found for this facility.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-[370px] overflow-y-auto pr-1">
                {facilitySlots.map((slot) => {
                  const isAvail = slot.status === 'available';
                  const cardClass = isAvail
                    ? 'border-[#159B68]/40 bg-[#159B68]/[0.07] hover:bg-[#159B68]/15 cursor-pointer'
                    : slot.status === 'occupied'
                    ? 'border-red-200 bg-red-50/70 opacity-85 cursor-not-allowed'
                    : slot.status === 'reserved'
                    ? 'border-[#2475B9]/30 bg-[#2475B9]/[0.06] opacity-90 cursor-not-allowed'
                    : 'border-slate-200 bg-slate-100 opacity-75 cursor-not-allowed';

                  return (
                    <button
                      key={slot._id}
                      type="button"
                      disabled={!isAvail}
                      onClick={() => isAvail && setModalSlot(slot)}
                      className={`rounded-xl border p-3 text-left transition-all ${cardClass}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-bold text-[#12345A]">{slot.slotCode}</span>
                        <span className="text-[10px] font-semibold uppercase text-slate-500">{slot.slotType}</span>
                      </div>
                      <div className="mt-2">
                        <StatusBadge status={slot.status} compact />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Booking History */}
        <div className="saas-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">My Reservations & Booking History</h2>
              <p className="text-xs text-slate-500">Cancel eligible active or upcoming reservations</p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {['all', 'active', 'upcoming', 'completed', 'cancelled'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setBookingFilter(status)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    bookingFilter === status
                      ? 'bg-[#12345A] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredReservations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
              No reservations found for this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4">Reference</th>
                    <th className="py-3 pr-4">MMR Facility & Slot</th>
                    <th className="py-3 pr-4">Vehicle</th>
                    <th className="py-3 pr-4">Schedule</th>
                    <th className="py-3 pr-4">Amount</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReservations.map((r) => {
                    const canCancel = r.status === 'active' || r.status === 'upcoming';
                    return (
                      <tr key={r._id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4 font-mono text-xs font-bold text-[#12345A]">{r.bookingReference}</td>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-[#12345A]">{r.facilityId?.name || 'Facility'}</p>
                          <p className="text-xs text-slate-500">
                            {r.blockId?.name || 'Block'} • Slot{' '}
                            <span className="font-mono font-semibold">{r.slotId?.slotCode || '—'}</span>
                          </p>
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-slate-700">{r.vehicleNumber}</td>
                        <td className="py-3.5 pr-4 text-xs text-slate-600">
                          <p>{new Date(r.startTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                          <p className="text-slate-400">{r.durationHours}h ({r.bookingType})</p>
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-[#12345A] tabular-nums">
                          ₹{Number(r.totalAmount).toFixed(0)}
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge status={r.status} compact />
                        </td>
                        <td className="py-3.5 text-right">
                          {canCancel ? (
                            <button
                              type="button"
                              onClick={() => handleCancelReservation(r._id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Cancel</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <ReservationModal
          slot={modalSlot}
          facility={selectedFacility}
          onClose={() => setModalSlot(null)}
          onSuccess={() => {
            loadDashboardData();
            if (selectedFacility?._id) {
              api.get(`/slots?facilityId=${selectedFacility._id}`).then((res) => setFacilitySlots(res.data?.data || []));
            }
          }}
        />
      </PageMotion>
    </AppShell>
  );
}
