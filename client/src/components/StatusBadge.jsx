import { CheckCircle2, Ban, Clock, Lock } from 'lucide-react';

const STATUS_MAP = {
  available: {
    label: 'Available',
    classes: 'bg-[#159B68]/10 text-[#159B68] border-[#159B68]/25',
    dot: 'bg-[#159B68]',
    Icon: CheckCircle2,
  },
  occupied: {
    label: 'Occupied',
    classes: 'bg-red-50 text-red-700 border-red-200',
    dot: 'bg-red-600',
    Icon: Lock,
  },
  reserved: {
    label: 'Reserved',
    classes: 'bg-[#2475B9]/10 text-[#2475B9] border-[#2475B9]/25',
    dot: 'bg-[#2475B9]',
    Icon: Clock,
  },
  unavailable: {
    label: 'Unavailable',
    classes: 'bg-slate-100 text-slate-600 border-slate-300',
    dot: 'bg-slate-400',
    Icon: Ban,
  },
  active: {
    label: 'Active',
    classes: 'bg-[#159B68]/10 text-[#159B68] border-[#159B68]/25',
    dot: 'bg-[#159B68]',
    Icon: CheckCircle2,
  },
  upcoming: {
    label: 'Upcoming',
    classes: 'bg-[#2475B9]/10 text-[#2475B9] border-[#2475B9]/25',
    dot: 'bg-[#2475B9]',
    Icon: Clock,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
    Icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-red-50 text-red-700 border-red-200',
    dot: 'bg-red-500',
    Icon: Ban,
  },
  maintenance: {
    label: 'Maintenance',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    Icon: Ban,
  },
  closed: {
    label: 'Closed',
    classes: 'bg-slate-100 text-slate-600 border-slate-300',
    dot: 'bg-slate-400',
    Icon: Ban,
  },
};

export default function StatusBadge({ status = 'available', compact = false }) {
  const meta = STATUS_MAP[status] || STATUS_MAP.unavailable;
  const { Icon } = meta;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${meta.classes}`}
    >
      <Icon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      <span>{meta.label}</span>
    </span>
  );
}
