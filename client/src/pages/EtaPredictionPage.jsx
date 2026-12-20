import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Clock, Cpu, Play, TrendingUp, CheckCircle2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import AppShell from '../components/AppShell';
import TelemetryNotice from '../components/TelemetryNotice';
import { api, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

const DAYS = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 0, label: 'Sunday' },
];

export default function EtaPredictionPage() {
  const { showToast } = useToast();
  const [facilities, setFacilities] = useState([]);
  const [history, setHistory] = useState([]);
  const [benchmarkSeries, setBenchmarkSeries] = useState([]);
  const [metrics, setMetrics] = useState({
    mae: 0.105,
    r2: 0.9998,
    evaluationLabel: 'Previously recorded offline model evaluation results (not guaranteed live performance)',
  });

  const [form, setForm] = useState({
    facilityId: '',
    hourOfDay: 12,
    dayOfWeek: 3,
    occupancyPct: 78,
    incomingRatePerHour: 22,
  });
  const [latestResult, setLatestResult] = useState(null);
  const [running, setRunning] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [facRes, histRes] = await Promise.all([api.get('/facilities'), api.get('/predictions/history')]);
      const facList = facRes.data?.data || [];
      setFacilities(facList);
      if (facList.length > 0 && !form.facilityId) {
        setForm((p) => ({ ...p, facilityId: facList[0]._id, occupancyPct: facList[0].occupancyRate || 75 }));
      }
      const histData = histRes.data?.data;
      if (histData) {
        setHistory(histData.history || []);
        setBenchmarkSeries(histData.benchmarkSeries || []);
        if (histData.recordedModelMetrics) setMetrics(histData.recordedModelMetrics);
        if (histData.history?.[0] && !latestResult) {
          setLatestResult(histData.history[0]);
        }
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load ETA prediction data.'), 'error');
    }
  }, [form.facilityId, latestResult, showToast]);

  useEffect(() => {
    loadData();
  }, []);

  const handleFacilitySelect = (fid) => {
    const match = facilities.find((f) => f._id === fid);
    setForm((p) => ({
      ...p,
      facilityId: fid,
      occupancyPct: match?.occupancyRate ?? p.occupancyPct,
    }));
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    if (!form.facilityId) {
      showToast('Please select a parking facility first.', 'error');
      return;
    }

    setRunning(true);
    try {
      const res = await api.post('/predictions/eta', {
        facilityId: form.facilityId,
        hourOfDay: Number(form.hourOfDay),
        dayOfWeek: Number(form.dayOfWeek),
        occupancyPct: Number(form.occupancyPct),
        incomingRatePerHour: Number(form.incomingRatePerHour),
      });
      const prediction = res.data?.data?.prediction;
      setLatestResult(prediction);
      showToast(`ETA prediction completed: ~${prediction.predictedEtaMinutes} min.`);
      const histRes = await api.get('/predictions/history');
      setHistory(histRes.data?.data?.history || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'ETA prediction failed.'), 'error');
    } finally {
      setRunning(false);
    }
  };

  return (
    <AppShell
      title="ETA Prediction Engine"
      subtitle="Linear Regression-based estimated parking availability time with modular Python ML API support"
    >
      <TelemetryNotice
        title="Model & Simulation Notice"
        message="Live predictions run against simulated facility occupancy via the modular Linear Regression service (configured for external Python FastAPI integration via PYTHON_PREDICTION_API_URL)."
        compact
      />

      {/* Recorded Offline Evaluation Metrics + Explicit Disclaimer */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4 saas-card p-5 border-l-4 border-l-[#159B68]">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recorded Model MAE
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-[#12345A] tabular-nums">
            ~{metrics.mae}
          </p>
          <p className="mt-1 text-xs text-slate-500">Mean Absolute Error (previously recorded evaluation)</p>
        </div>

        <div className="lg:col-span-4 saas-card p-5 border-l-4 border-l-[#2475B9]">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recorded Model R² Score
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-[#12345A] tabular-nums">
            ~{metrics.r2}
          </p>
          <p className="mt-1 text-xs text-slate-500">Coefficient of determination (offline validation)</p>
        </div>

        <div className="lg:col-span-4 saas-card p-5 bg-amber-50/70 border-amber-200 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
              Benchmark Evaluation Disclaimer
            </p>
            <p className="text-xs text-amber-800 leading-relaxed">
              The MAE (~0.105) and R² (~0.9998) figures represent <strong>previously recorded offline model
              evaluation results</strong>, not guaranteed live sensor performance.
            </p>
          </div>
        </div>
      </div>

      {/* Predictor Form + Latest Result */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handlePredict} className="lg:col-span-5 saas-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#12345A]">Run Linear Regression ETA Estimate</h2>
              <p className="text-xs text-slate-500">Adjust occupancy and traffic inflow parameters</p>
            </div>
            <Cpu className="h-5 w-5 text-[#2475B9]" />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Target Facility
            </label>
            <select
              value={form.facilityId}
              onChange={(e) => handleFacilitySelect(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none"
            >
              {facilities.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name} ({f.slotSummary?.available ?? 0} open)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Hour of Day (0–23)
              </label>
              <input
                type="number"
                min={0}
                max={23}
                value={form.hourOfDay}
                onChange={(e) => setForm((p) => ({ ...p, hourOfDay: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#2475B9] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Day of Week
              </label>
              <select
                value={form.dayOfWeek}
                onChange={(e) => setForm((p) => ({ ...p, dayOfWeek: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#2475B9] focus:outline-none"
              >
                {DAYS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1">
              <span>Simulated Occupancy (%)</span>
              <span className="font-mono text-[#12345A]">{form.occupancyPct}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={form.occupancyPct}
              onChange={(e) => setForm((p) => ({ ...p, occupancyPct: Number(e.target.value) }))}
              className="w-full accent-[#2475B9]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1">
              <span>Incoming Arrival Rate (vehicles / hr)</span>
              <span className="font-mono text-[#12345A]">{form.incomingRatePerHour} / hr</span>
            </div>
            <input
              type="range"
              min={4}
              max={50}
              value={form.incomingRatePerHour}
              onChange={(e) => setForm((p) => ({ ...p, incomingRatePerHour: Number(e.target.value) }))}
              className="w-full accent-[#159B68]"
            />
          </div>

          <button
            type="submit"
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#12345A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0e2947] disabled:opacity-60 transition-colors"
          >
            <Play className="h-4 w-4" />
            <span>{running ? 'Computing ETA…' : 'Predict Parking Availability ETA'}</span>
          </button>
        </form>

        {/* Latest Output & Historical Chart */}
        <div className="lg:col-span-7 space-y-6">
          <div className="saas-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Latest Prediction Output
                </p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-display text-3xl sm:text-4xl font-bold text-[#12345A] tabular-nums">
                    {latestResult ? `${latestResult.predictedEtaMinutes} min` : '—'}
                  </span>
                  {latestResult && (
                    <span className="text-xs font-semibold text-[#159B68]">
                      ±{latestResult.confidenceIntervalMinutes} min band
                    </span>
                  )}
                </div>
              </div>

              {latestResult && (
                <div className="rounded-xl border border-[#2475B9]/25 bg-[#2475B9]/10 px-3.5 py-2 text-right">
                  <p className="text-xs font-bold text-[#12345A]">{latestResult.predictedAvailabilityLabel}</p>
                  <p className="text-[11px] text-slate-500">{latestResult.modelEngine}</p>
                </div>
              )}
            </div>
          </div>

          <div className="saas-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#12345A]">
                  Historical Predicted vs Observed Availability Time
                </h2>
                <p className="text-xs text-slate-500">
                  Simulated hourly curve comparing Linear Regression predictions (min) against benchmark observations
                </p>
              </div>
              <TrendingUp className="h-4 w-4 text-[#159B68]" />
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={benchmarkSeries} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="interval" tick={{ fill: '#475569', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#475569', fontSize: 12 }} unit="m" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="predictedMin"
                    name="Predicted ETA (min)"
                    stroke="#2475B9"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="observedMin"
                    name="Simulated Observed (min)"
                    stroke="#159B68"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Prediction Audit Log */}
      <div className="saas-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#12345A]">Recent Prediction History (MongoDB)</h2>
            <p className="text-xs text-slate-500">Logged Linear Regression ETA runs across facilities</p>
          </div>
          <Clock className="h-4 w-4 text-slate-400" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4">Facility</th>
                <th className="py-2.5 pr-4">Inputs</th>
                <th className="py-2.5 pr-4">Predicted ETA</th>
                <th className="py-2.5 pr-4">Availability Outlook</th>
                <th className="py-2.5">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {history.map((item) => (
                <tr key={item._id}>
                  <td className="py-3 pr-4 font-semibold text-[#12345A]">
                    {item.facilityId?.name || 'Facility'}
                  </td>
                  <td className="py-3 pr-4 text-slate-600 font-mono">
                    {item.inputs?.occupancyPct}% occ • {item.inputs?.incomingRatePerHour}/hr • {item.inputs?.hourOfDay}:00
                  </td>
                  <td className="py-3 pr-4 font-bold text-[#2475B9] tabular-nums">
                    {item.predictedEtaMinutes} min
                  </td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#159B68]/10 px-2.5 py-0.5 font-medium text-[#159B68]">
                      <CheckCircle2 className="h-3 w-3" />
                      {item.predictedAvailabilityLabel}
                    </span>
                  </td>
                  <td className="py-3 text-slate-500">{item.modelSource}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
