import { Cpu } from 'lucide-react';

export default function TelemetryNotice({
  title = 'Simulated Telemetry Mode',
  message = 'Occupancy feeds and gate activity shown below use realistic simulated data in MongoDB because physical IoT bay sensors are not connected.',
  compact = false,
}) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border border-[#2475B9]/25 bg-[#2475B9]/[0.06] text-[#172B45] ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm'
      }`}
    >
      <Cpu className="h-4 w-4 text-[#2475B9] shrink-0 mt-0.5" />
      <div className="leading-relaxed">
        <span className="font-semibold text-[#12345A]">{title}: </span>
        <span className="text-slate-600">{message}</span>
      </div>
    </div>
  );
}
