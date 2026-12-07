import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, MessageCircle, CalendarCheck, Clock, ExternalLink } from 'lucide-react';
import { api } from '../api.js';
import { Avatar, STATUS, Spinner, ErrorNote } from '../components/ui.jsx';

const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—');

export default function Outreach() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api.outreach().then(setRows).catch((e) => setError(e.message)); }, []);

  const update = async (founderId, patch) => {
    setRows((rs) => rs.map((r) => (r.founderId === founderId ? { ...r, ...patch } : r)));
    try { await api.saveOutreach(founderId, patch); } catch (e) { setError(e.message); }
  };

  if (!rows) return <div className="py-20 grid place-items-center text-slate-400"><Spinner className="h-6 w-6" /></div>;

  const contacted = rows.filter((r) => r.thread?.length || r.sentAt);
  const replied = rows.filter((r) => ['replied', 'meeting'].includes(r.status));
  const stats = [
    { label: 'Contacted', value: contacted.length, icon: Send, cls: 'text-sky-600 bg-sky-50' },
    { label: 'Replies', value: replied.length, icon: MessageCircle, cls: 'text-emerald-600 bg-emerald-50' },
    { label: 'Reply rate', value: contacted.length ? `${Math.round((replied.length / contacted.length) * 100)}%` : '—', icon: CalendarCheck, cls: 'text-violet-600 bg-violet-50' },
    { label: 'Follow-ups due', value: rows.filter((r) => r.followUpDue).length, icon: Clock, cls: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div>
      <h1 className="text-4xl md:text-5xl text-slate-900">Your <em>outreach</em></h1>
      <p className="text-slate-500 text-sm mt-1 mb-6">Everyone you've written to, and what happened next. Update the status when someone replies.</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {stats.map(({ label, value, icon: Icon, cls }) => (
          <div key={label} className="card p-4 flex items-center gap-3">
            <div className={`h-10 w-10 rounded-xl grid place-items-center ${cls}`}><Icon className="h-5 w-5" /></div>
            <div><div className="text-xl font-bold text-slate-900">{value}</div><div className="text-xs text-slate-500">{label}</div></div>
          </div>
        ))}
      </div>

      <ErrorNote error={error} />
      {rows.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-slate-500 mb-4">No outreach yet. Pick a founder and write your first email.</p>
          <Link to="/people" className="btn-primary">Find founders</Link>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-100">
                <th className="px-4 py-3 font-semibold">Founder</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Sent</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.founderId} className="border-b border-slate-50 last:border-0 align-top">
                  <td className="px-4 py-3">
                    <Link to={`/people/${r.founderId}`} className="flex items-center gap-3 hover:text-indigo-600">
                      <Avatar name={r.founder.name} size="sm" />
                      <div><div className="font-medium text-slate-900">{r.founder.name}</div><div className="text-xs text-slate-500">{r.founder.startup.name}</div></div>
                    </Link>
                  </td>
                  <td className="px-4 py-3 max-w-[240px]">
                    <div className="truncate text-slate-700">{r.subject || '(no subject)'}</div>
                    {r.previewUrl && <a href={r.previewUrl} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 inline-flex items-center gap-1">Preview<ExternalLink className="h-3 w-3" /></a>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                    {fmt(r.sentAt)}
                    {r.status === 'scheduled' && <div className="text-xs text-indigo-700 mt-1">Goes out {new Date(r.scheduledAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</div>}
                    {r.followUpDue && <Link to={`/people/${r.founderId}?kind=followup`} className="chip bg-amber-50 text-amber-700 mt-1 hover:underline">Write follow-up</Link>}
                    {r.meetingAt && <div className="text-xs text-violet-700 mt-1">Meeting {new Date(r.meetingAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <select aria-label={`Status for ${r.founder.name}`} disabled={r.status === 'scheduled'} className={`chip border-0 cursor-pointer outline-none ${STATUS[r.status]?.cls}`} value={r.status} onChange={(e) => update(r.founderId, { status: e.target.value })}>
                      {Object.entries(STATUS).filter(([k]) => k !== 'scheduled' || r.status === 'scheduled').map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <input className="input !py-1.5 min-w-[160px]" defaultValue={r.notes || ''} placeholder="Add a note…" onBlur={(e) => e.target.value !== (r.notes || '') && update(r.founderId, { notes: e.target.value })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
