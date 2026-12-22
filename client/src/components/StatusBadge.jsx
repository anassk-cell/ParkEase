import { CheckCircle2, Ban, Clock, Lock } from 'lucide-react';

const STATUS_MAP = {
  available: { label: 'Available', tone: 'green', Icon: CheckCircle2 },
  occupied: { label: 'Occupied', tone: 'red', Icon: Lock },
  reserved: { label: 'Reserved', tone: 'blue', Icon: Clock },
  unavailable: { label: 'Unavailable', tone: 'muted', Icon: Ban },
  active: { label: 'Active', tone: 'green', Icon: CheckCircle2 },
  upcoming: { label: 'Upcoming', tone: 'blue', Icon: Clock },
  completed: { label: 'Completed', tone: 'muted', Icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', tone: 'red', Icon: Ban },
  maintenance: { label: 'Maintenance', tone: 'amber', Icon: Ban },
  closed: { label: 'Closed', tone: 'muted', Icon: Ban },
};

const TONES = {
  green: 'border-emerald-200/80 bg-emerald-50/80 text-emerald-700',
  blue: 'border-blue-200/80 bg-blue-50/80 text-blue-700',
  red: 'border-rose-200/80 bg-rose-50/80 text-rose-700',
  amber: 'border-amber-200/80 bg-amber-50/80 text-amber-800',
  muted: 'border-slate-200 bg-slate-100/80 text-slate-600',
};

export default function StatusBadge({ status = 'available', compact = false }) {
  const meta = STATUS_MAP[status] || STATUS_MAP.unavailable;
  const { Icon } = meta;

  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold tracking-[-.01em] ${compact ? 'px-2 py-1 text-[9px]' : 'px-2.5 py-1.5 text-[10px]'} ${TONES[meta.tone]}`}>
      <Icon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} strokeWidth={2} />
      <span>{meta.label}</span>
    </span>
  );
}
