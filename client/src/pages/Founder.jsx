import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, GraduationCap, Briefcase, MapPin, Globe, Sparkles, Send, Save, Mail, ShieldCheck, ShieldAlert, CheckCircle2, ExternalLink, Users, CalendarClock, History } from 'lucide-react';
import { api } from '../api.js';
import { Avatar, ScoreRing, StatusBadge, ReachBadge, REASON_STYLE, Spinner, ErrorNote } from '../components/ui.jsx';

const TONES = [['warm', 'Warm'], ['direct', 'Direct'], ['bold', 'Bold']];
const KINDS = [['first', 'First email'], ['followup', 'Follow-up'], ['thanks', 'Thank-you']];
const CONF = { high: 'bg-emerald-50 text-emerald-700', medium: 'bg-amber-50 text-amber-700', low: 'bg-slate-100 text-slate-500', none: 'bg-rose-50 text-rose-700' };

export default function FounderPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [kind, setKind] = useState(() => (KINDS.some(([k]) => k === params.get('kind')) ? params.get('kind') : 'first'));
  const [f, setF] = useState(null);
  const [email, setEmail] = useState(null);
  const [draft, setDraft] = useState({ subject: '', body: '' });
  const [tone, setTone] = useState('warm');
  const [state, setState] = useState(''); // drafting | saving | sending
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.founder(id).then((d) => {
      setF(d);
      const o = d.outreach;
      // Show the saved draft, unless it is just the email already sent and we're writing the next one.
      const lastSentBody = o?.thread?.at(-1)?.body;
      if (o?.body && !(kind !== 'first' && o.body === lastSentBody)) setDraft({ subject: o.subject, body: o.body });
      if (o?.kind && o.kind !== 'first' && o.body !== lastSentBody) setKind(o.kind);
    }).catch((e) => setError(e.message));
    api.findEmail(id).then(setEmail).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const run = async (kind, fn) => {
    setState(kind); setError(''); setNotice(null);
    try { await fn(); } catch (e) { setError(e.message); }
    setState('');
  };

  const generate = () => run('drafting', async () => {
    const d = await api.draft(id, tone, kind);
    setDraft({ subject: d.subject, body: d.body });
    if (d.source === 'template') setNotice({ type: 'info', text: 'No AI key configured, so a template was used. Edit it before sending.' });
    setF((x) => ({ ...x, outreach: { ...(x.outreach || {}), status: x.outreach?.status || 'draft' } }));
  });
  const save = () => run('saving', async () => {
    const o = await api.saveOutreach(id, draft);
    setF((x) => ({ ...x, outreach: o }));
    setNotice({ type: 'ok', text: 'Draft saved.' });
  });
  const send = () => run('sending', async () => {
    const o = await api.send(id, draft.subject, draft.body);
    setF((x) => ({ ...x, outreach: o }));
    setNotice({ type: 'ok', text: `Test email sent to ${o.delivery.deliveredTo}.`, link: o.delivery.previewUrl });
  });

  if (error && !f) return <ErrorNote error={error} />;
  if (!f) return <div className="py-20 grid place-items-center text-slate-400"><Spinner className="h-6 w-6" /></div>;

  const st = f.startup;
  const words = draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0;
  const first = f.name.split(' ')[0];
  const thread = f.outreach?.thread || [];
  const scheduled = f.outreach?.status === 'scheduled';
  const pickKind = (k) => { setKind(k); setDraft({ subject: '', body: '' }); setNotice(null); };

  return (
    <div>
      <Link to="/people" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-4"><ArrowLeft className="h-4 w-4" />All founders</Link>

      <div className="grid xl:grid-cols-[1fr_1.15fr] gap-5 items-start">
        {/* ---------- Profile ---------- */}
        <div className="space-y-5">
          <section className="card p-6">
            <div className="flex items-start gap-4">
              <Avatar name={f.name} size="lg" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap"><h1 className="text-3xl text-slate-900">{f.name}</h1><StatusBadge status={f.outreach?.status} /><ReachBadge level={st.reach?.level} /></div>
                <div className="text-slate-600">{f.role}, <span className="font-medium">{st.name}</span></div>
                <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{st.city}</span>
                  <a href={`https://${st.domain}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-indigo-600"><Globe className="h-3.5 w-3.5" />{st.domain}</a>
                  <a href={f.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-indigo-600"><ExternalLink className="h-3.5 w-3.5" />{f.linkedinIsProfile ? 'LinkedIn' : 'Find on LinkedIn'}</a>
                  {f.twitter && <a href={f.twitter} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-indigo-600"><ExternalLink className="h-3.5 w-3.5" />X / Twitter</a>}
                </div>
              </div>
              <ScoreRing score={f.score} size={60} />
            </div>
            {f.bio && <p className="mt-5 text-sm leading-relaxed text-slate-700 border-l-2 border-indigo-500 pl-3">{f.bio}</p>}
            {st.reach && <p className="mt-3 text-xs text-slate-500">{st.reach.note}.</p>}

            <div className="grid sm:grid-cols-2 gap-4 mt-6">
              <div>
                <div className="label flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" />Education</div>
                {f.education.length ? f.education.map((e) => <div key={e} className="text-sm text-slate-700">{e}</div>) : <div className="text-sm text-slate-400">Not public</div>}
              </div>
              <div>
                <div className="label flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5" />Before {st.name}</div>
                {f.pastCompanies.length ? f.pastCompanies.map((e) => <div key={e} className="text-sm text-slate-700">{e}</div>) : <div className="text-sm text-slate-400">Not public</div>}
              </div>
              {f.cofounders.length > 0 && (
                <div className="sm:col-span-2">
                  <div className="label flex items-center gap-1.5"><Users className="h-3.5 w-3.5" />Co-founders</div>
                  <div className="text-sm text-slate-700">{f.cofounders.join(', ')}</div>
                </div>
              )}
            </div>
          </section>

          <section className="card p-6">
            <div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">{st.name}</h2><span className="chip bg-slate-100 text-slate-600">{st.sector} · {st.yc ? `YC ${st.yc}` : st.stage}{st.teamSize ? ` · ${st.teamSize} people` : ''}{st.founded ? ` · est. ${st.founded}` : ''}</span></div>
            <p className="text-sm text-slate-600 mt-2">{st.oneLiner}</p>
            <div className="mt-3 rounded-xl bg-amber-50 ring-1 ring-amber-100 p-3 text-sm text-amber-900"><span className="font-semibold">Why it's on the list: </span>{st.why}</div>
            <div className="flex flex-wrap gap-1.5 mt-3">{st.tags.map((t) => <span key={t} className="chip bg-slate-100 text-slate-600">{t}</span>)}</div>
            <a href={st.source} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-600">Source: {st.sourceLabel}<ExternalLink className="h-3 w-3" /></a>
          </section>

          <section className="card p-6">
            <h2 className="font-semibold text-slate-900 mb-3">Why you match</h2>
            {f.reasons.length ? (
              <ul className="space-y-2">
                {f.reasons.map((r) => (
                  <li key={r.label} className="flex items-center justify-between gap-3">
                    <span className={`chip ${REASON_STYLE[r.type]}`}>{r.label}</span>
                    <span className="text-xs font-semibold text-slate-400">+{r.points}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-slate-500">No strong overlap yet. The email will focus on why this startup interests you.</p>}
          </section>

          <section className="card p-6">
            <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2"><Mail className="h-4 w-4" />Founder email</h2>
            {!email ? <div className="text-sm text-slate-400 flex items-center gap-2"><Spinner />Checking {st.domain} mail servers…</div> : (
              <div className="text-sm space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {email.confidence === 'high' ? <ShieldCheck className="h-5 w-5 text-emerald-600" /> : <ShieldAlert className="h-5 w-5 text-amber-600" />}
                  <span className="font-mono text-slate-800 break-all">{email.best || 'n/a'}</span>
                  <span className={`chip ${CONF[email.confidence] || CONF.low}`}>{email.confidence} confidence</span>
                </div>
                <div className="rounded-xl bg-slate-100 p-3 space-y-1.5 text-xs">
                  <div><span className="text-slate-500">How we found it: </span><span className="text-slate-800">{email.method}</span></div>
                  {email.source && <div><span className="text-slate-500">Evidence: </span><a href={email.source} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline break-all">{email.source.replace(/^https?:\/\//, '').slice(0, 70)}</a></div>}
                  <div><span className="text-slate-500">Mail server: </span><span className="text-slate-800">{email.provider || 'none found'}{email.acceptsMail ? ' (domain accepts mail)' : ''}</span></div>
                  {email.smtp && <div><span className="text-slate-500">SMTP check: </span><span className="text-slate-800">{email.smtp}</span></div>}
                  {email.publicInboxes?.length > 0 && <div><span className="text-slate-500">Public team inbox: </span><span className="font-mono text-slate-800">{email.publicInboxes.join(', ')}</span></div>}
                </div>
                <details className="text-slate-500">
                  <summary className="cursor-pointer text-indigo-600">Other likely patterns ({email.candidates.length})</summary>
                  <div className="mt-2 grid gap-1 font-mono text-xs">{email.candidates.map((c) => <div key={c.email}>{c.email} <span className="text-slate-400">({c.pattern})</span></div>)}</div>
                </details>
              </div>
            )}
          </section>
        </div>

        {/* ---------- Composer ---------- */}
        <section className="card p-6 xl:sticky xl:top-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-slate-900">Email to {first}</h2>
            {thread.length > 0 && (
              <div className="flex rounded-xl bg-slate-100 p-1 text-xs w-full sm:w-auto">
                {KINDS.map(([k, label]) => (
                  <button key={k} type="button" onClick={() => pickKind(k)} className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${kind === k ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>{label}</button>
                ))}
              </div>
            )}
            <div className="flex rounded-xl bg-slate-100 p-1 text-xs">
              {TONES.map(([k, label]) => (
                <button key={k} onClick={() => setTone(k)} className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${tone === k ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>{label}</button>
              ))}
            </div>
          </div>

          {!draft.body && state !== 'drafting' ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center">
              <Sparkles className="h-8 w-8 text-indigo-500 mx-auto mb-3" />
              <p className="text-sm text-slate-600 mb-4">{kind === 'followup' ? `A short, polite follow-up to your last email, with one new detail about you.` : kind === 'thanks' ? `A thank-you after your chat with ${first}. Add what you discussed to the Notes in Outreach first, so it can mention it.` : `Write a short email built only from real facts: what you and ${first} have in common, and why ${st.name}.`}</p>
              <button className="btn-primary" onClick={generate} disabled={scheduled}><Sparkles className="h-4 w-4" />{kind === 'followup' ? 'Write follow-up' : kind === 'thanks' ? 'Write thank-you' : 'Write my email'}</button>
            </div>
          ) : (
            <>
              <div><label className="label">Subject</label><input className="input" value={draft.subject} onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))} disabled={state === 'drafting'} /></div>
              <div>
                <label className="label flex justify-between"><span>Message</span><span className={`normal-case tracking-normal font-normal ${words > 160 ? 'text-amber-600' : 'text-slate-400'}`}>{words} words</span></label>
                <div className="relative">
                  <textarea className="input h-80 leading-relaxed" value={draft.body} onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))} disabled={state === 'drafting'} />
                  {state === 'drafting' && <div className="absolute inset-0 rounded-xl bg-white/70 grid place-items-center text-sm text-slate-600"><span className="flex items-center gap-2"><Spinner />Writing…</span></div>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-ghost" onClick={generate} disabled={!!state || scheduled}>{state === 'drafting' ? <Spinner /> : <Sparkles className="h-4 w-4" />}Rewrite</button>
                <button className="btn-ghost" onClick={save} disabled={!!state}>{state === 'saving' ? <Spinner /> : <Save className="h-4 w-4" />}Save draft</button>
                <button className="btn-primary ml-auto" onClick={send} disabled={!!state || scheduled || !draft.subject || !draft.body}>{state === 'sending' ? <Spinner /> : <Send className="h-4 w-4" />}Send test to myself</button>
              </div>
              <p className="text-xs text-slate-400">Test mode: the email goes to your own inbox, never to {first}. To send in a batch at a set time, use <Link to="/messages" className="underline">Messages</Link>.</p>
            </>
          )}

          {notice && (
            <div className={`rounded-xl px-4 py-3 text-sm flex items-start gap-2 ${notice.type === 'ok' ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100' : 'bg-sky-50 text-sky-800 ring-1 ring-sky-100'}`}>
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <div>{notice.text} {notice.link && <a className="underline inline-flex items-center gap-1" href={notice.link} target="_blank" rel="noreferrer">Open preview<ExternalLink className="h-3 w-3" /></a>}
                {notice.type === 'ok' && f.outreach?.status === 'sent' && <> <Link to="/outreach" className="underline">Track it in Outreach →</Link></>}</div>
            </div>
          )}
          {scheduled && (
            <div className="rounded-xl px-4 py-3 text-sm flex items-start gap-2 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <CalendarClock className="h-4 w-4 mt-0.5 shrink-0" />
              <span>Scheduled for {new Date(f.outreach.scheduledAt).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}. <Link to="/messages" className="underline">Manage in the Outbox</Link>.</span>
            </div>
          )}
          <ErrorNote error={error} />
          {thread.length > 0 && (
            <details className="pt-2 border-t border-slate-100">
              <summary className="cursor-pointer text-sm text-slate-600 flex items-center gap-2"><History className="h-4 w-4" />Sent so far ({thread.length})</summary>
              <ol className="mt-3 space-y-3">
                {thread.map((m, i) => (
                  <li key={i} className="rounded-xl bg-slate-100 p-3 text-xs">
                    <div className="flex justify-between text-slate-500 mb-1"><span className="capitalize">{m.kind === 'thanks' ? 'Thank-you' : m.kind === 'followup' ? 'Follow-up' : 'First email'}</span><span>{new Date(m.sentAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></div>
                    <div className="font-medium text-slate-800">{m.subject}</div>
                    <div className="whitespace-pre-line text-slate-600 mt-1">{m.body}</div>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>
      </div>
    </div>
  );
}
