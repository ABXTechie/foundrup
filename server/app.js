import express from 'express';
import multer from 'multer';
import { founders, getFounder, domainEvidence, SECTORS, CITIES, STARTUP_COUNT } from './lib/founders.js';
import { rankFounders, scoreFounder, ROLES } from './lib/match.js';
import { pdfToText, extractProfile } from './lib/cv.js';
import { draftEmail, KINDS } from './lib/draft.js';
import { planSchedule } from './lib/schedule.js';
import { findFounderEmail } from './lib/emailFinder.js';
import { sendTestEmail, mailMode } from './lib/mailer.js';
import { llmEnabled, MODEL } from './lib/llm.js';
import * as store from './store.js';

const app = express();
const api = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });

app.use(express.json({ limit: '1mb' }));

// Anonymous per-browser identity (a UUID kept in localStorage). No login needed for a demo.
const needUser = (req, res, next) => {
  const id = req.get('x-user-id') || '';
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return res.status(400).json({ error: 'Missing x-user-id header' });
  req.userId = id;
  next();
};

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const founderCard = (f) => ({
  id: f.id, name: f.name, role: f.role, education: f.education, pastCompanies: f.pastCompanies,
  cofounders: f.cofounders, linkedin: f.linkedin, linkedinIsProfile: f.linkedinIsProfile, twitter: f.twitter, bio: f.bio, startup: f.startup,
  emailConfidence: f.emailEvidence?.confidence || null,
});

const FOLLOW_UP_DAYS = 4;
const followUpDue = (o) => o.status === 'sent' && o.sentAt && Date.now() - new Date(o.sentAt) > FOLLOW_UP_DAYS * 864e5;

// ---------- meta ----------
api.get('/health', (req, res) =>
  res.json({ ok: true, ai: llmEnabled() ? MODEL : null, db: store.dbMode(), mail: mailMode(), startups: STARTUP_COUNT, founders: founders.length })
);
api.get('/meta', (req, res) => res.json({ sectors: SECTORS, cities: CITIES, roles: ROLES, statuses: store.STATUSES }));

// ---------- profile ----------
api.post('/profile/parse', upload.single('cv'), wrap(async (req, res) => {
  let text = (req.body?.text || '').trim();
  if (req.file) {
    if (!/pdf/i.test(req.file.mimetype) && !req.file.originalname.toLowerCase().endsWith('.pdf'))
      return res.status(400).json({ error: 'Please upload a PDF file.' });
    text = await pdfToText(req.file.buffer);
  }
  if (text.length < 40) return res.status(400).json({ error: 'Could not read enough text. Try another PDF or paste your CV text.' });
  res.json(await extractProfile(text));
}));

api.get('/profile', needUser, wrap(async (req, res) => res.json(await store.getProfile(req.userId))));
api.put('/profile', needUser, wrap(async (req, res) => res.json(await store.saveProfile(req.userId, req.body || {}))));

// ---------- people ----------
api.get('/matches', needUser, wrap(async (req, res) => {
  const profile = (await store.getProfile(req.userId)) || {};
  const outreach = await store.listOutreach(req.userId);
  const statusOf = Object.fromEntries(outreach.map((o) => [o.founderId, o.status]));
  const ranked = rankFounders(profile, req.query).map((m) => ({ ...founderCard(m.founder), score: m.score, reasons: m.reasons, status: statusOf[m.founder.id] || null }));
  res.json(ranked);
}));

api.get('/founders/:id', needUser, wrap(async (req, res) => {
  const f = getFounder(req.params.id);
  if (!f) return res.status(404).json({ error: 'Founder not found' });
  const profile = (await store.getProfile(req.userId)) || {};
  const { score, reasons } = scoreFounder(profile, f);
  res.json({ ...founderCard(f), score, reasons, outreach: await store.getOutreach(req.userId, f.id) });
}));

api.get('/founders/:id/email', wrap(async (req, res) => {
  const f = getFounder(req.params.id);
  if (!f) return res.status(404).json({ error: 'Founder not found' });
  res.json(await findFounderEmail(f, domainEvidence(f.startup.domain)));
}));

api.post('/founders/:id/draft', needUser, wrap(async (req, res) => {
  const f = getFounder(req.params.id);
  if (!f) return res.status(404).json({ error: 'Founder not found' });
  const profile = await store.getProfile(req.userId);
  if (!profile?.name) return res.status(400).json({ error: 'Add your background first.' });
  const kind = req.body?.kind || 'first';
  if (!KINDS.includes(kind)) return res.status(400).json({ error: 'Invalid email kind' });
  const existing = await store.getOutreach(req.userId, f.id);
  if (existing && ['scheduled', 'sending'].includes(existing.status)) return res.status(409).json({ error: 'This email is scheduled. Unschedule it before rewriting.' });
  const lastSent = existing?.thread?.at(-1) || (existing?.sentAt ? existing : null);
  if (kind !== 'first' && !lastSent) return res.status(400).json({ error: 'Send the first email before writing a follow-up or thank-you.' });
  const { reasons } = scoreFounder(profile, f);
  const draft = await draftEmail(profile, f, reasons, req.body?.tone, kind, { original: lastSent || {}, notes: existing?.notes || '' });
  await store.upsertOutreach(req.userId, f.id, { subject: draft.subject, body: draft.body, kind });
  res.json({ ...draft, kind });
}));

// ---------- outreach ----------
api.get('/outreach', needUser, wrap(async (req, res) => {
  await processDue().catch((e) => console.error('processDue', e.message));
  const rows = await store.listOutreach(req.userId);
  res.json(rows.map((o) => ({ ...o, followUpDue: followUpDue(o), founder: getFounder(o.founderId) ? founderCard(getFounder(o.founderId)) : null })).filter((o) => o.founder));
}));

// Bulk scheduling: spread the selected drafts over preferred days and a time window.
api.post('/outreach/schedule', needUser, wrap(async (req, res) => {
  const { founderIds = [], days, start, end, tzOffset, perDay } = req.body || {};
  if (!Array.isArray(founderIds) || founderIds.length === 0) return res.status(400).json({ error: 'Pick at least one email to schedule.' });
  const rows = await Promise.all(founderIds.map((id) => store.getOutreach(req.userId, id)));
  const missing = founderIds.filter((id, i) => !rows[i]?.subject?.trim() || !rows[i]?.body?.trim());
  if (missing.length) return res.status(400).json({ error: `${missing.length} selected email(s) have no draft yet.` });
  let plan;
  try {
    plan = planSchedule(founderIds, { days, start, end, tzOffset, perDay });
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
  const out = [];
  for (const { founderId, at } of plan) out.push(await store.upsertOutreach(req.userId, founderId, { status: 'scheduled', scheduledAt: at }));
  res.json({ scheduled: out.length, first: plan[0].at, last: plan.at(-1).at, rows: out });
}));

api.post('/outreach/:founderId/unschedule', needUser, wrap(async (req, res) => {
  const o = await store.getOutreach(req.userId, req.params.founderId);
  if (o?.status !== 'scheduled') return res.status(400).json({ error: 'This email is not scheduled.' });
  res.json(await store.upsertOutreach(req.userId, req.params.founderId, { status: o.thread?.length ? 'sent' : 'draft', scheduledAt: null }));
}));

api.put('/outreach/:founderId', needUser, wrap(async (req, res) => {
  if (!getFounder(req.params.founderId)) return res.status(404).json({ error: 'Founder not found' });
  const { subject, body, notes, status, meetingAt } = req.body || {};
  if (status && (!store.STATUSES.includes(status) || status === 'scheduled')) return res.status(400).json({ error: 'Invalid status' });
  if (meetingAt && Number.isNaN(new Date(meetingAt).getTime())) return res.status(400).json({ error: 'Invalid meeting time' });
  const patch = Object.fromEntries(Object.entries({ subject, body, notes, status, meetingAt: meetingAt === '' ? null : meetingAt }).filter(([, v]) => v !== undefined));
  if (meetingAt && !status) patch.status = 'meeting';
  res.json(await store.upsertOutreach(req.userId, req.params.founderId, patch));
}));

api.delete('/outreach/:founderId', needUser, wrap(async (req, res) => {
  const o = await store.getOutreach(req.userId, req.params.founderId);
  if (!o) return res.status(404).json({ error: 'Not found' });
  if (o.status !== 'draft') return res.status(400).json({ error: 'Only unsent drafts can be discarded.' });
  await store.deleteOutreach(req.userId, req.params.founderId);
  res.json({ ok: true });
}));

// One place that sends: used by "send now" and by the scheduler.
async function deliver(userId, f, subject, body) {
  const profile = (await store.getProfile(userId)) || {};
  const existing = await store.getOutreach(userId, f.id);
  const found = await findFounderEmail(f).catch(() => ({}));
  const sent = await sendTestEmail({ fromName: profile.name, replyTo: profile.email, intendedTo: found.best, founderName: f.name, subject, body });
  const sentAt = new Date();
  const thread = [...(existing?.thread || []), { kind: existing?.kind || 'first', subject, body, sentAt, previewUrl: sent.previewUrl || undefined }];
  // A follow-up or thank-you keeps a better status (replied / meeting) instead of going back to "sent".
  const status = ['replied', 'meeting'].includes(existing?.status) ? existing.status : 'sent';
  const row = await store.upsertOutreach(userId, f.id, { subject, body, status, sentAt, scheduledAt: null, lastError: null, thread, previewUrl: sent.previewUrl || undefined });
  return { ...row, delivery: sent };
}

api.post('/outreach/:founderId/send', needUser, wrap(async (req, res) => {
  const f = getFounder(req.params.founderId);
  if (!f) return res.status(404).json({ error: 'Founder not found' });
  const { subject, body } = req.body || {};
  if (!subject?.trim() || !body?.trim()) return res.status(400).json({ error: 'Subject and body are required.' });
  res.json(await deliver(req.userId, f, subject, body));
}));

// Sends every scheduled email that is due. Runs every minute on the local server, on each
// outreach load, and can be hit by an external cron on serverless hosting.
let processing = null;
export function processDue(now = new Date()) {
  processing ||= (async () => {
    const due = await store.listDue(now);
    let sent = 0;
    for (const o of due) {
      const f = getFounder(o.founderId);
      if (!f || !(await store.claimScheduled(o.userId, o.founderId))) continue;
      try {
        await deliver(o.userId, f, o.subject, o.body);
        sent++;
      } catch (e) {
        await store.upsertOutreach(o.userId, o.founderId, { status: 'scheduled', lastError: e.message });
      }
    }
    return { due: due.length, sent };
  })().finally(() => { processing = null; });
  return processing;
}
api.post('/outreach/process-due', wrap(async (req, res) => res.json(await processDue())));

app.use('/api', api);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 4 MB).' : err.message || 'Something went wrong';
  res.status(err.status || 500).json({ error: msg });
});

export default app;
