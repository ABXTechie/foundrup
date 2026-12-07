import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileUp, Plus, Trash2, Sparkles, ArrowRight, ClipboardPaste, RefreshCw } from 'lucide-react';
import { api } from '../api.js';
import { ChipInput, ChipSelect, Spinner, ErrorNote } from '../components/ui.jsx';
import { SAMPLE_CV, SAMPLE_ANSWERS } from '../sample.js';

const EMPTY = { name: '', email: '', headline: '', location: '', about: '', education: [], companies: [], skills: [], interests: [], highlights: [], lookingFor: [], sectors: [], cities: [] };

export default function Background({ onSaved }) {
  const nav = useNavigate();
  const [profile, setProfile] = useState(null);
  const [meta, setMeta] = useState({ sectors: [], cities: [], roles: [] });
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [paste, setPaste] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [source, setSource] = useState(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef();
  const [params] = useSearchParams();
  const sampleStarted = useRef(false);

  useEffect(() => {
    api.meta().then(setMeta);
    if (params.get('sample') && !sampleStarted.current) {
      sampleStarted.current = true;
      parse(null, SAMPLE_CV, SAMPLE_ANSWERS);
      return;
    }
    api.getProfile().then((p) => p?.name && setProfile({ ...EMPTY, ...p }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const parse = async (file, text, extra = {}) => {
    setBusy(true); setError('');
    try {
      const p = await api.parseCv(file, text);
      setSource(p.source);
      setProfile((prev) => ({ ...EMPTY, ...(prev || {}), ...p, ...extra }));
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  const save = async () => {
    if (!profile.name.trim()) return setError('Please add your name.');
    setSaving(true); setError('');
    try {
      await api.saveProfile(profile);
      onSaved?.();
      nav('/people');
    } catch (e) { setError(e.message); setSaving(false); }
  };

  const set = (k) => (v) => setProfile((p) => ({ ...p, [k]: v?.target ? v.target.value : v }));
  const setRow = (k, i, field, v) => setProfile((p) => ({ ...p, [k]: p[k].map((r, j) => (j === i ? { ...r, [field]: v } : r)) }));

  // ---------- Upload step ----------
  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto pt-4 md:pt-10">
        <div className="text-center mb-8">
          <span className="chip bg-indigo-50 text-indigo-700 mb-4">Step 1 of 3</span>
          <h1 className="text-5xl md:text-6xl text-slate-900">Start with your <em>CV</em></h1>
          <p className="text-slate-500 mt-3">We pull out your education, experience and skills, then find the Indian startup founders you share the most with.</p>
        </div>

        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) parse(f); }}
          onClick={() => !busy && fileRef.current.click()}
          className={`card cursor-pointer border-2 border-dashed p-10 text-center transition ${drag ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 hover:border-indigo-300'}`}
        >
          <input ref={fileRef} type="file" accept="application/pdf" hidden onChange={(e) => e.target.files[0] && parse(e.target.files[0])} />
          {busy ? (
            <div className="flex flex-col items-center gap-3 text-slate-600"><Spinner className="h-8 w-8 text-indigo-600" />Reading your CV…</div>
          ) : (
            <>
              <div className="mx-auto h-14 w-14 rounded-2xl bg-indigo-50 grid place-items-center mb-4"><FileUp className="h-7 w-7 text-indigo-600" /></div>
              <div className="font-semibold text-slate-800">Drop your CV here, or click to upload</div>
              <div className="text-sm text-slate-500 mt-1">PDF, up to 4 MB. Only the text is read; the file is not stored.</div>
            </>
          )}
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-3 text-sm">
          <button className="btn-ghost" onClick={() => setPaste((v) => !v)}><ClipboardPaste className="h-4 w-4" />Paste text instead</button>
          <button className="btn-ghost" onClick={() => setProfile({ ...EMPTY })}>Fill it in manually</button>
          <button className="btn-ghost" disabled={busy} onClick={() => parse(null, SAMPLE_CV, SAMPLE_ANSWERS)}><Sparkles className="h-4 w-4" />Use a sample CV</button>
        </div>
        {paste && (
          <div className="card p-4 mt-4 space-y-3">
            <textarea className="input h-40" placeholder="Paste your CV or LinkedIn 'About' + experience here…" value={pasteText} onChange={(e) => setPasteText(e.target.value)} />
            <button className="btn-primary" disabled={busy || pasteText.length < 40} onClick={() => parse(null, pasteText)}>{busy ? <Spinner /> : <Sparkles className="h-4 w-4" />}Extract my profile</button>
          </div>
        )}
        <div className="mt-4"><ErrorNote error={error} /></div>
      </div>
    );
  }

  // ---------- Review/edit step ----------
  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-4xl text-slate-900">Your <em>background</em></h1>
          <p className="text-slate-500 text-sm mt-1">
            {source === 'ai' ? 'Extracted with AI. Check it, since everything here is used in your emails.' : source === 'rules' ? 'Extracted with a basic parser. Please fill in the gaps.' : 'This is what we use to match you and write your emails.'}
          </p>
        </div>
        <label className="btn-ghost cursor-pointer">
          {busy ? <Spinner /> : <RefreshCw className="h-4 w-4" />}Re-upload CV
          <input type="file" accept="application/pdf" hidden onChange={(e) => e.target.files[0] && parse(e.target.files[0])} />
        </label>
      </div>

      <div className="space-y-5">
        <section className="card p-5 grid sm:grid-cols-2 gap-4">
          <div><label className="label">Full name</label><input className="input" value={profile.name} onChange={set('name')} /></div>
          <div><label className="label">Email (replies go here)</label><input className="input" value={profile.email} onChange={set('email')} /></div>
          <div className="sm:col-span-2"><label className="label">One-line headline</label><input className="input" value={profile.headline} onChange={set('headline')} placeholder="e.g. Final-year CSE student at NIT Trichy who builds full-stack apps" /></div>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between mb-3"><label className="label !mb-0">Education</label>
            <button className="text-sm text-indigo-600 font-medium flex items-center gap-1 cursor-pointer" onClick={() => set('education')([...profile.education, { institute: '', degree: '', year: '' }])}><Plus className="h-4 w-4" />Add</button></div>
          <div className="space-y-2">
            {profile.education.map((e, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] sm:grid-cols-[2fr_1.3fr_80px_auto] gap-2">
                <input className="input" placeholder="Institute" value={e.institute} onChange={(ev) => setRow('education', i, 'institute', ev.target.value)} />
                <input className="input hidden sm:block" placeholder="Degree" value={e.degree} onChange={(ev) => setRow('education', i, 'degree', ev.target.value)} />
                <input className="input hidden sm:block" placeholder="Year" value={e.year} onChange={(ev) => setRow('education', i, 'year', ev.target.value)} />
                <button className="text-slate-400 hover:text-rose-600 px-2 cursor-pointer" onClick={() => set('education')(profile.education.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            {!profile.education.length && <p className="text-sm text-slate-400">No education added yet.</p>}
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between mb-3"><label className="label !mb-0">Experience (internships, jobs)</label>
            <button className="text-sm text-indigo-600 font-medium flex items-center gap-1 cursor-pointer" onClick={() => set('companies')([...profile.companies, { name: '', role: '' }])}><Plus className="h-4 w-4" />Add</button></div>
          <div className="space-y-2">
            {profile.companies.map((c, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <input className="input" placeholder="Company" value={c.name} onChange={(ev) => setRow('companies', i, 'name', ev.target.value)} />
                <input className="input" placeholder="Role" value={c.role} onChange={(ev) => setRow('companies', i, 'role', ev.target.value)} />
                <button className="text-slate-400 hover:text-rose-600 px-2 cursor-pointer" onClick={() => set('companies')(profile.companies.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            {!profile.companies.length && <p className="text-sm text-slate-400">No experience added yet. That's fine.</p>}
          </div>
        </section>

        <section className="card p-5 space-y-4">
          <div><label className="label">Skills</label><ChipInput value={profile.skills} onChange={set('skills')} placeholder="React, Python, SQL… press Enter" /></div>
          <div><label className="label">Interests</label><ChipInput value={profile.interests} onChange={set('interests')} placeholder="fintech, AI, climate…" /></div>
          <div><label className="label">Highlights (used as proof in emails)</label><ChipInput value={profile.highlights} onChange={set('highlights')} placeholder="Built X used by 2,000 students… press Enter" /></div>
        </section>

        <section className="card p-5 space-y-5">
          <h2 className="font-semibold text-slate-900">A few quick questions</h2>
          <div><label className="label">What roles are you looking for?</label><ChipSelect options={meta.roles} value={profile.lookingFor} onChange={set('lookingFor')} /></div>
          <div><label className="label">Which sectors excite you?</label><ChipSelect options={meta.sectors} value={profile.sectors} onChange={set('sectors')} /></div>
          <div><label className="label">Where would you like to work?</label><ChipSelect options={meta.cities} value={profile.cities} onChange={set('cities')} /></div>
          <div><label className="label">Anything founders should know? (optional)</label><textarea className="input h-20" value={profile.about} onChange={set('about')} placeholder="e.g. Available from January for a 6-month internship, happy to relocate." /></div>
        </section>

        <ErrorNote error={error} />
        <div className="flex justify-end pb-10">
          <button className="btn-primary px-6 py-3" onClick={save} disabled={saving}>{saving ? <Spinner /> : null}Save &amp; find founders<ArrowRight className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}
