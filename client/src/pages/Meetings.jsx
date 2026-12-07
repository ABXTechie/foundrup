import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, HeartHandshake } from 'lucide-react';
import { api } from '../api.js';
import { Spinner, ErrorNote, Avatar } from '../components/ui.jsx';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const time = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
// value for <input type="datetime-local"> in local time
const localInput = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };

export default function Meetings() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [form, setForm] = useState({ founderId: '', at: '' });

  const load = () => api.outreach().then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const meetings = useMemo(() => (rows || []).filter((r) => r.meetingAt).map((r) => ({ ...r, at: new Date(r.meetingAt) })).sort((a, b) => a.at - b.at), [rows]);
  const contacted = (rows || []).filter((r) => r.thread?.length);

  const cells = useMemo(() => {
    const first = new Date(month);
    first.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(first); d.setDate(first.getDate() + i); return d; });
  }, [month]);

  const add = async (e) => {
    e.preventDefault();
    if (!form.founderId || !form.at) return;
    try {
      await api.saveOutreach(form.founderId, { meetingAt: new Date(form.at).toISOString(), status: 'meeting' });
      setForm({ founderId: '', at: '' });
      load();
    } catch (err) { setError(err.message); }
  };
  const clear = async (id) => { try { await api.saveOutreach(id, { meetingAt: '', status: 'replied' }); load(); } catch (err) { setError(err.message); } };

  if (!rows) return <div className="py-20 grid place-items-center text-slate-400"><Spinner className="h-6 w-6" /></div>;
  const today = new Date();
  const upcoming = meetings.filter((m) => m.at >= new Date(today.toDateString()));
  const past = meetings.filter((m) => m.at < new Date(today.toDateString())).reverse();

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="text-4xl md:text-5xl text-slate-900">Your <em>meetings</em></h1>
          <p className="text-slate-500 text-sm mt-1">Calls and coffee chats that came out of your outreach. After each one, send a thank-you.</p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous month" className="btn-ghost !px-3 !py-2" onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" className="btn-ghost !py-2" onClick={() => setMonth(new Date(today.getFullYear(), today.getMonth(), 1))}>Today</button>
          <button type="button" aria-label="Next month" className="btn-ghost !px-3 !py-2" onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
      <ErrorNote error={error} />

      <div className="card overflow-hidden mb-6">
        <div className="px-4 py-3 border-b border-slate-100 font-semibold text-slate-900">{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</div>
        <div className="overflow-x-auto">
          <div className="grid grid-cols-7 min-w-[640px]">
            {DOW.map((d) => <div key={d} className="px-2 py-2 text-[11px] uppercase tracking-wide text-slate-500 border-b border-slate-100">{d}</div>)}
            {cells.map((d) => {
              const inMonth = d.getMonth() === month.getMonth();
              const events = meetings.filter((m) => sameDay(m.at, d));
              return (
                <div key={d.toISOString()} className={`min-h-24 p-1.5 border-b border-r border-slate-100 ${inMonth ? '' : 'bg-slate-50/60'}`}>
                  <div className={`text-xs mb-1 ${sameDay(d, today) ? 'inline-grid place-items-center h-5 w-5 rounded-full bg-indigo-600 text-[#1a0d05] font-semibold' : inMonth ? 'text-slate-600' : 'text-slate-400'}`}>{d.getDate()}</div>
                  {events.map((m) => (
                    <Link key={m.founderId} to={`/people/${m.founderId}`} className="block rounded-md bg-indigo-50 border-l-2 border-indigo-500 px-1.5 py-1 mb-1 text-[11px] leading-tight hover:bg-indigo-100">
                      <div className="text-slate-500">{time(m.at)}</div>
                      <div className="text-slate-900 font-medium truncate">{m.founder.name}</div>
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <form onSubmit={add} className="card p-5 space-y-3">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Plus className="h-4 w-4" />Log a meeting</h2>
          {contacted.length === 0 ? <p className="text-sm text-slate-500">Once a founder replies to an email you've sent, log the call here.</p> : (
            <>
              <div>
                <label className="label" htmlFor="m-who">With</label>
                <select id="m-who" className="input" value={form.founderId} onChange={(e) => setForm((f) => ({ ...f, founderId: e.target.value }))}>
                  <option value="">Pick a founder you've emailed…</option>
                  {contacted.map((r) => <option key={r.founderId} value={r.founderId}>{r.founder.name} · {r.founder.startup.name}</option>)}
                </select>
              </div>
              <div><label className="label" htmlFor="m-at">When</label><input id="m-at" type="datetime-local" className="input" value={form.at} min={localInput(new Date(Date.now() - 30 * 864e5))} onChange={(e) => setForm((f) => ({ ...f, at: e.target.value }))} /></div>
              <button className="btn-primary" disabled={!form.founderId || !form.at}>Add to calendar</button>
            </>
          )}
        </form>
        <section className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Upcoming & recent</h2>
          {meetings.length === 0 ? <p className="text-sm text-slate-500">No meetings yet.</p> : (
            <ul className="space-y-3">
              {[...upcoming, ...past].map((m) => (
                <li key={m.founderId} className="flex items-center gap-3">
                  <Avatar name={m.founder.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-900">{m.founder.name} <span className="text-slate-500 font-normal">· {m.founder.startup.name}</span></div>
                    <div className="text-xs text-slate-500">{m.at.toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}{m.at < today ? ' · done' : ''}</div>
                  </div>
                  {m.at < today && <Link to={`/people/${m.founderId}?kind=thanks`} className="btn-ghost !py-1.5 !px-3 text-xs"><HeartHandshake className="h-3.5 w-3.5" />Thank-you</Link>}
                  <button type="button" onClick={() => clear(m.founderId)} className="text-xs text-slate-400 hover:text-rose-600 cursor-pointer">Remove</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
