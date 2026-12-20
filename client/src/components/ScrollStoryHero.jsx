import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, Cpu, MapPin, Radio } from 'lucide-react';
import BrandLogo from './BrandLogo';

gsap.registerPlugin(ScrollTrigger);

/**
 * Normalized Bezier segments [ctrl1x, ctrl1y, ctrl2x, ctrl2y, endX, endY]
 * expressed as fractions [0..1] of the pinned stage dimensions.
 * Crosses itself in the center-right quadrant to create a continuous loop
 * representing vehicles routing from congestion into live IoT bays.
 */
const START_PT = [0.06, 0.24];
const SEG = [
  [0.24, 0.06, 0.44, 0.14, 0.56, 0.42],
  [0.68, 0.72, 0.88, 0.64, 0.79, 0.31],
  [0.71, 0.08, 0.38, 0.25, 0.48, 0.58],
  [0.56, 0.83, 0.22, 0.86, 0.16, 0.54],
  [0.11, 0.28, 0.36, 0.78, 0.5, 0.77],
  [0.66, 0.76, 0.84, 0.56, 0.93, 0.68],
];

function buildScaledPath(width, height) {
  const w = Math.max(320, width);
  const h = Math.max(520, height);
  const startX = (START_PT[0] * w).toFixed(1);
  const startY = (START_PT[1] * h).toFixed(1);
  const curves = SEG.map(([c1x, c1y, c2x, c2y, ex, ey]) => {
    return `C ${(c1x * w).toFixed(1)} ${(c1y * h).toFixed(1)}, ${(c2x * w).toFixed(1)} ${(c2y * h).toFixed(1)}, ${(ex * w).toFixed(1)} ${(ey * h).toFixed(1)}`;
  });
  return `M ${startX} ${startY} ${curves.join(' ')}`;
}

export default function ScrollStoryHero({ stats }) {
  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const trackPathRef = useRef(null);
  const drawPathRef = useRef(null);
  const dotRef = useRef(null);
  const [progressPct, setProgressPct] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 0
  );

  useEffect(() => {
    const stage = stageRef.current;
    const drawPath = drawPathRef.current;
    const trackPath = trackPathRef.current;
    const svg = svgRef.current;
    const dot = dotRef.current;
    if (!stage || !drawPath || !trackPath || !svg) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let totalLength = 0;

    const syncGeometry = () => {
      const rect = stage.getBoundingClientRect();
      const d = buildScaledPath(rect.width, rect.height);
      svg.setAttribute('viewBox', `0 0 ${Math.max(320, rect.width)} ${Math.max(520, rect.height)}`);
      trackPath.setAttribute('d', d);
      drawPath.setAttribute('d', d);
      totalLength = drawPath.getTotalLength();
      drawPath.style.strokeDasharray = `${totalLength}`;
      if (reducedMotion) {
        drawPath.style.strokeDashoffset = '0';
      }
    };

    syncGeometry();

    if (reducedMotion) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      const P = { v: 0 };
      drawPath.style.strokeDashoffset = `${totalLength}`;

      gsap.set('.b1', { opacity: 1, y: 0, filter: 'blur(0px)' });
      gsap.set(['.b2', '.b3', '.finale'], { opacity: 0, y: 50, filter: 'blur(14px)' });
      gsap.set('.band', { yPercent: 100 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: '+=4600',
          scrub: 0.6,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // Continuous line draw across the entire pinned story (0 -> 4.2s timeline units)
      tl.to(
        P,
        {
          v: 1,
          duration: 4.2,
          ease: 'none',
          onUpdate: () => {
            if (!totalLength) return;
            const offset = totalLength * (1 - P.v);
            drawPath.style.strokeDashoffset = `${offset}`;
            setProgressPct(Math.round(P.v * 100));
            if (dot) {
              const pt = drawPath.getPointAtLength(totalLength * P.v);
              dot.setAttribute('cx', `${pt.x}`);
              dot.setAttribute('cy', `${pt.y}`);
              dot.style.opacity = P.v > 0.01 && P.v < 0.99 ? '1' : '0';
            }
          },
        },
        0
      );

      // Swap words: b1 out -> b2 in
      tl.to('.b1', { opacity: 0, y: -50, filter: 'blur(14px)', duration: 0.55, ease: 'power2.in' }, 0.85)
        .to('.b2', { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.65, ease: 'power2.out' }, 1.15);

      // Swap words: b2 out -> b3 in
      tl.to('.b2', { opacity: 0, y: -50, filter: 'blur(14px)', duration: 0.55, ease: 'power2.in' }, 2.1)
        .to('.b3', { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.65, ease: 'power2.out' }, 2.4);

      // Swap words: b3 out -> Finale logo + buttons + sliding green .band
      tl.to('.b3', { opacity: 0, y: -50, filter: 'blur(14px)', duration: 0.55, ease: 'power2.in' }, 3.3)
        .to('.finale', { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.7, ease: 'power3.out' }, 3.55)
        .to('.band', { yPercent: 0, duration: 0.85, ease: 'power3.out' }, 3.6);
    }, stageRef);

    const onResize = () => {
      syncGeometry();
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      ctx.revert();
    };
  }, []);

  const handleSkipIntro = () => {
    const target = document.getElementById('post-intro');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="intro"
      ref={stageRef}
      aria-label="ParkEase IoT Scroll-Drawn Story"
      className="border-b border-slate-200/80"
    >
      {/* Subtle architectural coordinate grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(18,52,90,0.12) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Top HUD Telemetry Bar (offset below sticky h-16 Navbar) */}
      <div className="pointer-events-none absolute inset-x-0 top-20 z-20 mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-3.5 py-1.5 text-[11px] font-semibold text-[#12345A] shadow-sm backdrop-blur">
          <Radio className="h-3.5 w-3.5 text-[var(--acc)]" />
          <span>ParkEase IoT • Mumbai Metropolitan Region</span>
          <span className="hidden sm:inline font-mono text-[10px] text-[var(--muted)]">
            • {stats?.facilities || 10} HUBS
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <span className="rounded-full border border-slate-200/90 bg-white/90 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#12345A] shadow-sm backdrop-blur tabular-nums">
            TRACE {String(progressPct).padStart(3, '0')}%
          </span>
          <button
            type="button"
            onClick={handleSkipIntro}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-[#12345A] shadow-sm hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
          >
            <span>Skip</span>
            <ArrowDown className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Scroll-Drawn SVG Bezier Curve */}
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id="parkease-line-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          ref={trackPathRef}
          fill="none"
          stroke="var(--line-track)"
          strokeWidth="2"
          strokeDasharray="6 8"
          strokeLinecap="round"
        />
        <path
          ref={drawPathRef}
          fill="none"
          stroke="var(--acc)"
          strokeWidth="3.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#parkease-line-glow)"
        />
        <circle
          ref={dotRef}
          r="6"
          fill="#ffffff"
          stroke="var(--acc)"
          strokeWidth="3.5"
          style={{ opacity: 0 }}
        />
      </svg>

      {/* Word Layer 1 */}
      <div className="ib b1 z-10">
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--muted)] shadow-xs">
          01 / Urban Friction
        </span>
        <h1 className="max-w-4xl text-3xl font-extrabold tracking-tight text-[#12345A] sm:text-5xl lg:text-6xl leading-[1.08]">
          Every morning across MMR,{' '}
          <span className="hl">thousands of cars</span> circle the same blocks.
        </h1>
        <p className="mt-4 max-w-xl text-sm sm:text-base text-[var(--muted)]">
          Scroll to trace how live bay telemetry connects Bandra, Thane, Vashi, and Panvel along one route.
        </p>
        <div className="mt-8 inline-flex items-center gap-2 font-mono text-xs font-medium text-[var(--acc)]">
          <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          <span>SCROLL TO DRAW SIGNAL PATH</span>
        </div>
      </div>

      {/* Word Layer 2 */}
      <div className="ib b2 z-10">
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--muted)] shadow-xs">
          02 / Hidden Capacity
        </span>
        <h2 className="max-w-4xl text-3xl font-extrabold tracking-tight text-[#12345A] sm:text-5xl lg:text-6xl leading-[1.08]">
          Meanwhile, <span className="hl">open IoT bays</span> sit unseen two turns away — unmapped and idle.
        </h2>
        <p className="mt-4 max-w-xl text-sm sm:text-base text-[var(--muted)]">
          Without block-level sensing and predictive wait queues, commuters queue at full gates while Level 2 stays empty.
        </p>
      </div>

      {/* Word Layer 3 */}
      <div className="ib b3 z-10">
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--muted)] shadow-xs">
          03 / Synchronized Grid
        </span>
        <h2 className="max-w-4xl text-3xl font-extrabold tracking-tight text-[#12345A] sm:text-5xl lg:text-6xl leading-[1.08]">
          Until every sensor, gate, and ETA <span className="hl">locks onto one live line.</span>
        </h2>
        <p className="mt-4 max-w-xl text-sm sm:text-base text-[var(--muted)]">
          6,068-vertex MMR perimeter validation, overlap-safe slot locks, and Linear Regression ETA forecasting.
        </p>
      </div>

      {/* Finale Layer (Logo + Actions) */}
      <div className="ib finale z-10 pb-24 sm:pb-28">
        <div className="pointer-events-auto flex flex-col items-center rounded-3xl border border-slate-200/90 bg-white/92 px-7 py-8 sm:px-10 sm:py-10 shadow-2xl shadow-[#12345A]/10 backdrop-blur-md">
          <BrandLogo showTagline />
          <h2 className="mt-5 max-w-2xl text-2xl font-extrabold tracking-tight text-[#12345A] sm:text-4xl">
            Park Smart. Live Easy.
          </h2>
          <p className="mt-2.5 max-w-lg text-sm text-[var(--muted)]">
            Explore {stats?.facilities || 10} verified MMR parking facilities, inspect {stats?.totalSlots || 120} architectural bays, or launch the operator console.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/explorer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#12345A] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0e2947] transition-colors"
            >
              <span>Explore MMR Parking</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#12345A] hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors"
            >
              <Cpu className="h-4 w-4 text-[var(--acc)]" />
              <span>Open IoT Consoles</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Sliding Accent Finale Band */}
      <div className="band z-20 px-4 py-4 sm:py-5 shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs sm:text-sm font-semibold">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            <span>Mumbai Metropolitan Region (MMR) • Verified Smart Parking Telemetry Network</span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px] sm:text-xs">
            <span>{stats?.availableSlots ?? 44} OPEN BAYS (DEMO)</span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline">MAE ≈ 0.105 OFFLINE EVAL</span>
          </div>
        </div>
      </div>
    </section>
  );
}
