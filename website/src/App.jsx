import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import Scene from './scene/Scene.jsx';
import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';
import Reveal from './components/Reveal.jsx';
import CountUp from './components/CountUp.jsx';
import BayGrid from './components/BayGrid.jsx';
import SpotlightCard from './components/SpotlightCard.jsx';
import MmrMap from './components/MmrMap.jsx';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STEPS = [
  { n: '01', title: 'Search', text: 'Search by area, hub, or landmark. Every result stays inside the MMR boundary.' },
  { n: '02', title: 'See', text: 'Each bay shows one true state: open, held, or taken. No guesswork.' },
  { n: '03', title: 'Reserve', text: 'Pick a bay and a window. ParkEase checks the window against other holds.' },
  { n: '04', title: 'Park', text: 'Drive in and check in at the gate. The bay is yours.' },
];

const CARDS = [
  {
    title: 'Wait time that holds up',
    text: 'A regression model scores wait time from live occupancy, arrival flow, and hour of day.',
    metric: 'MAE ~0.105',
    tag: 'Prediction',
  },
  {
    title: 'No double bookings',
    text: 'Reservation windows are checked against each other before a slot is held.',
    metric: '0 clashes',
    tag: 'Reservations',
  },
  {
    title: 'One clear view',
    text: 'Operators see bay states, turnover, and block balance across every hub at a glance.',
    metric: '10 hubs',
    tag: 'Operations',
  },
];

const SCRIM_LEFT =
  'bg-[linear-gradient(90deg,rgba(5,8,15,0.97)_0%,rgba(5,8,15,0.93)_45%,rgba(5,8,15,0.72)_64%,rgba(5,8,15,0.28)_82%,rgba(5,8,15,0)_100%)]';
const SCRIM_RIGHT =
  'bg-[linear-gradient(270deg,rgba(5,8,15,0.97)_0%,rgba(5,8,15,0.93)_45%,rgba(5,8,15,0.72)_64%,rgba(5,8,15,0.28)_82%,rgba(5,8,15,0)_100%)]';
// Small screens put text across the full width, so the scrim runs top to bottom.
const SCRIM_MOBILE =
  'bg-[linear-gradient(180deg,rgba(5,8,15,0.93)_0%,rgba(5,8,15,0.86)_38%,rgba(5,8,15,0.78)_64%,rgba(5,8,15,0.94)_100%)]';

function Scrim({ side }) {
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 hidden sm:block ${side === 'left' ? SCRIM_LEFT : SCRIM_RIGHT}`}
      />
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 sm:hidden ${SCRIM_MOBILE}`} />
    </>
  );
}

export default function App() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    const lenis = new Lenis({
      autoRaf: true,
      anchors: true,
      duration: 1.15,
      smoothWheel: true,
    });
    lenis.on('scroll', ScrollTrigger.update);
    // Web fonts can shift section heights.
    document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
    return () => lenis.destroy();
  }, []);

  return (
    <div className="relative min-h-screen bg-ink text-white">
      <a
        href="#story"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-glow focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-[#03251a]"
      >
        Skip to content
      </a>

      <Scene />
      <Nav />

      <main className="relative z-10">
        <Hero />

        {/* 01 — The problem */}
        <section
          id="story"
          aria-labelledby="story-title"
          className="relative flex min-h-[100svh] items-center px-5 py-28 sm:px-8 sm:py-36"
        >
          <Scrim side="left" />
          <div className="relative mx-auto w-full max-w-6xl">
            <div className="max-w-2xl">
              <Reveal>
                <p className="font-mono text-xs tracking-[0.2em] text-glow">01 — THE WAIT</p>
              </Reveal>
              <Reveal delay={0.08}>
                <h2
                  id="story-title"
                  className="mt-5 font-display text-[clamp(2.2rem,5.2vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.03em]"
                >
                  The circle around the block <span className="font-serif font-normal italic text-glow">ends here.</span>
                </h2>
              </Reveal>
              <Reveal delay={0.16}>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-fog sm:text-lg">
                  A driver in Mumbai loses minutes — sometimes an hour — hunting for a free bay. ParkEase turns that
                  search into one number you can trust: a verified open slot, before you leave.
                </p>
              </Reveal>

              <Reveal delay={0.22}>
                <dl className="mt-12 grid max-w-lg grid-cols-2 gap-x-8 gap-y-7 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs font-medium text-mist">Bays tracked</dt>
                    <dd className="mt-1 font-display text-3xl font-semibold tracking-tight">
                      <CountUp to={128} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-mist">Hubs live</dt>
                    <dd className="mt-1 font-display text-3xl font-semibold tracking-tight">
                      <CountUp to={10} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-mist">Open now</dt>
                    <dd className="mt-1 font-display text-3xl font-semibold tracking-tight text-glow">
                      <CountUp to={50} />
                    </dd>
                  </div>
                </dl>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 02 — How it works */}
        <section
          id="how"
          aria-labelledby="how-title"
          className="relative flex min-h-[100svh] items-center px-5 py-28 sm:px-8 sm:py-36"
        >
          <Scrim side="right" />
          <div className="relative mx-auto flex w-full max-w-6xl justify-end">
            <div className="w-full max-w-2xl">
              <Reveal>
                <p className="font-mono text-xs tracking-[0.2em] text-glow">02 — THE DRIVE</p>
              </Reveal>
              <Reveal delay={0.08}>
                <h2
                  id="how-title"
                  className="mt-5 font-display text-[clamp(2.2rem,5.2vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.03em]"
                >
                  Four steps. <span className="text-fog/80">One smooth arrival.</span>
                </h2>
              </Reveal>

              <ol className="mt-12">
                {STEPS.map((step, i) => (
                  <Reveal key={step.n} delay={i * 0.06} y={18}>
                    <li className="grid grid-cols-[3.2rem_1fr] items-start gap-4 py-5 sm:grid-cols-[4rem_7rem_1fr] sm:gap-6">
                      <span className="tnum font-mono text-sm text-glow">{step.n}</span>
                      <h3 className="font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                        {step.title}
                      </h3>
                      <p className="col-start-2 text-sm leading-relaxed text-fog sm:col-start-3 sm:text-base">
                        {step.text}
                      </p>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 03 — Live bays */}
        <section
          id="bays"
          aria-labelledby="bays-title"
          className="relative flex min-h-[100svh] items-center px-5 py-28 sm:px-8 sm:py-36"
        >
          <Scrim side="left" />
          <div className="relative mx-auto w-full max-w-6xl">
            <div className="max-w-3xl">
              <Reveal>
                <p className="font-mono text-xs tracking-[0.2em] text-glow">03 — THE GRID</p>
              </Reveal>
              <Reveal delay={0.08}>
                <h2
                  id="bays-title"
                  className="mt-5 font-display text-[clamp(2.2rem,5.2vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.03em]"
                >
                  See what is open <span className="font-serif font-normal italic text-glow">right now.</span>
                </h2>
              </Reveal>
              <Reveal delay={0.14}>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-fog sm:text-lg">
                  Pick a bay to inspect it. The deck behind you tracks the same row, from the open glow at the gate to
                  the bay on the far end.
                </p>
              </Reveal>
            </div>
            <Reveal delay={0.2} className="mt-10 max-w-3xl">
              <BayGrid />
            </Reveal>
          </div>
        </section>

        {/* 04 — Operators */}
        <section
          id="built"
          aria-labelledby="built-title"
          className="relative flex min-h-[100svh] items-center px-5 py-28 sm:px-8 sm:py-36"
        >
          <Scrim side="right" />
          <div className="relative mx-auto flex w-full max-w-6xl justify-end">
            <div className="w-full max-w-3xl">
              <Reveal>
                <p className="font-mono text-xs tracking-[0.2em] text-glow">04 — THE OPERATORS</p>
              </Reveal>
              <Reveal delay={0.08}>
                <h2
                  id="built-title"
                  className="mt-5 font-display text-[clamp(2.2rem,5.2vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.03em]"
                >
                  Made for the people who <span className="text-fog/80">run the deck.</span>
                </h2>
              </Reveal>

              <div className="mt-12 grid gap-4">
                {CARDS.map((card, i) => (
                  <Reveal key={card.title} delay={i * 0.07} y={18}>
                    <SpotlightCard>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="max-w-xl">
                          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-mist">{card.tag}</p>
                          <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                            {card.title}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-fog sm:text-base">{card.text}</p>
                        </div>
                        <p className="tnum rounded-full bg-white/[0.05] px-4 py-2 font-mono text-sm text-glow shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                          {card.metric}
                        </p>
                      </div>
                    </SpotlightCard>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 05 — Region (real MMR geo data) */}
        <section
          id="region"
          aria-labelledby="region-title"
          className="relative flex min-h-[100svh] items-center px-5 py-28 sm:px-8 sm:py-36"
        >
          <Scrim side="left" />
          <div className="relative mx-auto w-full max-w-6xl">
            <div className="max-w-3xl">
              <Reveal>
                <p className="font-mono text-xs tracking-[0.2em] text-glow">05 — THE REGION</p>
              </Reveal>
              <Reveal delay={0.08}>
                <h2
                  id="region-title"
                  className="mt-5 font-display text-[clamp(2.2rem,5.2vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.03em]"
                >
                  Ten decks. <span className="font-serif font-normal italic text-glow">One boundary.</span>
                </h2>
              </Reveal>
              <Reveal delay={0.14}>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-fog sm:text-lg">
                  Every ParkEase hub sits inside the Mumbai Metropolitan Region. Pick a hub on the real MMR
                  boundary to see its coordinates, sub-region, and open bays.
                </p>
              </Reveal>
            </div>
            <Reveal delay={0.2} className="mt-10">
              <MmrMap />
            </Reveal>
          </div>
        </section>

        {/* 06 — Close */}
        <section
          id="close"
          aria-labelledby="close-title"
          className="relative flex min-h-[92svh] items-center px-5 py-28 sm:px-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_60%,rgba(5,8,15,0.82),rgba(5,8,15,0.96)_70%)]"
          />
          <div className="relative mx-auto w-full max-w-6xl text-center">
            <Reveal>
              <p className="font-mono text-xs tracking-[0.2em] text-glow">06 — YOUR BAY</p>
            </Reveal>
            <Reveal delay={0.08}>
              <h2
                id="close-title"
                className="mx-auto mt-5 max-w-[14ch] font-display text-[clamp(2.6rem,7vw,5.8rem)] font-semibold leading-[1] tracking-[-0.03em]"
              >
                Your bay is <span className="font-serif font-normal italic text-glow">waiting.</span>
              </h2>
            </Reveal>
            <Reveal delay={0.14}>
              <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-fog sm:text-lg">
                Pick an open bay on the grid, hold it, and drive straight in. Park smart. Live easy.
              </p>
            </Reveal>
            <Reveal delay={0.2}>
              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="#bays"
                  className="inline-flex min-h-12 items-center rounded-full bg-glow px-7 text-[15px] font-semibold text-[#03251a] shadow-[0_16px_44px_-14px_rgba(46,230,166,0.8)] transition-[scale,background-color] duration-200 hover:bg-[#5cf0bd] active:scale-[0.96]"
                >
                  Find a bay
                </a>
                <a
                  href="#top"
                  className="inline-flex min-h-12 items-center rounded-full bg-white/[0.06] px-6 text-[15px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-[scale,background-color] duration-200 hover:bg-white/[0.12] active:scale-[0.96]"
                >
                  Back to the top
                </a>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="relative z-10 bg-abyss/80 px-5 py-10 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-lg font-semibold tracking-tight">
              Park<span className="text-glow">Ease</span>
            </p>
            <p className="mt-1 text-sm text-mist">Park Smart. Live Easy.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-fog/80">
            <a href="#story" className="inline-flex min-h-11 items-center transition-colors hover:text-white">
              Story
            </a>
            <a href="#how" className="inline-flex min-h-11 items-center transition-colors hover:text-white">
              How it works
            </a>
            <a href="#bays" className="inline-flex min-h-11 items-center transition-colors hover:text-white">
              Live bays
            </a>
            <a href="#built" className="inline-flex min-h-11 items-center transition-colors hover:text-white">
              Operators
            </a>
            <a href="#region" className="inline-flex min-h-11 items-center transition-colors hover:text-white">
              Region
            </a>
          </nav>
        </div>
        <p className="mx-auto mt-8 max-w-6xl text-xs leading-relaxed text-mist">
          Cinematic concept site for ParkEase. Figures shown are sample data from the ParkEase demo. 3D car model:
          Ferrari 458 Italia by vicent091036 (used in the three.js examples, MIT). Map boundary: © OpenStreetMap
          contributors, ODbL.
        </p>
      </footer>
    </div>
  );
}
