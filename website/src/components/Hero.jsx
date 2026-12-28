import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import CountUp from './CountUp.jsx';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const LINES = [
  ['Parking,', 'solved'],
  ['before', 'you'],
];

const STATS = [
  { value: 10, label: 'Parking hubs' },
  { value: 128, label: 'Bays mapped' },
  { value: 50, label: 'Open right now' },
  { value: 1.6, decimals: 1, label: 'Min predicted wait' },
];

export default function Hero() {
  const root = useRef(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const words = root.current.querySelectorAll('[data-word]');
      gsap.set(words, { yPercent: 115 });
      gsap.set('[data-hero-fade]', { autoAlpha: 0, y: 22 });

      const tl = gsap.timeline({ defaults: { ease: 'power4.out' }, delay: 0.15 });
      tl.to(words, { yPercent: 0, duration: 1.05, stagger: 0.075 })
        .to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.1 }, '-=0.62')
        .to('[data-hero-word-accent]', { yPercent: 0, duration: 1.1, ease: 'power4.out' }, 0.45);

      // Let the copy drift away as the story starts.
      gsap.to('[data-hero-content]', {
        y: -80,
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: 'bottom 32%',
          scrub: true,
        },
      });
    },
    { scope: root }
  );

  return (
    <section
      id="top"
      ref={root}
      aria-label="ParkEase introduction"
      className="relative z-10 flex min-h-[100svh] items-center px-5 pb-20 pt-32 sm:px-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(5,8,15,0.95)_0%,rgba(5,8,15,0.86)_28%,rgba(5,8,15,0.55)_52%,rgba(5,8,15,0.14)_78%,rgba(5,8,15,0)_100%)] sm:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,15,0.78)_0%,rgba(5,8,15,0.66)_40%,rgba(5,8,15,0.42)_66%,rgba(5,8,15,0.15)_100%)] sm:hidden"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-[linear-gradient(180deg,transparent,rgba(5,8,15,0.92))] sm:h-48"
      />

      <div data-hero-content className="relative mx-auto w-full max-w-6xl">
        <p
          data-hero-fade
          className="mb-6 inline-flex items-center gap-2.5 rounded-full bg-white/[0.05] px-4 py-2 text-xs font-medium tracking-wide text-fog"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-glow" />
          Smart parking for the Mumbai Metropolitan Region
        </p>

        <h1 className="max-w-[12ch] font-display text-[clamp(2.9rem,8.2vw,6.6rem)] font-semibold leading-[0.98] tracking-[-0.03em] text-white">
          {LINES.map((line, i) => (
            <span key={i} className="block overflow-hidden pb-[0.06em]">
              {line.map((word) => (
                <span key={word} data-word className="inline-block">
                  {word}&nbsp;
                </span>
              ))}
            </span>
          ))}
          <span className="block overflow-hidden pb-[0.08em]">
            <span
              data-hero-word-accent
              className="inline-block bg-[linear-gradient(100deg,#eafff7_0%,#2ee6a6_55%,#4d9fff_100%)] bg-clip-text font-serif text-[1.08em] font-normal italic tracking-[-0.01em] text-transparent"
            >
              arrive.
            </span>
          </span>
        </h1>

        <p data-hero-fade className="mt-7 max-w-xl text-base leading-relaxed text-fog sm:text-lg">
          ParkEase reads every bay, predicts the wait, and holds your slot before you leave. Drive in. No circling.
        </p>

        <div data-hero-fade className="mt-9 flex flex-wrap items-center gap-3">
          <a
            href="#bays"
            className="inline-flex min-h-12 items-center rounded-full bg-glow px-7 text-[15px] font-semibold text-[#03251a] shadow-[0_16px_44px_-14px_rgba(46,230,166,0.8)] transition-[scale,background-color] duration-200 hover:bg-[#5cf0bd] active:scale-[0.96]"
          >
            Reserve a bay
          </a>
          <a
            href="#how"
            className="inline-flex min-h-12 items-center rounded-full bg-white/[0.06] px-6 text-[15px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-[scale,background-color] duration-200 hover:bg-white/[0.12] active:scale-[0.96]"
          >
            See how it works
          </a>
        </div>

        <dl
          data-hero-fade
          className="mt-14 grid max-w-2xl grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4"
        >
          {STATS.map((s) => (
            <div key={s.label} className="flex flex-col gap-1">
              <dt className="order-2 text-xs font-medium text-mist">{s.label}</dt>
              <dd className="order-1 font-display text-3xl font-semibold tracking-tight text-white">
                <CountUp to={s.value} decimals={s.decimals ?? 0} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
