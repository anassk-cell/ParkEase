import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Car,
  CheckCircle2,
  Clock,
  Layers,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import AppShell from '../components/AppShell';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import TelemetryNotice from '../components/TelemetryNotice';
import { PageMotion } from '../components/motion/MotionPrimitives';
import { api, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { MMR_SUBREGIONS } from '../utils/mmrGeo';

const MMR_COORDS_BY_SUBREGION = {
  'Mumbai City': { lat: 19.0178, lng: 72.8432 },
  'Mumbai Suburban': { lat: 19.0653, lng: 72.8685 },
  Thane: { lat: 19.2288, lng: 72.9718 },
  'Navi Mumbai': { lat: 19.0771, lng: 72.9986 },
  'Kalyan-Dombivli': { lat: 19.235, lng: 73.1305 },
  Bhiwandi: { lat: 19.2967, lng: 73.0631 },
  'Mira-Bhayandar': { lat: 19.2813, lng: 72.8655 },
  'Vasai-Virar': { lat: 19.3812, lng: 72.8322 },
  Panvel: { lat: 18.9894, lng: 73.1175 },
  Ulhasnagar: { lat: 19.2215, lng: 73.1645 },
  Ambernath: { lat: 19.186, lng: 73.1919 },
  Badlapur: { lat: 19.1668, lng: 73.2355 },
};

export default function OperatorDashboard() {
  const { showToast } = useToast();
  const [facilities, setFacilities] = useState([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState('');
  const [slots, setSlots] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newFacility, setNewFacility] = useState({
    name: '',
    code: '',
    address: '',
    locality: 'Bandra Kurla Complex',
    subRegion: 'Mumbai Suburban',
    hourlyRate: 60,
    lat: 19.0653,
    lng: 72.8685,
  });
  const [showFacilityForm, setShowFacilityForm] = useState(false);
  const [showBlockForm, setShowBlockForm] = useState(false);
  const [newBlock, setNewBlock] = useState({
    name: '',
    code: '',
    level: 'Level 2',
    purpose: 'General Short-Term',
    capacity: 8,
  });

  const [movementForm, setMovementForm] = useState({
    slotId: '',
    vehicleNumber: '',
    actionType: 'entry',
  });

  const loadFacilitySlotsAndBlocks = useCallback(async (fid) => {
    if (!fid) return;
    const [slotsRes, bpRes] = await Promise.all([
      api.get(`/slots?facilityId=${fid}`),
      api.get(`/block-planning?facilityId=${fid}`),
    ]);
    const slotList = slotsRes.data?.data || [];
    setSlots(slotList);
    setBlocks(bpRes.data?.data?.blocks || []);
    setMovementForm((p) => ({ ...p, slotId: p.slotId || slotList[0]?._id || '' }));
  }, []);

  const loadOperatorData = useCallback(async () => {
    setLoading(true);
    try {
      const [facRes, resvRes, actRes] = await Promise.all([
        api.get('/facilities'),
        api.get('/reservations?scope=all'),
        api.get('/reservations/activity/feed?scope=all&limit=12'),
      ]);
      const facList = facRes.data?.data || [];
      setFacilities(facList);
      setReservations(resvRes.data?.data || []);
      setActivities(actRes.data?.data || []);

      const targetId = selectedFacilityId || facList[0]?._id || '';
      if (targetId && !selectedFacilityId) setSelectedFacilityId(targetId);
      if (targetId) await loadFacilitySlotsAndBlocks(targetId);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load operator console.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [loadFacilitySlotsAndBlocks, selectedFacilityId, showToast]);

  useEffect(() => {
    loadOperatorData();
  }, [loadOperatorData]);

  const handleFacilitySwitch = async (fid) => {
    setSelectedFacilityId(fid);
    setMovementForm((p) => ({ ...p, slotId: '' }));
    try {
      await loadFacilitySlotsAndBlocks(fid);
    } catch {
      setSlots([]);
      setBlocks([]);
    }
  };

  const handleUpdateSlotStatus = async (slotId, nextStatus) => {
    try {
      await api.patch(`/slots/${slotId}`, { status: nextStatus });
      showToast(`Slot updated to ${nextStatus.toUpperCase()}.`);
      await loadOperatorData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update slot status.'), 'error');
    }
  };

  const handleCreateFacility = async (e) => {
    e.preventDefault();
    if (!newFacility.name.trim() || !newFacility.code.trim() || !newFacility.address.trim()) {
      showToast('Facility name, code, and address are required.', 'error');
      return;
    }
    try {
      await api.post('/facilities', {
        name: newFacility.name,
        code: newFacility.code,
        address: newFacility.address,
        locality: newFacility.locality,
        subRegion: newFacility.subRegion,
        city: newFacility.subRegion,
        zone: newFacility.locality,
        hourlyRate: Number(newFacility.hourlyRate),
        coordinates: { lat: Number(newFacility.lat), lng: Number(newFacility.lng) },
      });
      showToast(`MMR Facility ${newFacility.name} created with 12 initial bays.`);
      setShowFacilityForm(false);
      await loadOperatorData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not create facility.'), 'error');
    }
  };

  const handleCreateBlock = async (e) => {
    e.preventDefault();
    if (!selectedFacilityId || !newBlock.name.trim() || !newBlock.code.trim()) {
      showToast('Block name and code are required.', 'error');
      return;
    }
    try {
      await api.post('/block-planning/blocks', {
        facilityId: selectedFacilityId,
        ...newBlock,
      });
      showToast(`Created Block ${newBlock.code.toUpperCase()} with ${newBlock.capacity} slots.`);
      setNewBlock({ name: '', code: '', level: 'Level 2', purpose: 'General Short-Term', capacity: 8 });
      setShowBlockForm(false);
      await loadOperatorData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not create parking block.'), 'error');
    }
  };

  const handleLogMovement = async (e) => {
    e.preventDefault();
    if (!selectedFacilityId || !movementForm.slotId || !movementForm.vehicleNumber.trim()) {
      showToast('Select a slot and enter a vehicle plate number.', 'error');
      return;
    }
    try {
      await api.post('/slots/activity', {
        facilityId: selectedFacilityId,
        slotId: movementForm.slotId,
        vehicleNumber: movementForm.vehicleNumber.trim().toUpperCase(),
        actionType: movementForm.actionType,
      });
      showToast(`Logged DEMO ${movementForm.actionType} for ${movementForm.vehicleNumber.toUpperCase()}.`);
      setMovementForm((p) => ({ ...p, vehicleNumber: '' }));
      await loadOperatorData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to record movement.'), 'error');
    }
  };

  const handleReservationStatus = async (resvId, nextStatus) => {
    try {
      await api.patch(`/reservations/${resvId}/status`, { status: nextStatus });
      showToast(`Reservation marked as ${nextStatus}.`);
      await loadOperatorData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to update reservation.'), 'error');
    }
  };

  const perfChartData = useMemo(
    () =>
      facilities.map((f) => ({
        name: f.code.replace('MMR-', ''),
        'Occupancy %': f.occupancyRate || 0,
        Available: f.slotSummary?.available || 0,
        Occupied: f.slotSummary?.occupied || 0,
      })),
    [facilities]
  );

  const totalOpen = facilities.reduce((sum, f) => sum + (f.slotSummary?.available || 0), 0);
  const totalSlots = facilities.reduce((sum, f) => sum + (f.slotSummary?.total || 0), 0);
  const avgOcc = facilities.length
    ? Math.round(facilities.reduce((sum, f) => sum + (f.occupancyRate || 0), 0) / facilities.length)
    : 0;

  return (
    <AppShell
      title="Parking Operator Console (MMR)"
      subtitle="Manage MMR facilities, blocks, and slots; log vehicle entry/exit and review reservations"
      actions={
        <>
          <button
            type="button"
            onClick={() => setShowBlockForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2475B9] bg-white px-3.5 py-2 text-xs font-semibold text-[#2475B9] hover:bg-[#2475B9]/5"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Add Block</span>
          </button>
          <button
            type="button"
            onClick={() => setShowFacilityForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#159B68] px-4 py-2 text-xs font-semibold text-white hover:bg-[#118257]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add MMR Facility</span>
          </button>
          <button
            type="button"
            onClick={loadOperatorData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#12345A] hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </>
      }
    >
      <PageMotion className="space-y-6">
        <TelemetryNotice compact />

        {showFacilityForm && (
          <form onSubmit={handleCreateFacility} className="saas-card p-5 space-y-4 border-[#159B68]/40">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">
                Register New MMR Parking Facility
              </h2>
              <p className="text-xs text-slate-500">
                Coordinates are strictly validated against the Mumbai Metropolitan Region (MMR) GeoJSON boundary.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Facility Name (e.g. Nerul Civic Deck)"
                value={newFacility.name}
                onChange={(e) => setNewFacility((p) => ({ ...p, name: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Code (e.g. MMR-NRL1)"
                value={newFacility.code}
                onChange={(e) => setNewFacility((p) => ({ ...p, code: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase"
              />
              <input
                type="text"
                placeholder="Street Address"
                value={newFacility.address}
                onChange={(e) => setNewFacility((p) => ({ ...p, address: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={newFacility.subRegion}
                onChange={(e) => {
                  const sr = e.target.value;
                  const preset = MMR_COORDS_BY_SUBREGION[sr] || { lat: 19.076, lng: 72.877 };
                  setNewFacility((p) => ({ ...p, subRegion: sr, lat: preset.lat, lng: preset.lng }));
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {MMR_SUBREGIONS.map((sr) => (
                  <option key={sr} value={sr}>
                    {sr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Locality (e.g. Nerul Sector 19)"
                value={newFacility.locality}
                onChange={(e) => setNewFacility((p) => ({ ...p, locality: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Hourly Rate (₹)"
                value={newFacility.hourlyRate}
                onChange={(e) => setNewFacility((p) => ({ ...p, hourlyRate: Number(e.target.value) }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.0001"
                placeholder="Latitude (e.g. 19.0330)"
                value={newFacility.lat}
                onChange={(e) => setNewFacility((p) => ({ ...p, lat: Number(e.target.value) }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.0001"
                placeholder="Longitude (e.g. 73.0297)"
                value={newFacility.lng}
                onChange={(e) => setNewFacility((p) => ({ ...p, lng: Number(e.target.value) }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFacilityForm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-[#12345A] px-4 py-2 text-xs font-semibold text-white">
                Validate MMR & Create Facility
              </button>
            </div>
          </form>
        )}

        {showBlockForm && (
          <form onSubmit={handleCreateBlock} className="saas-card p-5 space-y-4 border-[#2475B9]/40">
            <h2 className="font-display text-base font-bold text-[#12345A]">
              Add Parking Block to Selected Facility
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              <input
                type="text"
                placeholder="Block Name (e.g. Block D — EV North)"
                value={newBlock.name}
                onChange={(e) => setNewBlock((p) => ({ ...p, name: e.target.value }))}
                className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Code (e.g. D)"
                value={newBlock.code}
                onChange={(e) => setNewBlock((p) => ({ ...p, code: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase"
              />
              <input
                type="text"
                placeholder="Level (e.g. Level 2)"
                value={newBlock.level}
                onChange={(e) => setNewBlock((p) => ({ ...p, level: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={4}
                max={24}
                placeholder="Slots (4–24)"
                value={newBlock.capacity}
                onChange={(e) => setNewBlock((p) => ({ ...p, capacity: Number(e.target.value) }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBlockForm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-[#2475B9] px-4 py-2 text-xs font-semibold text-white">
                Create Block & Generate Bays
              </button>
            </div>
          </form>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard title="MMR Facilities" value={loading ? '—' : facilities.length} icon={Building2} accent="navy" />
          <KpiCard title="Available Bays" value={loading ? '—' : `${totalOpen} / ${totalSlots}`} icon={CheckCircle2} accent="green" />
          <KpiCard title="Mean Occupancy" value={loading ? '—' : `${avgOcc}%`} icon={Car} accent="blue" />
          <KpiCard
            title="Active / Upcoming Bookings"
            value={loading ? '—' : reservations.filter((r) => ['active', 'upcoming'].includes(r.status)).length}
            icon={Clock}
            accent="navy"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 saas-card p-5">
            <h2 className="font-display text-base font-bold text-[#12345A]">Facility Performance Overview</h2>
            <p className="text-xs text-slate-500 mb-4">Occupancy % & bay distribution across MMR facilities (DEMO)</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perfChartData} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#475569', fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Occupancy %" fill="#12345A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Available" fill="#159B68" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Occupied" fill="#DC2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 saas-card p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">Log Vehicle Entry / Exit (DEMO)</h2>
              <p className="text-xs text-slate-500">Record simulated gate movement & sync slot status</p>
            </div>

            <form onSubmit={handleLogMovement} className="space-y-3">
              <select
                value={selectedFacilityId}
                onChange={(e) => handleFacilitySwitch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-[#12345A]"
              >
                {facilities.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name} ({f.subRegion})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={movementForm.slotId}
                  onChange={(e) => setMovementForm((p) => ({ ...p, slotId: e.target.value }))}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {slots.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.slotCode} ({s.status})
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  placeholder="Plate (MH-02-AB-1120)"
                  value={movementForm.vehicleNumber}
                  onChange={(e) => setMovementForm((p) => ({ ...p, vehicleNumber: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMovementForm((p) => ({ ...p, actionType: 'entry' }))}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    movementForm.actionType === 'entry'
                      ? 'border-[#12345A] bg-[#12345A] text-white'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Incoming Entry</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMovementForm((p) => ({ ...p, actionType: 'exit' }))}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    movementForm.actionType === 'exit'
                      ? 'border-[#159B68] bg-[#159B68] text-white'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Outgoing Exit</span>
                </button>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#2475B9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e649f]"
              >
                Record Gate Event & Sync Slot
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 space-y-2 max-h-36 overflow-y-auto">
              {activities.slice(0, 5).map((a) => (
                <div key={a._id} className="text-xs flex items-start justify-between gap-2 text-slate-600">
                  <span>{a.summary}</span>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">
                    {new Date(a.occurredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Blocks Summary & Slot Availability Controls */}
        <div className="saas-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">
                Blocks ({blocks.length}) & Slot Availability Controls
              </h2>
              <p className="text-xs text-slate-500">Toggle individual bay states across blocks in the selected facility</p>
            </div>
            <select
              value={selectedFacilityId}
              onChange={(e) => handleFacilitySwitch(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#12345A]"
            >
              {facilities.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-[340px] overflow-y-auto pr-1">
            {slots.map((slot) => (
              <div key={slot._id} className="rounded-xl border border-slate-200 bg-[#F5F8FC]/60 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#12345A]">{slot.slotCode}</span>
                  <StatusBadge status={slot.status} compact />
                </div>
                <select
                  value={slot.status}
                  onChange={(e) => handleUpdateSlotStatus(slot._id, e.target.value)}
                  aria-label={`Change status for ${slot.slotCode}`}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#172B45]"
                >
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="reserved">Reserved</option>
                  <option value="unavailable">Unavailable (Maint.)</option>
                </select>
              </div>
            ))}
          </div>
        </div>

        {/* Reservations Queue */}
        <div className="saas-card p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-[#12345A]">Facility Reservations Queue</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Ref</th>
                  <th className="py-2.5 pr-4">Driver</th>
                  <th className="py-2.5 pr-4">Facility / Bay</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reservations.map((r) => (
                  <tr key={r._id}>
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-[#12345A]">{r.bookingReference}</td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#12345A]">{r.userId?.name || 'Driver'}</p>
                      <p className="text-xs text-slate-500 font-mono">{r.vehicleNumber}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {r.facilityId?.name} • <strong>{r.slotId?.slotCode}</strong>
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={r.status} compact />
                    </td>
                    <td className="py-3 text-right space-x-1.5">
                      {r.status === 'upcoming' && (
                        <button
                          type="button"
                          onClick={() => handleReservationStatus(r._id, 'active')}
                          className="rounded-lg bg-[#2475B9]/10 px-2.5 py-1 text-xs font-semibold text-[#2475B9] hover:bg-[#2475B9]/20"
                        >
                          Check In
                        </button>
                      )}
                      {(r.status === 'active' || r.status === 'upcoming') && (
                        <button
                          type="button"
                          onClick={() => handleReservationStatus(r._id, 'completed')}
                          className="rounded-lg bg-[#159B68]/10 px-2.5 py-1 text-xs font-semibold text-[#159B68] hover:bg-[#159B68]/20"
                        >
                          Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </PageMotion>
    </AppShell>
  );
}
