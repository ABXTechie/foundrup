import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';

const PALETTE = ['bg-indigo-100 text-indigo-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700', 'bg-rose-100 text-rose-700', 'bg-sky-100 text-sky-700', 'bg-violet-100 text-violet-700'];
const hash = (s) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);

export function Avatar({ name, size = 'md' }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('');
  const sz = size === 'lg' ? 'h-16 w-16 text-xl' : size === 'sm' ? 'h-8 w-8 text-xs' : 'h-11 w-11 text-sm';
  return <div className={`${sz} ${PALETTE[hash(name) % PALETTE.length]} shrink-0 rounded-full grid place-items-center font-semibold`}>{initials}</div>;
}

export function ScoreRing({ score, size = 52 }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const color = score >= 60 ? '#ff7a30' : score >= 30 ? '#ffb27d' : '#55555e';
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title={`Match score ${score}/100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#26262b" strokeWidth="4" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * score) / 100} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm font-semibold text-slate-700">{score}</span>
    </div>
  );
}

export const STATUS = {
  draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600' },
  scheduled: { label: 'Scheduled', cls: 'bg-indigo-100 text-indigo-700' },
  sent: { label: 'Sent', cls: 'bg-sky-100 text-sky-700' },
  replied: { label: 'Replied', cls: 'bg-emerald-100 text-emerald-700' },
  meeting: { label: 'Meeting set', cls: 'bg-violet-100 text-violet-700' },
  no_reply: { label: 'No reply', cls: 'bg-amber-100 text-amber-700' },
  not_interested: { label: 'Not interested', cls: 'bg-rose-100 text-rose-700' },
};
export function StatusBadge({ status }) {
  if (!status) return null;
  const s = STATUS[status] || STATUS.draft;
  return <span className={`chip ${s.cls}`}>{s.label}</span>;
}

export const REASON_STYLE = {
  college: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100',
  company: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
  skills: 'bg-sky-50 text-sky-700 ring-1 ring-sky-100',
  sector: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
  role: 'bg-violet-50 text-violet-700 ring-1 ring-violet-100',
  city: 'bg-slate-100 text-slate-600',
  reach: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
  hiring: 'bg-rose-50 text-rose-700 ring-1 ring-rose-100',
};

const REACH = { High: ['Likely to reply', 'bg-emerald-50 text-emerald-700'], Medium: ['May reply', 'bg-amber-50 text-amber-700'], Low: ['Unlikely to reply', 'bg-slate-100 text-slate-500'] };
export function ReachBadge({ level }) {
  if (!REACH[level]) return null;
  return <span className={`chip ${REACH[level][1]}`}>{REACH[level][0]}</span>;
}

export function Spinner({ className = 'h-4 w-4' }) {
  return <Loader2 className={`${className} animate-spin`} />;
}

// Free-text tags: type and press Enter or comma.
export function ChipInput({ value = [], onChange, placeholder }) {
  const [text, setText] = useState('');
  const add = () => {
    const parts = text.split(',').map((t) => t.trim()).filter(Boolean);
    if (parts.length) onChange([...new Set([...value, ...parts])]);
    setText('');
  };
  return (
    <div className="input flex flex-wrap gap-1.5 min-h-[42px] items-center">
      {value.map((v) => (
        <span key={v} className="chip bg-slate-100 text-slate-700">
          {v}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} className="hover:text-rose-600 cursor-pointer"><X className="h-3 w-3" /></button>
        </span>
      ))}
      <input
        className="flex-1 min-w-[120px] outline-none text-sm bg-transparent"
        value={text}
        placeholder={value.length ? '' : placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
          if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add}
      />
    </div>
  );
}

// Pick from fixed options.
export function ChipSelect({ options = [], value = [], onChange }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          onClick={() => toggle(o)}
          className={`chip cursor-pointer border transition ${value.includes(o) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function ErrorNote({ error }) {
  if (!error) return null;
  return <div className="rounded-xl bg-rose-50 text-rose-700 text-sm px-4 py-3 ring-1 ring-rose-100">{error}</div>;
}
