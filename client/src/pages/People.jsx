import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, ArrowRight, Info, MessageCircleReply } from 'lucide-react';
import { api } from '../api.js';
import { Avatar, ScoreRing, StatusBadge, ReachBadge, REASON_STYLE, Spinner, ErrorNote } from '../components/ui.jsx';

export default function People({ hasProfile }) {
  const [list, setList] = useState(null);
  const [meta, setMeta] = useState({ sectors: [], cities: [] });
  const [filters, setFilters] = useState({ q: '', sector: '', city: '', reach: '' });
  const [error, setError] = useState('');

  useEffect(() => { api.meta().then(setMeta); }, []);
  useEffect(() => {
    const t = setTimeout(() => api.matches(filters).then(setList).catch((e) => setError(e.message)), 200);
    return () => clearTimeout(t);
  }, [filters]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const likelyOnly = filters.reach === 'High';
  const strong = list?.filter((m) => m.score >= 50).length || 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-4xl md:text-5xl text-slate-900">Founders <em>for you</em></h1>
        <p className="text-slate-500 text-sm mt-1">
          {list ? `${list.length} founders ranked by what you have in common${strong ? `, ${strong} strong matches` : ''}.` : 'Ranking founders…'}
        </p>
      </div>

      {!hasProfile && (
        <div className="card p-4 mb-5 flex items-center gap-3 text-sm bg-indigo-50/50 border-indigo-100">
          <Info className="h-5 w-5 text-indigo-600 shrink-0" />
          <span className="flex-1">Add your background to rank founders by what you share with them.</span>
          <Link to="/background" className="btn-primary">Add background</Link>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-2 mb-5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search founder, startup, sector…" value={filters.q} onChange={set('q')} />
        </div>
        <select className="input lg:w-48" value={filters.sector} onChange={set('sector')}>
          <option value="">All sectors</option>
          {meta.sectors.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button type="button" onClick={() => setFilters((f) => ({ ...f, reach: likelyOnly ? '' : 'High' }))} className={`btn whitespace-nowrap border ${likelyOnly ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}><MessageCircleReply className="h-4 w-4" />Likely to reply</button>
        <select className="input lg:w-44" value={filters.city} onChange={set('city')}>
          <option value="">All cities</option>
          {meta.cities.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <ErrorNote error={error} />
      {!list ? (
        <div className="py-20 grid place-items-center text-slate-400"><Spinner className="h-6 w-6" /></div>
      ) : (
        <div className="space-y-3">
          {list.map((m, i) => (
            <Link key={m.id} to={`/people/${m.id}`} className="card p-4 flex gap-4 items-start hover:border-indigo-200 hover:shadow-md transition group">
              <div className="hidden sm:block w-6 pt-3 text-xs font-semibold text-slate-400 text-right">{i + 1}</div>
              <Avatar name={m.name} />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-slate-900">{m.name}</span>
                  <StatusBadge status={m.status} />
                  <ReachBadge level={m.startup.reach?.level} />
                  {m.emailConfidence === 'high' && <span className="chip bg-sky-50 text-sky-700">Email found</span>}
                </div>
                <div className="text-sm text-slate-600">{m.role} · <span className="font-medium text-slate-800">{m.startup.name}</span></div>
                <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1"><MapPin className="h-3 w-3" />{m.startup.city} · {m.startup.sector} · {m.startup.yc ? `YC ${m.startup.yc}` : m.startup.stage}{m.startup.teamSize ? ` · ${m.startup.teamSize} people` : ''}</div>
                {m.reasons.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {m.reasons.slice(0, 3).map((r) => <span key={r.label} className={`chip ${REASON_STYLE[r.type]}`}>{r.label}</span>)}
                    {m.reasons.length > 3 && <span className="chip text-slate-400">+{m.reasons.length - 3} more</span>}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 mt-2">{m.startup.oneLiner}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <ScoreRing score={m.score} />
                <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-500 hidden sm:block" />
              </div>
            </Link>
          ))}
          {list.length === 0 && <div className="card p-10 text-center text-slate-500">No founders match these filters.</div>}
        </div>
      )}
    </div>
  );
}
