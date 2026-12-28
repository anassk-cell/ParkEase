import { useMemo, useState } from 'react';

const INITIAL = [
  { code: 'A-01', status: 'occupied' },
  { code: 'A-02', status: 'free' },
  { code: 'A-03', status: 'free' },
  { code: 'A-04', status: 'you' },
  { code: 'A-05', status: 'free' },
  { code: 'A-06', status: 'occupied' },
  { code: 'A-07', status: 'free' },
  { code: 'A-08', status: 'reserved' },
];

const META = {
  free: { label: 'Open', dot: 'bg-glow', text: 'text-glow', ring: 'border-glow/40' },
  reserved: { label: 'Held', dot: 'bg-sky', text: 'text-sky', ring: 'border-sky/40' },
  occupied: { label: 'Taken', dot: 'bg-ember', text: 'text-ember', ring: 'border-ember/40' },
  you: { label: 'Demo car', dot: 'bg-[#cfe9ff]', text: 'text-[#cfe9ff]', ring: 'border-white/25' },
};

export default function BayGrid() {
  const [bays, setBays] = useState(INITIAL);
  const [selected, setSelected] = useState('A-05');
  const [message, setMessage] = useState('');

  const current = useMemo(() => bays.find((b) => b.code === selected) ?? bays[0], [bays, selected]);
  const style = META[current.status];

  function select(code) {
    setSelected(code);
    setMessage('');
  }

  function hold() {
    setBays((prev) => prev.map((b) => (b.code === current.code ? { ...b, status: 'reserved' } : b)));
    setMessage(`Bay ${current.code} is held for 10 minutes. (Demo only.)`);
  }

  return (
    <div className="rounded-[24px] p-5 sm:p-7 sheet">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-fog">Level 2 · Block A</p>
          <p className="text-xs text-mist">Sample live view. The 3D deck behind you shows the same row.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-fog">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-glow opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-glow" />
          </span>
          50 of 128 bays open
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="Parking bays on level 2">
        {bays.map((bay) => {
          const m = META[bay.status];
          const isSelected = bay.code === selected;
          return (
            <button
              key={bay.code}
              type="button"
              onClick={() => select(bay.code)}
              aria-pressed={isSelected}
              className={`group flex min-h-[84px] flex-col justify-between rounded-[16px] border p-3.5 text-left transition-[scale,border-color,background-color] duration-200 active:scale-[0.96] ${
                isSelected
                  ? 'border-glow/70 bg-glow/[0.08]'
                  : `${m.ring} border-white/10 bg-white/[0.03] hover:border-white/25`
              }`}
            >
              <span className="font-mono text-sm tracking-wide text-white">{bay.code}</span>
              <span className={`inline-flex items-center gap-2 text-xs font-medium ${m.text}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
                {m.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 rounded-[16px] bg-abyss/60 p-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-mist">Selected bay</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white">
            {current.code} <span className={`text-base font-medium ${style.text}`}>· {style.label}</span>
          </p>
          <p className="mt-1 text-sm text-fog">
            {current.status === 'free'
              ? 'Predicted wait: 1.6 min · Covered walk to gate'
              : current.status === 'reserved'
                ? 'Another driver holds this bay for now.'
                : current.status === 'you'
                  ? 'This is the car on the 3D deck.'
                  : 'Not open right now.'}
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <button
            type="button"
            disabled={current.status !== 'free'}
            onClick={hold}
            className="inline-flex min-h-11 items-center rounded-full bg-glow px-5 text-sm font-semibold text-[#03251a] transition-[scale,background-color,opacity] duration-200 hover:bg-[#5cf0bd] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-35"
          >
            Hold this bay
          </button>
          <p className="min-h-5 text-xs text-glow" role="status" aria-live="polite">
            {message}
          </p>
        </div>
      </div>
    </div>
  );
}
