import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Send, Save, Trash2, Sparkles, CalendarClock, Inbox, Clock, X, GraduationCap, Briefcase, ExternalLink, CheckCircle2, Undo2 } from 'lucide-react';
import { api } from '../api.js';
import { planSchedule } from '../../../server/lib/schedule.js';
import { Avatar, ScoreRing, REASON_STYLE, Spinner, ErrorNote, StatusBadge } from '../components/ui.jsx';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmtWhen = (d) => new Date(d).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const KIND_LABEL = { first: 'First email', followup: 'Follow-up', thanks: 'Thank-you' };

export default function Messages() {
  const location = useLocation();
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [tab, setTab] = useState('drafts');
  const [gen, setGen] = useState(null); // { total, done, failed, current }
  const [error, setError] = useState('');
  const cancelRef = useRef(false);
  const startedRef = useRef(false); // StrictMode runs effects twice in dev; generate only once

  const load = () => api.outreach().then(setRows).catch((e) => setError(e.message));

  // Bulk generation started from People: draft one by one so progress is real and cancellable.
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const ids = location.state?.generate;
    const tone = location.state?.tone;
    navigate('.', { replace: true, state: null });
    if (!ids?.length) { load(); return; }
    cancelRef.current = false;
    (async () => {
      setGen({ total: ids.length, done: 0, failed: 0 });
      let failed = 0;
      for (let i = 0; i < ids.length; i++) {
        if (cancelRef.current) break;
        try { await api.draft(ids[i], tone); } catch { failed++; }
        setGen({ total: ids.length, done: i + 1, failed });
      }
      setGen(null);
      setTab('drafts');
      load();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gen) {
    const pct = Math.round((gen.done / gen.total) * 100);
    return (
      <div className="max-w-xl mx-auto mt-16 card p-6">
        <h1 className="text-3xl text-slate-900">Your emails are <em>generating</em></h1>
        <p className="text-sm text-slate-500 mt-1">Each one is written from what you and that founder actually share. You'll review every email before anything is sent.</p>
        <div className="flex items-center justify-between text-xs text-slate-500 mt-6 mb-2"><span>{gen.done} of {gen.total}{gen.failed ? ` · ${gen.failed} failed` : ''}</span><span className="flex items-center gap-1.5"><Spinner className="h-3.5 w-3.5" />Generating</span></div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-indigo-500 transition-all" style={{ width: `${pct}%` }} /></div>
        <div className="flex justify-between mt-6">
          <Link to="/people" className="btn-ghost">Back to People</Link>
          <button type="button" className="btn-ghost" onClick={() => { cancelRef.current = true; }}>Cancel generation</button>
        </div>
      </div>
    );
  }

  if (!rows) return error ? <ErrorNote error={error} /> : <div className="py-20 grid place-items-center text-slate-400"><Spinner className="h-6 w-6" /></div>;

  // A draft is anything written but not yet sent: a first email, or a follow-up / thank-you in a thread.
  const pending = (r) => r.status === 'draft' || (r.thread?.length > 0 && !['scheduled', 'sending'].includes(r.status) && r.body && r.body !== r.thread.at(-1).body);
  // oldest first = the order they were generated in, which is the ranked order
  const drafts = rows.filter(pending).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const outbox = rows.filter((r) => r.status === 'scheduled').sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  const sent = rows.filter((r) => r.thread?.length).sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="text-4xl md:text-5xl text-slate-900">Your <em>messages</em></h1>
          <p className="text-slate-500 text-sm mt-1">Review each email, edit it, then send a test now or schedule the batch.</p>
        </div>
        <div className="flex rounded-xl bg-slate-100 p-1 text-sm" role="tablist">
          {[['drafts', `Drafts (${drafts.length})`, Inbox], ['outbox', `Outbox (${outbox.length})`, Clock]].map(([k, label, Icon]) => (
            <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5 ${tab === k ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}><Icon className="h-4 w-4" />{label}</button>
          ))}
        </div>
      </div>
      <ErrorNote error={error} />
      {tab === 'drafts' ? <DraftQueue drafts={drafts} reload={load} setError={setError} onScheduled={() => { setTab('outbox'); load(); }} /> : <Outbox outbox={outbox} sent={sent} reload={load} setError={setError} />}
    </div>
  );
}

function DraftQueue({ drafts, reload, setError, onScheduled }) {
  const [i, setI] = useState(0);
  const [edit, setEdit] = useState({});
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState(null);
  const [scheduling, setScheduling] = useState(false);
  const idx = Math.min(i, Math.max(0, drafts.length - 1));
  const row = drafts[idx];
  const cur = row ? { subject: row.subject || '', body: row.body || '', ...edit[row.founderId] } : null;
  const dirty = row && edit[row.founderId] && (cur.subject !== row.subject || cur.body !== row.body);

  if (!drafts.length) {
    return (
      <div className="card p-12 text-center">
        <Sparkles className="h-8 w-8 text-indigo-500 mx-auto mb-3" />
        <p className="text-slate-500 mb-4">No drafts waiting. Select founders on the People page and generate emails in one go.</p>
        <Link to="/people" className="btn-primary">Find founders</Link>
      </div>
    );
  }

  const set = (k) => (e) => setEdit((x) => ({ ...x, [row.founderId]: { ...cur, [k]: e.target.value } }));
  const saveIfDirty = async () => { if (dirty) await api.saveOutreach(row.founderId, { subject: cur.subject, body: cur.body }); };
  const go = async (n) => {
    try { await saveIfDirty(); } catch (e) { setError(e.message); }
    setNotice(null);
    setI(Math.max(0, Math.min(drafts.length - 1, n)));
  };
  const act = async (kind, fn) => {
    setBusy(kind); setError(''); setNotice(null);
    try { await fn(); } catch (e) { setError(e.message); }
    setBusy('');
  };
  const save = () => act('save', async () => { await saveIfDirty(); await reload(); setNotice({ text: 'Saved.' }); });
  const discard = () => act('discard', async () => { await api.discard(row.founderId); await reload(); });
  const rewrite = (tone) => act('rewrite', async () => {
    const d = await api.draft(row.founderId, tone, row.kind || 'first');
    setEdit((x) => ({ ...x, [row.founderId]: { subject: d.subject, body: d.body } }));
    await reload();
  });
  const sendNow = () => act('send', async () => {
    const o = await api.send(row.founderId, cur.subject, cur.body);
    setNotice({ text: `Email to ${row.founder.name} sent as a test to ${o.delivery.deliveredTo}.`, link: o.delivery.previewUrl });
    await reload();
  });

  const words = cur.body.trim() ? cur.body.trim().split(/\s+/).length : 0;

  return (
    <>
      {scheduling && <SchedulePanel drafts={drafts} onClose={() => setScheduling(false)} onDone={onScheduled} setError={setError} beforeSave={saveIfDirty} />}
      <div className="flex flex-wrap items-center gap-2 mb-3 text-sm text-slate-500">
        <span>{idx + 1} of {drafts.length}</span>
        {row.kind && row.kind !== 'first' && <span className="chip bg-violet-50 text-violet-700">{KIND_LABEL[row.kind]}</span>}
        <button type="button" className="btn-primary ml-auto !py-2" onClick={() => setScheduling(true)}><CalendarClock className="h-4 w-4" />Schedule {drafts.length} email{drafts.length > 1 ? 's' : ''}</button>
      </div>
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4 items-start">
        <section className="card p-5 space-y-3">
          <div><label className="label" htmlFor="subj">Subject</label><input id="subj" className="input" value={cur.subject} onChange={set('subject')} disabled={busy === 'rewrite'} /></div>
          <div>
            <label className="label flex justify-between" htmlFor="body"><span>Message to {row.founder.name.split(' ')[0]}</span><span className={`normal-case tracking-normal font-normal ${words > 160 ? 'text-amber-600' : 'text-slate-400'}`}>{words} words</span></label>
            <div className="relative">
              <textarea id="body" className="input h-80 leading-relaxed" value={cur.body} onChange={set('body')} disabled={busy === 'rewrite'} />
              {busy === 'rewrite' && <div className="absolute inset-0 rounded-xl bg-white/70 grid place-items-center text-sm text-slate-600"><span className="flex items-center gap-2"><Spinner />Rewriting…</span></div>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            Rewrite as
            {['warm', 'direct', 'bold'].map((t) => <button key={t} type="button" disabled={!!busy} onClick={() => rewrite(t)} className="chip cursor-pointer border border-slate-200 text-slate-700 hover:border-indigo-300 capitalize">{t}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
            <button type="button" className="btn-ghost !px-3" title="Discard draft" aria-label="Discard draft" onClick={discard} disabled={!!busy || row.status !== 'draft'}><Trash2 className="h-4 w-4" /></button>
            <button type="button" className="btn-ghost" onClick={save} disabled={!!busy || !dirty}>{busy === 'save' ? <Spinner /> : <Save className="h-4 w-4" />}Save</button>
            <div className="ml-auto flex gap-2">
              <button type="button" className="btn-ghost !px-3" aria-label="Previous email" onClick={() => go(idx - 1)} disabled={idx === 0}><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" className="btn-ghost !px-3" aria-label="Next email" onClick={() => go(idx + 1)} disabled={idx >= drafts.length - 1}><ChevronRight className="h-4 w-4" /></button>
              <button type="button" className="btn-primary" onClick={sendNow} disabled={!!busy || !cur.subject.trim() || !cur.body.trim()}>{busy === 'send' ? <Spinner /> : <Send className="h-4 w-4" />}Send test now</button>
            </div>
          </div>
          <p className="text-xs text-slate-400">Test mode: every email is delivered to your own inbox, never to the founder.</p>
          {notice && (
            <div className="rounded-xl px-4 py-3 text-sm flex items-start gap-2 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{notice.text} {notice.link && <a className="underline inline-flex items-center gap-1" href={notice.link} target="_blank" rel="noreferrer">Open preview<ExternalLink className="h-3 w-3" /></a>}</span>
            </div>
          )}
        </section>
        <ProfileCard founderId={row.founderId} fallback={row.founder} />
      </div>
    </>
  );
}

function ProfileCard({ founderId, fallback }) {
  const [f, setF] = useState(null);
  const [email, setEmail] = useState(null);
  useEffect(() => {
    setF(null); setEmail(null);
    api.founder(founderId).then(setF).catch(() => {});
    api.findEmail(founderId).then(setEmail).catch(() => {});
  }, [founderId]);
  const p = f || fallback;
  const st = p.startup;
  return (
    <aside className="card p-5 space-y-4 lg:sticky lg:top-6">
      <div className="flex items-start gap-3">
        <Avatar name={p.name} />
        <div className="flex-1 min-w-0">
          <Link to={`/people/${p.id}`} className="font-semibold text-slate-900 hover:text-indigo-600">{p.name}</Link>
          <div className="text-sm text-slate-600">{p.role}, {st.name}</div>
          <div className="text-xs text-slate-400">{st.city} · {st.sector}</div>
        </div>
        {f && <ScoreRing score={f.score} size={44} />}
      </div>
      {f?.reasons?.length > 0 && <div className="flex flex-wrap gap-1.5">{f.reasons.slice(0, 4).map((r) => <span key={r.label} className={`chip ${REASON_STYLE[r.type]}`}>{r.label}</span>)}</div>}
      <p className="text-sm text-slate-600">{st.oneLiner}</p>
      <div className="grid gap-3 text-sm">
        <div><div className="label flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" />Education</div>{p.education?.length ? p.education.map((e) => <div key={e} className="text-slate-700">{e}</div>) : <div className="text-slate-400">Not public</div>}</div>
        <div><div className="label flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5" />Experience</div>{p.pastCompanies?.length ? p.pastCompanies.map((e) => <div key={e} className="text-slate-700">{e}</div>) : <div className="text-slate-400">Not public</div>}</div>
      </div>
      <div className="rounded-xl bg-slate-100 p-3 text-xs">
        <div className="text-slate-500 mb-1">Would be sent to (test mode)</div>
        {email ? <div className="font-mono text-slate-800 break-all">{email.best || 'no address found'} <span className="text-slate-500">· {email.confidence}</span></div> : <div className="flex items-center gap-2 text-slate-400"><Spinner className="h-3 w-3" />Checking mail server…</div>}
      </div>
    </aside>
  );
}

function SchedulePanel({ drafts, onClose, onDone, setError, beforeSave }) {
  const [days, setDays] = useState([1, 2, 3, 4, 5]);
  const [start, setStart] = useState('10:00');
  const [end, setEnd] = useState('14:00');
  const [perDay, setPerDay] = useState(10);
  const [busy, setBusy] = useState(false);
  const ids = drafts.map((d) => d.founderId);
  const tzOffset = new Date().getTimezoneOffset();

  const preview = useMemo(() => {
    try { return { plan: planSchedule(ids, { days, start, end, perDay, tzOffset }) }; } catch (e) { return { error: e.message }; }
  }, [ids.join(), days.join(), start, end, perDay, tzOffset]); // eslint-disable-line react-hooks/exhaustive-deps

  const byDay = useMemo(() => {
    const m = new Map();
    for (const p of preview.plan || []) {
      const k = new Date(p.at).toDateString();
      m.set(k, (m.get(k) || 0) + 1);
    }
    return [...m.entries()];
  }, [preview]);

  const toggle = (d) => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()));
  const confirm = async () => {
    setBusy(true); setError('');
    try {
      await beforeSave();
      await api.schedule({ founderIds: ids, days, start, end, perDay, tzOffset });
      onDone();
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-30 bg-black/60 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="sched-title">
      <div className="card w-full max-w-lg p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="sched-title" className="text-2xl text-slate-900 display">When should these {ids.length} emails go out?</h2>
            <p className="text-xs text-slate-500 mt-1">They're spread through your window so they land like personal notes, not a blast. Times are in your timezone.</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="text-slate-400 hover:text-slate-800 cursor-pointer"><X className="h-5 w-5" /></button>
        </div>
        <div>
          <div className="label">Sending days</div>
          <div className="flex flex-wrap gap-1.5">
            {DAY_LABELS.map((l, d) => <button key={l} type="button" aria-pressed={days.includes(d)} onClick={() => toggle(d)} className={`chip cursor-pointer border ${days.includes(d) ? 'bg-indigo-600 text-[#1a0d05] border-indigo-600' : 'border-slate-200 text-slate-600'}`}>{l}</button>)}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className="label" htmlFor="s-start">From</label><input id="s-start" type="time" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></div>
          <div><label className="label" htmlFor="s-end">To</label><input id="s-end" type="time" className="input" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
          <div><label className="label" htmlFor="s-max">Max / day</label><input id="s-max" type="number" min={1} max={200} className="input" value={perDay} onChange={(e) => setPerDay(+e.target.value || 1)} /></div>
        </div>
        <div className="rounded-xl bg-slate-100 p-3 text-sm">
          {preview.error ? <span className="text-rose-600">{preview.error}</span> : (
            <>
              <div className="text-slate-500 text-xs mb-2">First send {fmtWhen(preview.plan[0].at)} · last {fmtWhen(preview.plan.at(-1).at)}</div>
              <div className="flex flex-wrap gap-1.5">{byDay.map(([d, n]) => <span key={d} className="chip bg-white text-slate-700">{d.slice(0, 10)} · {n}</span>)}</div>
            </>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="button" className="btn-primary" disabled={busy || !!preview.error} onClick={confirm}>{busy ? <Spinner /> : <CalendarClock className="h-4 w-4" />}Schedule {ids.length} email{ids.length > 1 ? 's' : ''}</button>
        </div>
      </div>
    </div>
  );
}

function Outbox({ outbox, sent, reload, setError }) {
  const unschedule = async (id) => {
    try { await api.unschedule(id); await reload(); } catch (e) { setError(e.message); }
  };
  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-semibold text-slate-900 mb-2">Scheduled</h2>
        {outbox.length === 0 ? <div className="card p-6 text-sm text-slate-500">Nothing scheduled. Review your drafts and hit Schedule.</div> : (
          <div className="card divide-y divide-slate-100">
            {outbox.map((r) => (
              <div key={r.founderId} className="p-4 flex flex-wrap items-center gap-3">
                <div className="w-40 text-sm text-indigo-700 font-medium">{fmtWhen(r.scheduledAt)}</div>
                <Avatar name={r.founder.name} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-900">{r.founder.name} <span className="text-slate-500 font-normal">· {r.founder.startup.name}</span></div>
                  <div className="text-xs text-slate-500 truncate">{r.subject}</div>
                  {r.lastError && <div className="text-xs text-rose-600">Last attempt failed: {r.lastError}</div>}
                </div>
                <button type="button" className="btn-ghost !py-1.5 !px-3 text-xs" onClick={() => unschedule(r.founderId)}><Undo2 className="h-3.5 w-3.5" />Unschedule</button>
              </div>
            ))}
          </div>
        )}
      </section>
      <section>
        <h2 className="font-semibold text-slate-900 mb-2">Sent</h2>
        {sent.length === 0 ? <div className="card p-6 text-sm text-slate-500">No emails sent yet.</div> : (
          <div className="card divide-y divide-slate-100">
            {sent.map((r) => (
              <Link to={`/people/${r.founderId}`} key={r.founderId} className="p-4 flex flex-wrap items-center gap-3 hover:bg-slate-100/50">
                <div className="w-40 text-sm text-slate-500">{fmtWhen(r.sentAt)}</div>
                <Avatar name={r.founder.name} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-900">{r.founder.name} <span className="text-slate-500 font-normal">· {r.founder.startup.name}</span></div>
                  <div className="text-xs text-slate-500 truncate">{r.thread.at(-1).subject} · {r.thread.length} email{r.thread.length > 1 ? 's' : ''} in thread</div>
                </div>
                <StatusBadge status={r.status} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
