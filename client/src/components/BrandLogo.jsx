export default function BrandLogo({ dark = false, showTagline = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#12345A] shadow-sm ring-1 ring-white/10">
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="24" height="24" rx="6" stroke="#FFFFFF" strokeWidth="2.2" />
          <path
            d="M12 22V10H17.2C19.6 10 21.2 11.4 21.2 13.7C21.2 16 19.6 17.4 17.2 17.4H12"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="23.5" cy="22.5" r="3" fill="#159B68" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span
          className={`font-display text-lg font-bold tracking-tight leading-none ${
            dark ? 'text-white' : 'text-[#12345A]'
          }`}
        >
          Park<span className="text-[#159B68]">Ease</span>
        </span>
        {showTagline && (
          <span className={`text-[10px] font-medium tracking-wide mt-0.5 ${dark ? 'text-slate-300' : 'text-slate-500'}`}>
            Park Smart. Live Easy.
          </span>
        )}
      </div>
    </div>
  );
}
