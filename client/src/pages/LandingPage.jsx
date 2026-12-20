import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  MapPin,
  MapPinned,
  Search,
  Send,
  ShieldCheck,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import HeroVisual from '../components/HeroVisual';
import BrandLogo from '../components/BrandLogo';
import MmrMap from '../components/MmrMap';
import ScrollStoryHero from '../components/ScrollStoryHero';
import ScrollExperienceSections from '../components/ScrollExperienceSections';
import BlurText from '../components/reactbits/BlurText';
import SpotlightCard from '../components/reactbits/SpotlightCard';
import { CountUpMetric, RevealBlock } from '../components/motion/MotionPrimitives';
import { api } from '../api/client';
import { detectOutOfRegionQuery, MMR_SUBREGIONS } from '../utils/mmrGeo';
import { useToast } from '../context/ToastContext';

gsap.registerPlugin(ScrollTrigger);

const WORKFLOW_STEPS = [
  { step: '01', title: 'Discover', text: 'Search verified parking hubs strictly within the MMR boundary.' },
  { step: '02', title: 'Check Availability', text: 'Inspect bay counts and Linear Regression ETA wait estimates.' },
  { step: '03', title: 'Select Slot', text: 'Pick a green available bay directly on the architectural layout.' },
  { step: '04', title: 'Reserve', text: 'Lock your arrival window with conflict-free time validation.' },
  { step: '05', title: 'Park', text: 'Check in at the facility gate while operators monitor turnover.' },
];

const PREVIEW_TABS = [
  {
    id: 'occupancy',
    label: 'Occupancy & Block Allocation',
    title: 'Automated Block Rebalancing Across Levels',
    description:
      'Compare saturation across blocks in real time (simulated telemetry) and apply EV or rental pool adjustments with one click.',
    highlights: [
      { label: 'Block A — Executive Entry', value: '75% occupied', bar: 75, color: 'bg-[#2475B9]' },
      { label: 'Block B — EV Charge Corridor', value: '63% occupied', bar: 63, color: 'bg-[#159B68]' },
      { label: 'Block C — Monthly Rental Zone', value: '57% occupied', bar: 57, color: 'bg-[#12345A]' },
    ],
  },
  {
    id: 'slots',
    label: 'Architectural Slot Grid',
    title: 'Bay-Level Status Clarity Without Visual Guesswork',
    description:
      'Every bay pairs color with explicit status icons and labels across Available, Occupied, Reserved, and Unavailable states.',
    bays: [
      { code: 'A-01', status: 'Available', cls: 'border-[#159B68] bg-[#159B68]/10 text-[#159B68]' },
      { code: 'A-02', status: 'Occupied', cls: 'border-red-300 bg-red-50 text-red-700' },
      { code: 'A-03', status: 'Reserved', cls: 'border-[#2475B9] bg-[#2475B9]/10 text-[#2475B9]' },
      { code: 'A-04', status: 'Unavailable', cls: 'border-slate-300 bg-slate-100 text-slate-600' },
      { code: 'B-01', status: 'Available', cls: 'border-[#159B68] bg-[#159B68]/10 text-[#159B68]' },
      { code: 'B-02', status: 'Available', cls: 'border-[#159B68] bg-[#159B68]/10 text-[#159B68]' },
    ],
  },
  {
    id: 'eta',
    label: 'Linear Regression ETA',
    title: 'Modular Prediction Bridge Ready for Python ML APIs',
    description:
      'Estimates availability wait time from occupancy saturation, arrival flow rate, and hour-of-day demand.',
    metrics: [
      { k: 'Sample Prediction', v: '1.56 min (Immediate)' },
      { k: 'Recorded Offline MAE', v: '~0.105 (Historical Eval)' },
      { k: 'Recorded Offline R²', v: '~0.9998 (Historical Eval)' },
    ],
  },
];

export default function LandingPage() {
  const { showToast } = useToast();
  const [stats, setStats] = useState({ facilities: 10, totalSlots: 120, availableSlots: 44, reservations: 4 });
  const [facilities, setFacilities] = useState([]);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [activeSubRegion, setActiveSubRegion] = useState('all');
  const [mmrSearch, setMmrSearch] = useState('');
  const [activeTab, setActiveTab] = useState('occupancy');
  const [contactForm, setContactForm] = useState({ name: '', email: '', organization: '', message: '' });
  const [contactSent, setContactSent] = useState(false);

  const currentYear = 2026;

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);
    const rafTick = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(rafTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(rafTick);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    api
      .get('/platform/stats')
      .then((res) => {
        if (res.data?.data) setStats(res.data.data);
      })
      .catch(() => {});

    api
      .get('/facilities')
      .then((res) => {
        const list = res.data?.data || [];
        setFacilities(list);
        if (list[0]) setSelectedFacility(list[0]);
        window.requestAnimationFrame(() => ScrollTrigger.refresh());
      })
      .catch(() => {});
  }, []);

  const outOfRegionHit = useMemo(() => detectOutOfRegionQuery(mmrSearch), [mmrSearch]);

  const filteredMmrFacilities = useMemo(() => {
    if (outOfRegionHit) return [];
    return facilities.filter((f) => {
      const matchSub = activeSubRegion === 'all' || f.subRegion === activeSubRegion;
      const q = mmrSearch.trim().toLowerCase();
      const matchQ =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.locality.toLowerCase().includes(q) ||
        f.subRegion.toLowerCase().includes(q) ||
        f.zone.toLowerCase().includes(q);
      return matchSub && matchQ;
    });
  }, [facilities, activeSubRegion, mmrSearch, outOfRegionHit]);

  const activePreview = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email) || !contactForm.message.trim()) {
      showToast('Please enter your name, a valid email address, and a message.', 'error');
      return;
    }
    setContactSent(true);
    showToast('Inquiry submitted (demo contact form).');
    setContactForm({ name: '', email: '', organization: '', message: '' });
  };

  return (
    <div id="home" className="min-h-screen bg-[var(--bg)] text-[#172B45]">
      <Navbar />

      {/* SIGNATURE PINNED INTRO + SCROLL-DRAWN SVG BEZIER LINE */}
      <ScrollStoryHero stats={stats} />

      {/* SCROLL-DRIVEN TELEMETRY BLOCKS, CSS MARQUEE, EXPANDING PILLAR STRIP & HUB LIGHT-UP LIST */}
      <ScrollExperienceSections facilities={facilities} onSelectHub={setSelectedFacility} />

      {/* INTERACTIVE MMR TELEMETRY GRID */}
      <section className="relative border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-18 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#12345A]/15 bg-[#F5F8FC] px-3.5 py-1.5 text-xs font-semibold text-[#12345A]">
                <MapPin className="h-3.5 w-3.5 text-[#159B68]" />
                <span>Park Smart. Live Easy. • Mumbai Metropolitan Region (MMR)</span>
              </div>

              <h2 className="font-display text-4xl font-extrabold tracking-tight text-[#12345A] sm:text-5xl lg:text-[3.35rem] leading-[1.06]">
                <BlurText
                  text="The Future of Parking Starts Here."
                  delay={65}
                  animateBy="words"
                  direction="top"
                  trigger="load"
                  className="text-[#12345A]"
                />
              </h2>

              <p className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-600">
                Smarter parking allocation, intelligent space planning and seamless urban mobility — built for the
                Mumbai Metropolitan Region.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/explorer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#12345A] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0e2947] transition-colors"
                >
                  <span>Explore Smart Parking</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#product-preview"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#2475B9]/30 bg-white px-6 py-3.5 text-sm font-semibold text-[#12345A] hover:bg-[#F5F8FC] transition-colors"
                >
                  <span>Discover ParkEase</span>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-100 max-w-lg">
                <div>
                  <p className="font-display text-2xl font-bold text-[#12345A]">
                    <CountUpMetric value={stats.facilities || 10} />
                  </p>
                  <p className="text-xs text-slate-500">MMR Hubs Active</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#159B68]">
                    <CountUpMetric value={stats.availableSlots || 44} />
                  </p>
                  <p className="text-xs text-slate-500">Open Bays (Demo)</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#2475B9]">12</p>
                  <p className="text-xs text-slate-500">MMR Sub-Regions</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroVisual />
            </div>
          </div>
        </div>
      </section>

      {/* PRODUCT PREVIEW */}
      <section id="product-preview" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <RevealBlock>
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-[#2475B9]">Application Preview</p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#12345A]">
                One unified platform for commuters, operators, and city admins
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {PREVIEW_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#12345A] text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 saas-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#159B68]/10 px-3 py-1 text-xs font-semibold text-[#159B68]">
                <Cpu className="h-3.5 w-3.5" />
                Live Workspace Module
              </span>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#12345A]">{activePreview.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{activePreview.description}</p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/explorer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#159B68] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#118257]"
                >
                  <span>Open MMR Explorer</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-[#12345A] hover:bg-slate-50"
                >
                  <span>Role Console Login</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-[#F5F8FC] p-5">
              {activeTab === 'occupancy' && (
                <div className="space-y-4">
                  {activePreview.highlights.map((item) => (
                    <div key={item.label} className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#12345A]">{item.label}</span>
                        <span className="font-mono text-[#2475B9]">{item.value}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.bar}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'slots' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {activePreview.bays.map((b) => (
                    <div key={b.code} className={`rounded-xl border-2 p-3.5 ${b.cls}`}>
                      <p className="font-mono text-sm font-bold">{b.code}</p>
                      <p className="mt-1 text-xs font-semibold">{b.status}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'eta' && (
                <div className="space-y-3">
                  {activePreview.metrics.map((m) => (
                    <div key={m.k} className="flex items-center justify-between rounded-xl bg-white border border-slate-200 px-4 py-3 text-sm">
                      <span className="font-medium text-slate-600">{m.k}</span>
                      <span className="font-mono font-bold text-[#12345A]">{m.v}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* FEATURES — ASYMMETRIC ARCHITECTURAL LAYOUT */}
      <section id="features" className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#159B68]">Core Architecture</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#12345A]">
              Built for urban mobility intelligence, not static listings
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Highlighted Signature Feature Card */}
            <SpotlightCard
              theme="light"
              spotlightColor="#159B68"
              intensity={0.14}
              className="lg:col-span-7 !rounded-2xl !border !border-slate-200 !p-7 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#12345A] text-white">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#12345A]">
                  Automated Block Planning & Smart Space Allocation
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Prevents gate bottlenecks by analyzing occupancy spread across blocks and proposing dynamic EV bay
                  conversions, overflow routing, and corporate rental pools.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#12345A]">
                <span className="rounded-lg bg-[#F5F8FC] border border-slate-200 px-3 py-1.5">Block Capacity Balancing</span>
                <span className="rounded-lg bg-[#F5F8FC] border border-slate-200 px-3 py-1.5">EV & Rental Pool Reallocation</span>
              </div>
            </SpotlightCard>

            {/* Secondary ETA Feature */}
            <div className="lg:col-span-5 rounded-2xl bg-[#12345A] p-7 text-white flex flex-col justify-between">
              <div className="space-y-3">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-emerald-300">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-bold">Linear Regression ETA Prediction</h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  Predicts availability wait times from occupancy saturation, arrival rates, and temporal patterns
                  through a Python-ready prediction service.
                </p>
              </div>
              <div className="mt-6 rounded-xl bg-white/10 p-3.5 text-xs space-y-1">
                <p className="font-mono font-bold text-emerald-300">Recorded Offline Eval: MAE ≈ 0.105 • R² ≈ 0.9998</p>
                <p className="text-[11px] text-slate-300">
                  Previously recorded offline model evaluation results; not guaranteed live performance.
                </p>
              </div>
            </div>

            {/* Asymmetric 4-Module Row */}
            {[
              {
                icon: MapPinned,
                title: 'MMR-Wide Discovery',
                desc: 'Authoritative MMRDA boundary enforcement keeps search and markers strictly within MMR.',
              },
              {
                icon: Clock,
                title: 'Conflict-Free Reservations',
                desc: 'Overlapping time-window checks block double-booking on the same parking bay.',
              },
              {
                icon: Building2,
                title: 'Operator & Facility Control',
                desc: 'Manage block slots, log gate entries/exits, and toggle maintenance status instantly.',
              },
              {
                icon: BarChart3,
                title: 'Occupancy & Admin Analytics',
                desc: 'Track daily occupancy curves, weekly booking trends, and facility utilization.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="lg:col-span-3 saas-card saas-card-hover p-5 space-y-2.5">
                  <Icon className="h-5 w-5 text-[#2475B9]" />
                  <h3 className="font-display text-base font-bold text-[#12345A]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SOLUTIONS */}
      <section id="solutions" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-[#2475B9]">Role-Based Solutions</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#12345A]">
              Designed for every stakeholder in the MMR parking ecosystem
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Separate, purpose-built workspaces enforce role permissions while keeping occupancy, reservations, and block
              plans synchronized.
            </p>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {[
              {
                role: 'Parking Users & Daily Commuters',
                tag: 'Commuter Experience',
                color: 'border-l-[#159B68]',
                body: 'Explore verified MMR garages on a split-screen map, inspect green available bays, estimate availability wait time, and manage or cancel bookings.',
              },
              {
                role: 'Parking Facility Operators',
                tag: 'Operations Console',
                color: 'border-l-[#2475B9]',
                body: 'Onboard MMR facilities, rebalance block allocations, toggle bay maintenance, process check-ins, and log gate traffic movements.',
              },
              {
                role: 'Platform & Municipal Administrators',
                tag: 'Governance & Analytics',
                color: 'border-l-[#12345A]',
                body: 'Govern users, operators, facilities, and blocks while auditing daily occupancy, weekly booking trends, and CSV reports.',
              },
            ].map((s) => (
              <div key={s.role} className={`saas-card border-l-4 ${s.color} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{s.tag}</span>
                  <h3 className="font-display text-base font-bold text-[#12345A]">{s.role}</h3>
                  <p className="text-xs sm:text-sm text-slate-600">{s.body}</p>
                </div>
                <Link
                  to="/login"
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#12345A] hover:bg-slate-50"
                >
                  <span>Demo</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#159B68]">How It Works</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#12345A]">
              Discover → Check Availability → Select Slot → Reserve → Park
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map((w) => (
              <div key={w.step} className="rounded-2xl border border-slate-200 bg-[#F5F8FC] p-5 flex flex-col justify-between">
                <div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#12345A] font-mono text-xs font-bold text-white">
                    {w.step}
                  </span>
                  <h3 className="mt-3.5 font-display text-base font-bold text-[#12345A]">{w.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{w.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DEDICATED MMR COVERAGE MAP SECTION */}
      <section id="mmr-coverage" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#2475B9]">Exclusive Service Perimeter</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#12345A]">
              Mumbai Metropolitan Region (MMR) Coverage
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Geospatial validation restricts every facility, marker, and search exclusively to the MMRDA service
              boundary.
            </p>
          </div>
          <Link
            to="/explorer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#12345A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0e2947]"
          >
            <span>Launch Full Split-Screen Explorer</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="saas-card p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <MmrMap
              facilities={filteredMmrFacilities}
              selectedFacilityId={selectedFacility?._id}
              onSelectFacility={setSelectedFacility}
              heightClass="h-[430px]"
            />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={mmrSearch}
                  onChange={(e) => setMmrSearch(e.target.value)}
                  placeholder="Try Bandra, Thane, Vashi, Panvel — or Pune to test boundary"
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-[#2475B9] focus:outline-none"
                />
              </div>

              {outOfRegionHit && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    <strong>Outside MMR Boundary:</strong> "{mmrSearch}" is outside the Mumbai Metropolitan Region.
                    ParkEase serves MMR municipalities only.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveSubRegion('all')}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                    activeSubRegion === 'all' ? 'bg-[#12345A] text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  All MMR
                </button>
                {MMR_SUBREGIONS.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setActiveSubRegion(sub)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      activeSubRegion === sub ? 'bg-[#159B68] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 max-h-[245px] overflow-y-auto pr-1">
              {filteredMmrFacilities.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                  No MMR facilities match your current locality filter.
                </div>
              ) : (
                filteredMmrFacilities.map((f) => (
                  <button
                    key={f._id}
                    type="button"
                    onClick={() => setSelectedFacility(f)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      selectedFacility?._id === f._id
                        ? 'border-[#12345A] bg-[#F5F8FC]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-bold text-[#12345A]">{f.name}</span>
                      <span className="font-mono text-xs font-bold text-[#159B68]">₹{f.hourlyRate}/hr</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{f.locality} • {f.subRegion}</span>
                      <span className="font-semibold text-[#2475B9]">
                        {f.slotSummary?.available ?? 0}/{f.slotSummary?.total ?? 0} open
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* TECHNOLOGY & IMPACT (HONEST, NO INVENTED STATS) */}
      <section id="about" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#12345A] p-8 sm:p-10 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Technology & Integrity</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Honest engineering for real urban parking complexity
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Rather than inventing unverified emissions or city-wide traffic claims, ParkEase focuses on verifiable
                software architecture: geospatial boundary validation, overlap-safe reservation locks, automated block
                rebalancing heuristics, and modular Linear Regression ETA estimation.
              </p>
            </div>
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {[
                {
                  title: '6,068-Vertex MMR Polygon',
                  text: 'Point-in-polygon validation on both Express API and Leaflet client prevents out-of-region listings.',
                },
                {
                  title: 'Transparent Simulation',
                  text: 'Where IoT sensors are absent, occupancy is explicitly marked DEMO Simulated Telemetry.',
                },
                {
                  title: 'Modular Python ETA Bridge',
                  text: 'Decoupled Linear Regression service with offline benchmark metrics MAE ≈ 0.105, R² ≈ 0.9998.',
                },
                {
                  title: 'RBAC + JWT Security',
                  text: 'Bcrypt password hashing and role guards separate User, Operator, and Administrator permissions.',
                },
              ].map((card) => (
                <div key={card.title} className="rounded-xl border border-white/10 bg-white/[0.06] p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-white">
                    <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
                    <span>{card.title}</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-[#159B68]">Contact</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#12345A]">
              Inquire about MMR facility onboarding
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Submit a facility inquiry to explore automated block planning, rental slot allocation, or API integration
              across Mumbai, Thane, Navi Mumbai, and surrounding MMR corridors.
            </p>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 space-y-1.5">
              <p className="font-semibold text-[#12345A]">Service Region Notice</p>
              <p>ParkEase operates exclusively within the Mumbai Metropolitan Region (MMR), Maharashtra, India.</p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form onSubmit={handleContactSubmit} className="saas-card p-6 space-y-4">
              {contactSent && (
                <div className="flex items-center gap-2 rounded-xl border border-[#159B68]/30 bg-[#159B68]/10 px-4 py-3 text-sm font-medium text-[#12345A]">
                  <CheckCircle2 className="h-4 w-4 text-[#159B68]" />
                  <span>Inquiry recorded for demonstration review.</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Aarav Joshi"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="aarav@facility.in"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="c-org" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                  MMR Locality / Organization (Optional)
                </label>
                <input
                  id="c-org"
                  type="text"
                  value={contactForm.organization}
                  onChange={(e) => setContactForm((p) => ({ ...p, organization: e.target.value }))}
                  placeholder="e.g. Thane Commercial Plaza"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="c-msg" className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                  Message
                </label>
                <textarea
                  id="c-msg"
                  rows={3}
                  value={contactForm.message}
                  onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Describe your parking facility capacity or mobility goals..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2475B9] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#12345A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0e2947]"
              >
                <Send className="h-4 w-4" />
                <span>Submit Inquiry</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-[#12345A] text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-2.5">
            <BrandLogo dark showTagline />
            <p className="text-xs text-slate-300 leading-relaxed max-w-sm">
              Smart parking allocation, automated block planning, and ETA prediction built exclusively for the Mumbai
              Metropolitan Region (MMR).
            </p>
          </div>
          <div className="md:col-span-3 space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider text-slate-400">Navigation</p>
            <div className="flex flex-col space-y-1.5 text-slate-200">
              <a href="#home" className="hover:text-white">Home</a>
              <a href="#features" className="hover:text-white">Features</a>
              <a href="#how-it-works" className="hover:text-white">How It Works</a>
              <a href="#mmr-coverage" className="hover:text-white">MMR Coverage</a>
            </div>
          </div>
          <div className="md:col-span-4 space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider text-slate-400">Product & Region</p>
            <div className="flex flex-col space-y-1.5 text-slate-200">
              <Link to="/explorer" className="hover:text-white">Interactive MMR Explorer</Link>
              <Link to="/login" className="hover:text-white">Console Login</Link>
              <Link to="/register" className="hover:text-white">Create Account</Link>
              <span className="text-slate-400 pt-1">Service Boundary: MMR, Maharashtra, India</span>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-[11px] text-slate-400">
          © {currentYear} ParkEase — Park Smart. Live Easy. Demo telemetry & offline model benchmarks clearly labeled.
        </div>
      </footer>
    </div>
  );
}
