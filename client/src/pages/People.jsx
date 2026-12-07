import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, ArrowRight, Info, MessageCircleReply, Sparkles, Check, ListChecks, LayoutList, Table2 } from 'lucide-react';
import { api } from '../api.js';
import { Avatar, ScoreRing, StatusBadge, ReachBadge, REASON_STYLE, Spinner, ErrorNote } from '../components/ui.jsx';

export default function People({ hasProfile }) {
  const [list, setList] = useState(null);
  const [meta, setMeta] = useState({ sectors: [], cities: [] });
  const [filters, setFilters] = useState({ q: '', sector: '', city: '', reach: '' });
  const [error, setError] = useState('');
  const [selected, setSelected] = useState([]); // ids, in ranked order of selection
  const [tone, setTone] = useState('warm');
  const navigate = useNavigate();
  const [view, setView] = useState(() => { try { return localStorage.getItem('foundrup_view') || 'cards'; } catch { return 'cards'; } });
  const pickView = (v) => { setView(v); try { localStorage.setItem('foundrup_view', v); } catch { /* private mode */ } };

  useEffect(() => { api.meta().then(setMeta); }, []);
  useEffect(() => {
    const t = setTimeout(() => api.matches(filters).then(setList).catch((e) => setError(e.message)), 200);
    return () => clearTimeout(t);
  }, [filters]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const likelyOnly = filters.reach === 'High';
  const strong = list?.filter((m) => m.score >= 50).length || 0;
  // Only people you haven't emailed yet can be picked for a new batch.
  const pickable = (m) => !m.status || m.status === 'draft';
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const selectTop = (n) => setSelected(list.filter(pickable).slice(0, n).map((m) => m.id));
  const generate = () => navigate('/messages', { state: { generate: selected, tone } });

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

      {list && hasProfile && (
        <div className="flex flex-wrap items-center gap-2 mb-4 text-sm">
          <ListChecks className="h-4 w-4 text-slate-400" />
          <span className="text-slate-500">Pick who to email, or</span>
          {[5, 10, 25].map((n) => (
            <button key={n} type="button" onClick={() => selectTop(n)} className="chip cursor-pointer border border-slate-200 text-slate-700 hover:border-indigo-300">Top {n}</button>
          ))}
        </div>
      )}
      {list && (
        <div className="flex justify-end -mt-2 mb-3">
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs" role="tablist" aria-label="View">
            {[['cards', 'Cards', LayoutList], ['table', 'Table', Table2]].map(([k, label, Icon]) => (
              <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => pickView(k)} className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5 ${view === k ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}><Icon className="h-3.5 w-3.5" />{label}</button>
            ))}
          </div>
        </div>
      )}

      <ErrorNote error={error} />
      {!list ? (
        <div className="py-20 grid place-items-center text-slate-400"><Spinner className="h-6 w-6" /></div>
      ) : view === 'table' ? (
        <PeopleTable list={list} selected={selected} toggle={toggle} pickable={pickable} hasProfile={hasProfile} onOpen={(id) => navigate(`/people/${id}`)} />
      ) : (
        <div className="space-y-3">
          {list.map((m, i) => {
            const on = selected.includes(m.id);
            return (
              <div key={m.id} className={`card flex items-stretch transition group ${on ? 'border-indigo-400 ring-2 ring-indigo-100' : 'hover:border-indigo-200'}`}>
                {hasProfile && (
                  <button
                    type="button"
                    aria-label={on ? `Deselect ${m.name}` : `Select ${m.name}`}
                    aria-pressed={on}
                    disabled={!pickable(m)}
                    title={pickable(m) ? '' : 'Already contacted'}
                    onClick={() => toggle(m.id)}
                    className="pl-4 pr-1 grid place-items-center cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <span className={`h-5 w-5 rounded-md border grid place-items-center ${on ? 'bg-indigo-600 border-indigo-600 text-[#1a0d05]' : 'border-slate-300'}`}>{on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                  </button>
                )}
                <Link to={`/people/${m.id}`} className="flex-1 min-w-0 p-4 flex gap-4 items-start">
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
              </div>
            );
          })}
          {list.length === 0 && <div className="card p-10 text-center text-slate-500">No founders match these filters.</div>}
        </div>
      )}

      {selected.length > 0 && (
        <div className="sticky bottom-4 mt-6 z-10">
          <div className="card px-4 py-3 flex flex-wrap items-center gap-3 border-indigo-200 shadow-2xl">
            <span className="text-sm font-semibold text-slate-900">{selected.length} selected</span>
            <button type="button" className="text-sm text-slate-500 hover:text-slate-800 cursor-pointer" onClick={() => setSelected([])}>Clear</button>
            <div className="flex rounded-xl bg-slate-100 p-1 text-xs ml-auto">
              {[['warm', 'Warm'], ['direct', 'Direct'], ['bold', 'Bold']].map(([k, label]) => (
                <button key={k} type="button" onClick={() => setTone(k)} className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${tone === k ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>{label}</button>
              ))}
            </div>
            <button type="button" className="btn-primary" onClick={generate}><Sparkles className="h-4 w-4" />Generate {selected.length} email{selected.length > 1 ? 's' : ''}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function PeopleTable({ list, selected, toggle, pickable, hasProfile, onOpen }) {
  if (!list.length) return <div className="card p-10 text-center text-slate-500">No founders match these filters.</div>;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm min-w-[920px]">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 border-b border-slate-100">
            {hasProfile && <th className="pl-4 py-3 w-8"><span className="sr-only">Select</span></th>}
            <th className="px-3 py-3 font-semibold w-10">#</th>
            <th className="px-3 py-3 font-semibold">Founder</th>
            <th className="px-3 py-3 font-semibold">Startup</th>
            <th className="px-3 py-3 font-semibold">Sector</th>
            <th className="px-3 py-3 font-semibold">City</th>
            <th className="px-3 py-3 font-semibold">Why you match</th>
            <th className="px-3 py-3 font-semibold text-right">Score</th>
          </tr>
        </thead>
        <tbody>
          {list.map((m, i) => {
            const on = selected.includes(m.id);
            return (
              <tr key={m.id} onClick={() => onOpen(m.id)} className={`border-b border-slate-100 last:border-0 cursor-pointer ${on ? 'bg-indigo-50' : 'hover:bg-slate-100/50'}`}>
                {hasProfile && (
                  <td className="pl-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" aria-label={`Select ${m.name}`} className="h-4 w-4 accent-[#ff7a30] cursor-pointer disabled:cursor-not-allowed" checked={on} disabled={!pickable(m)} onChange={() => toggle(m.id)} />
                  </td>
                )}
                <td className="px-3 py-2.5 text-slate-400 text-xs">{i + 1}</td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={m.name} size="sm" />
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 flex items-center gap-1.5">{m.name}<StatusBadge status={m.status} /></div>
                      <div className="text-xs text-slate-500">{m.role}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-slate-800">{m.startup.name}<div className="text-xs text-slate-500">{m.startup.yc ? `YC ${m.startup.yc}` : m.startup.stage}{m.startup.teamSize ? ` · ${m.startup.teamSize} people` : ''}</div></td>
                <td className="px-3 py-2.5 text-slate-600">{m.startup.sector}</td>
                <td className="px-3 py-2.5 text-slate-600">{m.startup.city}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{m.reasons[0] ? <span title={m.reasons.map((r) => r.label).join(' · ')} className={`chip max-w-[240px] ${REASON_STYLE[m.reasons[0].type]}`}><span className="truncate">{m.reasons[0].label}</span></span> : <span className="text-xs text-slate-400">—</span>}{m.reasons.length > 1 && <span className="text-xs text-slate-400 ml-1">+{m.reasons.length - 1}</span>}</td>
                <td className="px-3 py-2.5 text-right font-semibold text-slate-900">{m.score}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
