const LINKS = [
  { href: '#story', label: 'Story' },
  { href: '#how', label: 'How it works' },
  { href: '#bays', label: 'Live bays' },
  { href: '#built', label: 'Operators' },
  { href: '#region', label: 'Region' },
];

function LogoMark() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#12345a] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_20px_-8px_rgba(0,0,0,0.9)]">
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="24" height="24" rx="6" stroke="#FFFFFF" strokeWidth="2.2" />
        <path
          d="M12 22V10H17.2C19.6 10 21.2 11.4 21.2 13.7C21.2 16 19.6 17.4 17.2 17.4H12"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="23.5" cy="22.5" r="3" fill="#2EE6A6" />
      </svg>
    </span>
  );
}

export default function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-[20px] px-4 py-3 glass sm:px-5"
      >
        <a href="#top" className="flex min-h-11 items-center gap-2.5 rounded-xl">
          <LogoMark />
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            Park<span className="text-glow">Ease</span>
          </span>
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-fog/80 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <a
          href="#bays"
          className="inline-flex min-h-11 items-center rounded-full bg-glow px-5 text-sm font-semibold text-[#03251a] shadow-[0_10px_30px_-12px_rgba(46,230,166,0.8)] transition-[scale,background-color] duration-200 hover:bg-[#5cf0bd] active:scale-[0.96]"
        >
          Reserve a bay
        </a>
      </nav>
    </header>
  );
}
