const ACCENTS = {
  navy: { icon: 'bg-[#12345A]/[.08] text-[#12345A]', rail: 'bg-[#12345A]' },
  green: { icon: 'bg-[#159B68]/[.09] text-[#159B68]', rail: 'bg-[#159B68]' },
  blue: { icon: 'bg-[#2475B9]/[.09] text-[#2475B9]', rail: 'bg-[#2475B9]' },
  red: { icon: 'bg-rose-50 text-rose-600', rail: 'bg-rose-500' },
};

export default function KpiCard({ title, value, subtitle, icon: Icon, accent = 'navy', badge }) {
  const tone = ACCENTS[accent] || ACCENTS.navy;

  return (
    <article className="saas-card saas-card-hover pe-kpi-card group flex min-h-[142px] flex-col justify-between gap-4 p-5">
      <span className={`pe-kpi-rail absolute inset-y-0 left-0 w-[3px] ${tone.rail}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[.13em] text-slate-500">{title}</p>
          <p className="mt-2 font-display text-[clamp(1.8rem,2.4vw,2.35rem)] font-extrabold leading-none tracking-[-.055em] text-[#12345A] tabular-nums">{value}</p>
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-4deg] ${tone.icon}`}>
            <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />
          </div>
        )}
      </div>
      {(subtitle || badge) && (
        <div className="flex min-h-7 items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <span className="min-w-0 text-[10px] leading-relaxed text-slate-500">{subtitle}</span>
          {badge}
        </div>
      )}
    </article>
  );
}
