import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Cpu,
  Layers,
  MapPin,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const MARQUEE_ROW_1 = [
  'BKC FINANCIAL HUB •',
  'THANE GHODBUNDER •',
  'VASHI INFOTECH DECK •',
  'ANDHERI METRO BAY •',
  'DADAR TT PLAZA •',
  'PANVEL TERMINAL •',
];

const MARQUEE_ROW_2 = [
  'OVERLAP-SAFE SLOT LOCKS •',
  '6,068-VERTEX MMR POLYGON •',
  'LINEAR REGRESSION ETA •',
  'EV CHARGE CORRIDORS •',
  'AUTOMATED BLOCK BALANCING •',
  'DEMO IOT TELEMETRY •',
];

const PILLARS = [
  {
    id: 'discovery',
    code: '01',
    short: 'MMR Geo-Fencing',
    title: '6,068-Vertex MMR Polygon Discovery',
    subtitle: 'Strict Regional Perimeter',
    description:
      'Every facility query and coordinate is validated against the authoritative MMRDA polygon across Mumbai, Thane, Navi Mumbai, Kalyan, and Panvel.',
    metric: '12 Sub-Regions',
    tag: 'Geospatial Engine',
    to: '/explorer',
    cta: 'Open MMR Explorer',
    accent: '#159B68',
    icon: MapPin,
    bgGradient: 'linear-gradient(135deg, #0D2642 0%, #12345A 55%, #125847 100%)',
  },
  {
    id: 'iot-grid',
    code: '02',
    short: 'Architectural Bays',
    title: 'Bay-Level IoT Sensor Matrix',
    subtitle: 'Color + Label Clarity',
    description:
      'Inspect live simulated bay occupancy across Standard, EV Fast-Charge, Accessible, and Corporate Rental slots with zero guesswork.',
    metric: '120 Mapped Bays',
    tag: 'Simulated IoT Feed',
    to: '/parking-map',
    cta: 'View Smart Map',
    accent: '#2475B9',
    icon: Cpu,
    bgGradient: 'linear-gradient(135deg, #0E233A 0%, #153E6B 60%, #1D5E8E 100%)',
  },
  {
    id: 'block-plan',
    code: '03',
    short: 'Block Rebalancing',
    title: 'Automated Block Planning & Overflow',
    subtitle: 'Prevent Gate Bottlenecks',
    description:
      'Operators detect high-saturation levels early and convert adjacent zones into EV charging lanes or monthly rental pools with one click.',
    metric: '15 Active Blocks',
    tag: 'Capacity Control',
    to: '/block-planning',
    cta: 'Launch Block Planner',
    accent: '#159B68',
    icon: Layers,
    bgGradient: 'linear-gradient(135deg, #102B27 0%, #12345A 60%, #157F58 100%)',
  },
  {
    id: 'eta-ml',
    code: '04',
    short: 'Predictive ETA',
    title: 'Linear Regression Wait-Time Forecast',
    subtitle: 'Python FastAPI Bridge',
    description:
      'Predicts expected arrival wait minutes using occupancy percentage, incoming vehicle rate, and peak hour curve.',
    metric: 'MAE ≈ 0.105 Eval',
    tag: 'ML Prediction',
    to: '/eta-prediction',
    cta: 'Test ETA Predictor',
    accent: '#38BDF8',
    icon: TrendingUp,
    bgGradient: 'linear-gradient(135deg, #0F1E33 0%, #1A3A63 55%, #165B7A 100%)',
  },
  {
    id: 'rbac',
    code: '05',
    short: 'Role Consoles',
    title: 'Commuter, Operator & Admin Workspaces',
    subtitle: 'RBAC + JWT Security',
    description:
      'Conflict-free reservations, gate entry/exit logging, and CSV municipal audits separated cleanly across three role consoles.',
    metric: '3 Role Consoles',
    tag: 'Full-Stack Governance',
    to: '/login',
    cta: 'Open Consoles',
    accent: '#159B68',
    icon: ShieldCheck,
    bgGradient: 'linear-gradient(135deg, #12243A 0%, #12345A 55%, #1E4D5C 100%)',
  },
];

const FALLBACK_HUBS = [
  { _id: '1', code: 'MMR-BKC1', name: 'BKC Financial Hub Smart Deck', locality: 'Bandra Kurla Complex', subRegion: 'Mumbai Suburban', hourlyRate: 80, slotSummary: { available: 10, total: 24 } },
  { _id: '2', code: 'MMR-DDR1', name: 'Dadar TT Central Plaza', locality: 'Dadar East', subRegion: 'Mumbai City', hourlyRate: 70, slotSummary: { available: 5, total: 12 } },
  { _id: '3', code: 'MMR-AND1', name: 'Andheri Metro Transit Deck', locality: 'Andheri West', subRegion: 'Mumbai Suburban', hourlyRate: 60, slotSummary: { available: 4, total: 12 } },
  { _id: '4', code: 'MMR-THN1', name: 'Thane Ghodbunder Tech Park', locality: 'Ghodbunder Road', subRegion: 'Thane', hourlyRate: 50, slotSummary: { available: 7, total: 16 } },
  { _id: '5', code: 'MMR-VSH1', name: 'Vashi Infotech Mobility Deck', locality: 'Sector 30A, Vashi', subRegion: 'Navi Mumbai', hourlyRate: 50, slotSummary: { available: 7, total: 16 } },
  { _id: '6', code: 'MMR-KYN1', name: 'Kalyan Junction Smart Lot', locality: 'Kalyan West', subRegion: 'Kalyan-Dombivli', hourlyRate: 40, slotSummary: { available: 2, total: 8 } },
  { _id: '7', code: 'MMR-PNV1', name: 'Panvel Expressway Terminal', locality: 'Old Mumbai-Pune Hwy', subRegion: 'Panvel', hourlyRate: 40, slotSummary: { available: 4, total: 8 } },
  { _id: '8', code: 'MMR-MRA1', name: 'Mira Road Civic Parking Hub', locality: 'Mira Road East', subRegion: 'Mira-Bhayandar', hourlyRate: 35, slotSummary: { available: 2, total: 8 } },
  { _id: '9', code: 'MMR-VSI1', name: 'Vasai-Virar Rail Commuter Lot', locality: 'Vasai West', subRegion: 'Vasai-Virar', hourlyRate: 30, slotSummary: { available: 2, total: 8 } },
  { _id: '10', code: 'MMR-BHW1', name: 'Bhiwandi Freight & Fleet Plaza', locality: 'Dhamankar Naka', subRegion: 'Bhiwandi', hourlyRate: 35, slotSummary: { available: 1, total: 8 } },
];

export default function ScrollExperienceSections({ facilities = [], onSelectHub }) {
  const rootRef = useRef(null);
  const [activePillar, setActivePillar] = useState(0);
  const [stripPaused, setStripPaused] = useState(false);

  const hubList = facilities.length > 0 ? facilities : FALLBACK_HUBS;

  // Effect 6 auto-advance when user isn't hovering/focusing the expanding strip
  useEffect(() => {
    if (stripPaused) return undefined;
    const timer = window.setInterval(() => {
      setActivePillar((prev) => (prev + 1) % PILLARS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [stripPaused]);

  // Effects 4 & 7: sliding .blk blocks + .hub-row scrub light-up
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const ctx = gsap.context(() => {
      // Effect 4: .blk blocks wipe in from scaleX: 0 with left transform-origin
      gsap.from('.blk', {
        scaleX: 0,
        duration: 0.9,
        stagger: 0.14,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.blk-stage',
          start: 'top 80%',
          once: true,
        },
      });

      // Effect 7: Each hub row starts at opacity: 0.12 and scrubs to 1
      gsap.utils.toArray('.hub-row').forEach((row) => {
        gsap.fromTo(
          row,
          { opacity: 0.12 },
          {
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: row,
              start: 'top 92%',
              end: 'top 60%',
              scrub: true,
            },
          }
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, [hubList.length]);

  const row1Repeated = [...MARQUEE_ROW_1, ...MARQUEE_ROW_1, ...MARQUEE_ROW_1, ...MARQUEE_ROW_1];
  const row2Repeated = [...MARQUEE_ROW_2, ...MARQUEE_ROW_2, ...MARQUEE_ROW_2, ...MARQUEE_ROW_2];

  return (
    <div id="post-intro" ref={rootRef}>
      {/* =========================================================
          EFFECT 4: HIGHLIGHTED HEADLINE + SLIDING BLOCKS
          ========================================================= */}
      <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-8">
        <div className="blk-stage grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-[var(--acc)]">
              04 / Telemetry Architecture
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#12345A] leading-[1.08]">
              Parking intelligence that reacts in{' '}
              <span className="hl">real time</span> across every block.
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--muted)] max-w-xl">
              Each facility is partitioned into monitored IoT blocks so congestion never compounds at the entry boom barrier.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/explorer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#12345A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e2947] transition-colors"
              >
                <span>Inspect Live Bays</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/block-planning"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#12345A] hover:border-[var(--acc)] transition-colors"
              >
                <span>Block Rebalancer</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3.5">
            {[
              {
                label: 'Block A — Executive & Rapid Entry',
                pct: 75,
                note: '18 / 24 bays active (DEMO)',
                barColor: '#12345A',
              },
              {
                label: 'Block B — EV Fast-Charge Corridor',
                pct: 63,
                note: '10 / 16 bays charging',
                barColor: 'var(--acc)',
              },
              {
                label: 'Block C — Monthly Corporate Rental Pool',
                pct: 57,
                note: '9 / 16 reserved passes',
                barColor: '#2475B9',
              },
              {
                label: 'Predicted Gate Wait (Linear Regression)',
                pct: 28,
                note: '1.4 min estimated queue',
                barColor: 'var(--acc)',
              },
            ].map((row) => (
              <div
                key={row.label}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-[#12345A]">
                  <span>{row.label}</span>
                  <span className="font-mono text-xs text-[var(--acc)]">{row.note}</span>
                </div>
                <div className="mt-2.5 h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="blk h-full rounded-full"
                    style={{ width: `${row.pct}%`, background: row.barColor }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          EFFECT 5: PURE CSS DUAL-ROW MARQUEE
          ========================================================= */}
      <section aria-label="MMR Corridors Marquee" className="border-y border-slate-200 bg-[#12345A] py-5 text-white">
        <div className="mq">
          <div className="mq-track flex items-center gap-8 whitespace-nowrap font-mono text-xs sm:text-sm font-semibold tracking-widest text-emerald-300">
            {row1Repeated.map((item, idx) => (
              <span key={`r1-${idx}`} className="inline-flex items-center gap-3">
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="mq mq--rev mt-3">
          <div className="mq-track flex items-center gap-8 whitespace-nowrap font-mono text-[11px] sm:text-xs font-medium tracking-widest text-slate-300">
            {row2Repeated.map((item, idx) => (
              <span key={`r2-${idx}`} className="inline-flex items-center gap-3">
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          EFFECT 6: EXPANDING PILLAR STRIP (flex:1 -> .on flex:6)
          ========================================================= */}
      <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-[var(--acc)]">
              05 / Platform Pillars
            </p>
            <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#12345A]">
              Five synchronized layers of the ParkEase IoT stack
            </h2>
          </div>
          <p className="font-mono text-xs text-[var(--muted)]">
            Hover or tap any pillar to expand
          </p>
        </div>

        <div
          className="strip"
          onMouseEnter={() => setStripPaused(true)}
          onMouseLeave={() => setStripPaused(false)}
        >
          {PILLARS.map((p, idx) => {
            const isOn = activePillar === idx;
            const Icon = p.icon;
            return (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                aria-expanded={isOn}
                onMouseEnter={() => setActivePillar(idx)}
                onFocus={() => setActivePillar(idx)}
                onClick={() => setActivePillar(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActivePillar(idx);
                  }
                }}
                style={{ background: p.bgGradient }}
                className={`pc flex flex-col justify-between p-5 sm:p-7 ${isOn ? 'on' : ''}`}
              >
                {/* Decorative Subtle Blueprint Grid inside card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                    backgroundSize: '36px 36px',
                  }}
                />

                {/* Top row: Code + Inactive Vertical Label */}
                <div className="relative z-10 flex items-start justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 font-mono text-xs font-bold text-emerald-300 backdrop-blur">
                    {p.code}
                  </span>
                  <span className="pc-vert font-mono text-xs font-semibold uppercase tracking-widest text-white/80">
                    {p.short}
                  </span>
                </div>

                {/* Expanded Card Body */}
                <div className="pc-body relative z-10 mt-auto space-y-4 max-w-lg">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-emerald-300 backdrop-blur">
                    <Icon className="h-3.5 w-3.5" />
                    <span>{p.tag}</span>
                  </div>
                  <div>
                    <p className="font-mono text-xs uppercase tracking-wider text-slate-300">
                      {p.subtitle}
                    </p>
                    <h3 className="mt-1 text-xl sm:text-2xl font-extrabold text-white leading-tight">
                      {p.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-200">
                    {p.description}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
                    <span className="font-mono text-xs font-bold text-emerald-300">
                      {p.metric}
                    </span>
                    <Link
                      to={p.to}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--acc)] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition"
                    >
                      <span>{p.cta}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =========================================================
          EFFECT 7: HUB LIST THAT LIGHTS UP ON SCROLL
          ========================================================= */}
      <section className="border-y border-slate-200 bg-white py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-[var(--acc)]">
                06 / Live Corridor Index
              </p>
              <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#12345A]">
                10 Verified MMR Smart Parking Hubs
              </h2>
            </div>
            <p className="text-sm text-[var(--muted)] max-w-md">
              Each corridor illuminates as it enters your viewport. Select any hub to inspect it on the interactive MMR map below.
            </p>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {hubList.map((hub, idx) => {
              const open = hub.slotSummary?.available ?? 0;
              const total = hub.slotSummary?.total ?? hub.totalSlots ?? 0;
              return (
                <button
                  key={hub._id || hub.code}
                  type="button"
                  onClick={() => {
                    if (onSelectHub) onSelectHub(hub);
                    const mapEl = document.getElementById('mmr-coverage');
                    if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="hub-row group w-full py-5 px-2 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-[#F6F7F4] cursor-pointer"
                >
                  <div className="flex items-center gap-4 sm:gap-6">
                    <span className="font-mono text-xs font-bold text-[var(--muted)] w-7">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#12345A] group-hover:text-[var(--acc)] transition-colors">
                          {hub.name}
                        </span>
                        <span className="rounded-md border border-slate-200 bg-[#F6F7F4] px-2 py-0.5 font-mono text-[10px] font-bold text-[#12345A]">
                          {hub.code}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs sm:text-sm text-[var(--muted)]">
                        {hub.locality} • {hub.subRegion}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 sm:gap-8 pl-11 sm:pl-0">
                    <div className="text-right">
                      <p className="font-mono text-xs font-bold text-[var(--acc)] tabular-nums">
                        {open}/{total} OPEN
                      </p>
                      <p className="font-mono text-[11px] text-[var(--muted)]">
                        ₹{hub.hourlyRate}/hr
                      </p>
                    </div>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#12345A] group-hover:border-[var(--acc)] group-hover:bg-[var(--acc)] group-hover:text-white transition-colors">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
