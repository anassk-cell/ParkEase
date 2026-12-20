import { useCallback, useEffect, useMemo, useState } from 'react';
import { Layers, Sparkles, CheckCircle2, Clock, ArrowUpRight, Info, Sliders } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import AppShell from '../components/AppShell';
import KpiCard from '../components/KpiCard';
import TelemetryNotice from '../components/TelemetryNotice';
import { PageMotion } from '../components/motion/MotionPrimitives';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const SCENARIO_PRESETS = [
  {
    id: 'baseline',
    label: 'Live DB Baseline',
    description: 'Uses current simulated occupancy directly from MongoDB blocks.',
    occDelta: 0,
    evBoost: 0,
  },
  {
    id: 'morning-rush',
    label: 'Morning Peak (BKC / Rail)',
    description: 'Simulates +16% short-term commuter arrival surge in entry blocks.',
    occDelta: 16,
    evBoost: 1,
  },
  {
    id: 'ev-surge',
    label: 'EV Charging Surge',
    description: 'Simulates elevated EV demand requiring dynamic bay conversion.',
    occDelta: 10,
    evBoost: 3,
  },
];

export default function BlockPlanningPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState({ facilities: [], blocks: [], suggestions: [], summary: {} });
  const [facilityId, setFacilityId] = useState('');
  const [scenarioId, setScenarioId] = useState('baseline');
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState('');

  const canApply = user && ['operator', 'admin'].includes(user.role);

  const loadPlanning = useCallback(
    async (targetFacilityId = '') => {
      setLoading(true);
      try {
        const query = targetFacilityId ? `?facilityId=${targetFacilityId}` : '';
        const res = await api.get(`/block-planning${query}`);
        const payload = res.data?.data || { facilities: [], blocks: [], suggestions: [], summary: {} };
        setData(payload);
        if (!targetFacilityId && payload.selectedFacilityId) {
          setFacilityId(payload.selectedFacilityId);
        }
      } catch (err) {
        showToast(getErrorMessage(err, 'Unable to load block planning overview.'), 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadPlanning('');
  }, [loadPlanning]);

  const handleFacilityChange = (nextId) => {
    setFacilityId(nextId);
    loadPlanning(nextId);
  };

  const handleApplySuggestion = async (suggestion) => {
    setApplyingId(suggestion.id);
    try {
      const res = await api.post('/block-planning/apply', {
        facilityId: facilityId || data.selectedFacilityId,
        targetBlockId: suggestion.targetBlockId,
        actionType: suggestion.actionType,
      });
      showToast(res.data?.message || 'Block allocation plan applied.');
      await loadPlanning(facilityId || data.selectedFacilityId);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to apply allocation plan.'), 'error');
    } finally {
      setApplyingId('');
    }
  };

  const activeScenario = SCENARIO_PRESETS.find((s) => s.id === scenarioId) || SCENARIO_PRESETS[0];

  const scenarioBlocks = useMemo(() => {
    return (data.blocks || []).map((b) => {
      const projectedOcc = Math.min(98, Math.max(10, b.occupancyPct + activeScenario.occDelta));
      return {
        ...b,
        projectedOcc,
        projectedEfficiency: Math.min(100, Math.round(projectedOcc * 0.92 + 5)),
      };
    });
  }, [data.blocks, activeScenario]);

  const chartData = scenarioBlocks.map((b) => ({
    block: `Block ${b.code}`,
    'Projected Occ %': b.projectedOcc,
    'Target %': b.targetUtilizationPct,
  }));

  return (
    <AppShell
      title="Automated Block Planning"
      subtitle="Signature feature: Transparent demonstration planning heuristic for MMR parking block optimization"
      actions={
        <select
          value={facilityId}
          onChange={(e) => handleFacilityChange(e.target.value)}
          aria-label="Select MMR facility for block planning"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#12345A] focus:border-[#2475B9] focus:outline-none"
        >
          {(data.facilities || []).map((f) => (
            <option key={f._id} value={f._id}>
              {f.name} ({f.subRegion})
            </option>
          ))}
        </select>
      }
    >
      <PageMotion className="space-y-6">
        <TelemetryNotice
          title="Demonstration Planning Engine"
          message={
            data.algorithmNote ||
            'Block rebalancing suggestions use a transparent demonstration heuristic over simulated MMR occupancy rather than a proprietary field-deployed optimizer.'
          }
          compact
        />

        {/* Scenario Switcher */}
        <div className="saas-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-4 w-4 text-[#2475B9]" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#12345A]">Explore Allocation Scenario</p>
              <p className="text-xs text-slate-500">{activeScenario.description}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {SCENARIO_PRESETS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioId(sc.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  scenarioId === sc.id
                    ? 'bg-[#12345A] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Planned Blocks"
            value={loading ? '—' : data.summary?.totalBlocks ?? 0}
            subtitle="Active architectural zones"
            icon={Layers}
            accent="navy"
          />
          <KpiCard
            title="Total Slot Pool"
            value={loading ? '—' : data.summary?.totalSlots ?? 0}
            subtitle={`${data.summary?.totalAvailable ?? 0} open right now`}
            icon={CheckCircle2}
            accent="green"
          />
          <KpiCard
            title="Scenario Avg Occupancy"
            value={
              loading
                ? '—'
                : `${Math.min(98, (data.summary?.avgOccupancyPct ?? 0) + activeScenario.occDelta)}%`
            }
            subtitle="Target sweet spot: 78–85%"
            icon={Sparkles}
            accent="blue"
          />
          <KpiCard
            title="Estimated Availability"
            value={
              loading
                ? '—'
                : data.summary?.estimatedOverallWaitMinutes === 0 && activeScenario.occDelta === 0
                ? 'Immediate'
                : `~${(data.summary?.estimatedOverallWaitMinutes + activeScenario.occDelta * 0.15).toFixed(1)} min`
            }
            subtitle="Simulated gate-to-bay wait"
            icon={Clock}
            accent="green"
          />
        </div>

        {/* Block Layout Visualization + Utilization Chart */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 saas-card p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">
                Facility Block Layout & Slot Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Live slot statuses inside each block + projected scenario utilization
              </p>
            </div>

            <div className="space-y-4">
              {scenarioBlocks.map((block) => (
                <div key={block._id} className="rounded-2xl border border-slate-200 bg-[#F5F8FC]/70 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[#12345A] px-2 py-0.5 font-mono text-xs font-bold text-white">
                          BLOCK {block.code}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">{block.level}</span>
                        <span className="text-[11px] font-medium text-[#2475B9]">{block.purpose}</span>
                      </div>
                      <h3 className="mt-1 font-display text-sm font-bold text-[#12345A]">{block.name}</h3>
                    </div>
                    <span className="font-display text-lg font-bold text-[#2475B9] tabular-nums">
                      {block.projectedOcc}%
                    </span>
                  </div>

                  {/* Mini Bay Heatmap Strip */}
                  <div className="flex flex-wrap gap-1.5">
                    {(block.slots || []).map((s) => {
                      const dotColor =
                        s.status === 'available'
                          ? 'bg-[#159B68] text-white'
                          : s.status === 'occupied'
                          ? 'bg-red-500 text-white'
                          : s.status === 'reserved'
                          ? 'bg-[#2475B9] text-white'
                          : 'bg-slate-400 text-white';
                      return (
                        <span
                          key={s._id}
                          title={`${s.slotCode} (${s.slotType}) — ${s.status}`}
                          className={`rounded-md px-2 py-1 font-mono text-[10px] font-bold ${dotColor}`}
                        >
                          {s.slotCode}
                        </span>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div className="rounded-lg bg-white px-2.5 py-1.5 border border-slate-100">
                      <span className="text-slate-400 block">Open Capacity</span>
                      <strong className="text-[#159B68]">{block.counts.available} / {block.slotCount}</strong>
                    </div>
                    <div className="rounded-lg bg-white px-2.5 py-1.5 border border-slate-100">
                      <span className="text-slate-400 block">EV / Rental Pool</span>
                      <strong className="text-[#12345A]">
                        {block.byType.ev} EV • {block.byType.rental} Rental
                      </strong>
                    </div>
                    <div className="rounded-lg bg-white px-2.5 py-1.5 border border-slate-100">
                      <span className="text-slate-400 block">Utilization Target</span>
                      <strong className="text-[#2475B9]">{block.targetUtilizationPct}%</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="saas-card p-5">
              <h2 className="font-display text-base font-bold text-[#12345A]">Block Occupancy vs Target Utilization</h2>
              <p className="text-xs text-slate-500 mb-4">Scenario saturation vs target ceiling</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="block" tick={{ fill: '#475569', fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 12 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Projected Occ %" fill="#2475B9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Target %" fill="#159B68" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="saas-card p-5 bg-[#12345A] text-white space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                <Info className="h-4 w-4" />
                <span>Why Automated Block Planning Matters</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                High-density MMR facilities frequently hit saturation near main arrival ramps while deeper blocks stay
                under-utilized. By quantifying block spread and flagging EV/rental conversion opportunities, operators
                reduce entry-lane queues without building extra concrete capacity.
              </p>
            </div>
          </div>
        </div>

        {/* Suggested Allocation Plans */}
        <div className="saas-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">Suggested Automated Allocation Plans</h2>
              <p className="text-xs text-slate-500">
                Computed from live block occupancy spread and EV/rental slot distribution
              </p>
            </div>
            {!canApply && (
              <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                Sign in as Operator or Administrator to execute plans
              </span>
            )}
          </div>

          {(data.suggestions || []).length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              Blocks are balanced — no reallocation needed right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.suggestions.map((sug) => (
                <div
                  key={sug.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#159B68]/10 px-2.5 py-1 text-[11px] font-bold text-[#159B68]">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      +{sug.projectedUtilizationGainPct}% Projected Gain
                    </span>
                    <h3 className="mt-3 font-display text-sm font-bold text-[#12345A]">{sug.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{sug.description}</p>
                  </div>

                  {canApply && (
                    <button
                      type="button"
                      disabled={applyingId === sug.id}
                      onClick={() => handleApplySuggestion(sug)}
                      className="w-full rounded-xl bg-[#12345A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0e2947] disabled:opacity-60 transition-colors"
                    >
                      {applyingId === sug.id ? 'Applying Plan…' : 'Apply Allocation Plan'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </PageMotion>
    </AppShell>
  );
}
