import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Download,
  Layers,
  ParkingSquare,
  ShieldCheck,
  TrendingUp,
  Users,
  Trash2,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import AppShell from '../components/AppShell';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import TelemetryNotice from '../components/TelemetryNotice';
import { PageMotion } from '../components/motion/MotionPrimitives';
import { api, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [anaRes, usrRes, facRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users'),
        api.get('/facilities'),
      ]);
      setAnalytics(anaRes.data?.data || null);
      setUsers(usrRes.data?.data || []);
      setFacilities(facRes.data?.data || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load admin analytics.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleUpdateUser = async (userId, updates) => {
    try {
      await api.patch(`/admin/users/${userId}`, updates);
      showToast('User permissions updated.');
      await loadAdminData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update user.'), 'error');
    }
  };

  const handleToggleBlockAutoPlan = async (blockId, currentAuto) => {
    try {
      await api.patch(`/block-planning/blocks/${blockId}`, { autoPlanEnabled: !currentAuto });
      showToast(`Block auto-planning ${!currentAuto ? 'enabled' : 'paused'}.`);
      await loadAdminData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update block.'), 'error');
    }
  };

  const handleDeleteFacility = async (facilityId, name) => {
    try {
      await api.delete(`/facilities/${facilityId}`);
      showToast(`Removed facility "${name}".`);
      await loadAdminData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not remove facility.'), 'error');
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Facility Code', 'Name', 'MMR Sub-Region', 'Hourly Rate (INR)', 'Available', 'Occupied', 'Occupancy %'],
      ...facilities.map((f) => [
        f.code,
        f.name,
        f.subRegion,
        f.hourlyRate,
        f.slotSummary?.available ?? 0,
        f.slotSummary?.occupied ?? 0,
        f.occupancyRate ?? 0,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `parkease-mmr-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported ParkEase MMR utilization report (CSV).');
  };

  const filteredUsers = useMemo(() => {
    if (roleFilter === 'all') return users;
    return users.filter((u) => u.role === roleFilter);
  }, [users, roleFilter]);

  const kpis = analytics?.kpis || {};
  const charts = analytics?.charts || {};
  const blocks = analytics?.blocks || [];

  return (
    <AppShell
      title="Administrator Governance & MMR Analytics"
      subtitle="Manage users, operators, MMR facilities, parking blocks, and utilization telemetry"
      actions={
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#12345A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0e2947]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV Report</span>
        </button>
      }
    >
      <PageMotion className="space-y-6">
        <TelemetryNotice compact />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <KpiCard title="Registered Users" value={loading ? '—' : kpis.totalUsers ?? 0} icon={Users} accent="navy" />
          <KpiCard title="MMR Facilities" value={loading ? '—' : kpis.totalFacilities ?? 0} icon={Building2} accent="blue" />
          <KpiCard title="Parking Blocks" value={loading ? '—' : kpis.totalBlocks ?? 0} icon={Layers} accent="navy" />
          <KpiCard title="Total Slots (Occ)" value={loading ? '—' : `${kpis.totalSlots ?? 0} (${kpis.currentOccupancyPct ?? 0}%)`} icon={ParkingSquare} accent="green" />
          <KpiCard
            title="Reservations (Rev)"
            value={loading ? '—' : `${kpis.reservationStats?.total ?? 0} (₹${kpis.reservationStats?.totalRevenue ?? 0})`}
            icon={ShieldCheck}
            accent="blue"
          />
        </div>

        {/* 4 Interactive Admin Charts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="saas-card p-5">
            <h2 className="font-display text-base font-bold text-[#12345A]">Daily Parking Occupancy (DEMO)</h2>
            <p className="text-xs text-slate-500 mb-4">Hourly occupied vs available capacity curve across MMR</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.dailyOccupancy || []} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="hour" tick={{ fill: '#475569', fontSize: 12 }} />
                  <YAxis unit="%" tick={{ fill: '#475569', fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="occupiedPct" name="Occupied %" stroke="#2475B9" fill="#2475B9" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="availablePct" name="Available %" stroke="#159B68" fill="#159B68" fillOpacity={0.15} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="saas-card p-5">
            <h2 className="font-display text-base font-bold text-[#12345A]">Weekly Booking Trends (DEMO)</h2>
            <p className="text-xs text-slate-500 mb-4">Simulated weekly reservation volume & INR revenue</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.weeklyBookings || []} margin={{ top: 5, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="day" tick={{ fill: '#475569', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#475569', fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="bookings" name="Bookings" stroke="#12345A" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="revenue" name="Revenue (₹)" stroke="#159B68" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="saas-card p-5">
            <h2 className="font-display text-base font-bold text-[#12345A]">MMR Facility Utilization</h2>
            <p className="text-xs text-slate-500 mb-4">Live MongoDB occupancy % per MMR facility</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyUtilization || []} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="facility" tick={{ fill: '#475569', fontSize: 10 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fill: '#475569', fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="utilizationPct" name="Utilization %" fill="#12345A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="saas-card p-5">
            <h2 className="font-display text-base font-bold text-[#12345A]">Available vs Occupied Slots</h2>
            <p className="text-xs text-slate-500 mb-4">Live bay status distribution across all MMR facilities</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.slotDistribution || []}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {(charts.slotDistribution || []).map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* User & Operator Management */}
        <div className="saas-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">User & Operator Management</h2>
              <p className="text-xs text-slate-500">Adjust role assignments and account status</p>
            </div>
            <div className="flex items-center gap-1.5">
              {['all', 'user', 'operator', 'admin'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                    roleFilter === r ? 'bg-[#12345A] text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Name & Email</th>
                  <th className="py-2.5 pr-4">Vehicle</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Toggle Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u._id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#12345A]">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">{u.vehicleNumber || '—'}</td>
                    <td className="py-3 pr-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleUpdateUser(u._id, { role: e.target.value })}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#12345A]"
                      >
                        <option value="user">Parking User</option>
                        <option value="operator">Parking Operator</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={u.isActive ? 'active' : 'unavailable'} compact />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleUpdateUser(u._id, { isActive: !u.isActive })}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Parking Block Governance */}
        <div className="saas-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">Parking Block Management</h2>
              <p className="text-xs text-slate-500">Review blocks across MMR facilities and toggle automated planning</p>
            </div>
            <TrendingUp className="h-4 w-4 text-[#159B68]" />
          </div>
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Facility</th>
                  <th className="py-2.5 pr-4">Block</th>
                  <th className="py-2.5 pr-4">Level / Purpose</th>
                  <th className="py-2.5 pr-4">Capacity</th>
                  <th className="py-2.5 text-right">Auto-Plan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {blocks.map((b) => (
                  <tr key={b._id}>
                    <td className="py-2.5 pr-4 font-semibold text-[#12345A]">{b.facilityId?.name || 'Facility'}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{b.code} — {b.name}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">{b.level} • {b.purpose}</td>
                    <td className="py-2.5 pr-4 font-semibold text-[#2475B9] tabular-nums">{b.capacity} bays</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleBlockAutoPlan(b._id, b.autoPlanEnabled)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          b.autoPlanEnabled
                            ? 'bg-[#159B68]/10 text-[#159B68]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {b.autoPlanEnabled ? 'Enabled' : 'Paused'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Facility Management */}
        <div className="saas-card p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-[#12345A]">MMR Facility Management</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Code</th>
                  <th className="py-2.5 pr-4">Facility</th>
                  <th className="py-2.5 pr-4">MMR Sub-Region</th>
                  <th className="py-2.5 pr-4">Rate / Occ</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {facilities.map((f) => (
                  <tr key={f._id}>
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-[#12345A]">{f.code}</td>
                    <td className="py-3 pr-4 font-semibold text-[#12345A]">{f.name}</td>
                    <td className="py-3 pr-4 text-xs text-slate-500">
                      {f.subRegion} ({f.locality})
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#2475B9] tabular-nums">
                      ₹{f.hourlyRate}/hr • {f.occupancyRate}%
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={f.status} compact />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteFacility(f._id, f.name)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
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
