import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Cpu, MapPin, Zap, Clock, Layers } from 'lucide-react';

const MMR_NODES = [
  { id: 'bkc', label: 'BKC Financial Hub', subRegion: 'Mumbai Suburban', open: 10, total: 24, occ: 58, eta: '1.4 min', x: '26%', y: '62%' },
  { id: 'thane', label: 'Thane Ghodbunder', subRegion: 'Thane', open: 7, total: 16, occ: 56, eta: '1.2 min', x: '54%', y: '34%' },
  { id: 'vashi', label: 'Vashi Infotech Deck', subRegion: 'Navi Mumbai', open: 7, total: 16, occ: 56, eta: '1.3 min', x: '58%', y: '66%' },
  { id: 'kalyan', label: 'Kalyan Junction', subRegion: 'Kalyan-Dombivli', open: 2, total: 8, occ: 75, eta: '3.1 min', x: '78%', y: '36%' },
];

const MINI_BAYS = [
  { id: 'A-01', status: 'available', kind: 'STD' },
  { id: 'A-02', status: 'occupied', kind: 'STD' },
  { id: 'A-03', status: 'reserved', kind: 'RNT' },
  { id: 'B-01', status: 'available', kind: 'EV' },
  { id: 'B-02', status: 'occupied', kind: 'EV' },
  { id: 'B-03', status: 'available', kind: 'EV' },
];

export default function HeroVisual() {
  const reduced = useReducedMotion();
  const [activeNode, setActiveNode] = useState(MMR_NODES[0]);

  const bayColors = {
    available: 'border-[#159B68]/45 bg-[#159B68]/10 text-[#159B68]',
    occupied: 'border-red-200 bg-red-50 text-red-700',
    reserved: 'border-[#2475B9]/40 bg-[#2475B9]/10 text-[#2475B9]',
  };

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      className="relative rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xl shadow-[#12345A]/10"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#12345A] text-white">
            <MapPin className="h-4 w-4 text-emerald-300" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              MMR Mobility Intelligence
            </p>
            <p className="text-sm font-bold text-[#12345A]">{activeNode.label}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2475B9]/25 bg-[#2475B9]/10 px-2.5 py-1 text-[11px] font-semibold text-[#2475B9]">
          <Cpu className="h-3 w-3" />
          DEMO Telemetry
        </span>
      </div>

      {/* Geospatial MMR Mini-Map + Slot Architecture Split */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3.5">
        {/* Left: Stylized MMR Spatial Node Plane */}
        <div className="sm:col-span-6 relative rounded-xl border border-slate-200 bg-[#F5F8FC] p-3.5 min-h-[215px] overflow-hidden">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span>MMR Perimeter Grid</span>
            <span className="text-[#159B68]">Active Zone</span>
          </div>

          {/* Subtle MMR Corridor SVG Lines */}
          <svg viewBox="0 0 240 160" className="absolute inset-0 h-full w-full opacity-40 pointer-events-none" aria-hidden="true">
            <path
              d="M42,35 L105,22 L178,40 L205,86 L168,138 L92,142 L55,112 L42,68 Z"
              fill="#159B68"
              fillOpacity="0.1"
              stroke="#12345A"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <path d="M62,102 L128,55 L186,58" stroke="#2475B9" strokeWidth="1.2" strokeDasharray="3 3" fill="none" />
            <path d="M62,102 L138,108" stroke="#159B68" strokeWidth="1.2" fill="none" />
          </svg>

          {/* Interactive MMR Facility Nodes */}
          {MMR_NODES.map((node) => {
            const selected = activeNode.id === node.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveNode(node)}
                style={{ left: node.x, top: node.y }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1 text-[10px] font-bold shadow-sm transition-all cursor-pointer ${
                  selected
                    ? 'z-10 border-[#159B68] bg-[#12345A] text-white scale-105'
                    : 'border-slate-300 bg-white text-[#12345A] hover:border-[#2475B9]'
                }`}
              >
                {node.label.split(' ')[0]} • {node.open}
              </button>
            );
          })}

          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between rounded-lg bg-white/90 border border-slate-200 px-2.5 py-1.5 text-[11px]">
            <span className="font-semibold text-[#12345A]">{activeNode.subRegion}</span>
            <span className="font-mono font-bold text-[#159B68]">{activeNode.open}/{activeNode.total} open</span>
          </div>
        </div>

        {/* Right: Slot Visualization + Block Allocation */}
        <div className="sm:col-span-6 rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1 text-[#12345A]">
              <Layers className="h-3.5 w-3.5 text-[#2475B9]" />
              Block A & EV Bay Matrix
            </span>
            <span className="font-mono text-[#159B68]">{activeNode.occ}% occ</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {MINI_BAYS.map((bay) => (
              <div
                key={bay.id}
                className={`rounded-lg border p-2 flex flex-col justify-between min-h-[54px] ${bayColors[bay.status]}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold">{bay.id}</span>
                  {bay.kind === 'EV' && <Zap className="h-2.5 w-2.5" />}
                </div>
                <span className="text-[9px] font-bold uppercase">{bay.status}</span>
              </div>
            ))}
          </div>

          {/* Allocation Bar */}
          <div className="rounded-lg bg-[#F5F8FC] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-600">Automated Block Balance</span>
              <span className="font-mono font-bold text-[#12345A]">Optimal</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden flex">
              <div className="bg-red-500" style={{ width: '48%' }} />
              <div className="bg-[#2475B9]" style={{ width: '18%' }} />
              <div className="bg-[#159B68]" style={{ width: '34%' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Metric Strip */}
      <div className="mt-3.5 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-slate-100 bg-[#F5F8FC] px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Open Bays</p>
          <p className="mt-0.5 font-display text-lg font-bold text-[#159B68] tabular-nums">
            {activeNode.open} / {activeNode.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-[#F5F8FC] px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1">
            <Clock className="h-3 w-3 text-[#2475B9]" /> Model ETA
          </p>
          <p className="mt-0.5 font-display text-lg font-bold text-[#2475B9] tabular-nums">{activeNode.eta}</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-[#F5F8FC] px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Service Scope</p>
          <p className="mt-0.5 font-display text-sm font-bold text-[#12345A]">MMR Verified</p>
        </div>
      </div>
    </motion.div>
  );
}
