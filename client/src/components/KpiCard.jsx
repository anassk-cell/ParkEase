export default function KpiCard({ title, value, subtitle, icon: Icon, accent = 'navy', badge }) {
  const accentStyles = {
    navy: 'bg-[#12345A]/10 text-[#12345A]',
    green: 'bg-[#159B68]/10 text-[#159B68]',
    blue: 'bg-[#2475B9]/10 text-[#2475B9]',
    red: 'bg-red-50 text-red-600',
  };

  return (
    <div className="saas-card saas-card-hover p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#12345A] tabular-nums">{value}</p>
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accentStyles[accent] || accentStyles.navy}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(subtitle || badge) && (
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
          <span className="text-xs text-slate-500">{subtitle}</span>
          {badge}
        </div>
      )}
    </div>
  );
}
