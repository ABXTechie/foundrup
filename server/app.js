import express from 'express';
import multer from 'multer';
import { founders, getFounder, domainEvidence, SECTORS, CITIES, STARTUP_COUNT } from './lib/founders.js';
import { rankFounders, scoreFounder, ROLES } from './lib/match.js';
import { pdfToText, extractProfile } from './lib/cv.js';
import { draftEmail } from './lib/draft.js';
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
  const { reasons } = scoreFounder(profile, f);
  const draft = await draftEmail(profile, f, reasons, req.body?.tone);
  await store.upsertOutreach(req.userId, f.id, { subject: draft.subject, body: draft.body });
  res.json(draft);
}));

// ---------- outreach ----------
api.get('/outreach', needUser, wrap(async (req, res) => {
  const rows = await store.listOutreach(req.userId);
  res.json(rows.map((o) => ({ ...o, followUpDue: followUpDue(o), founder: getFounder(o.founderId) ? founderCard(getFounder(o.founderId)) : null })).filter((o) => o.founder));
}));

api.put('/outreach/:founderId', needUser, wrap(async (req, res) => {
  if (!getFounder(req.params.founderId)) return res.status(404).json({ error: 'Founder not found' });
  const { subject, body, notes, status } = req.body || {};
  if (status && !store.STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const patch = Object.fromEntries(Object.entries({ subject, body, notes, status }).filter(([, v]) => v !== undefined));
  res.json(await store.upsertOutreach(req.userId, req.params.founderId, patch));
}));

api.post('/outreach/:founderId/send', needUser, wrap(async (req, res) => {
  const f = getFounder(req.params.founderId);
  if (!f) return res.status(404).json({ error: 'Founder not found' });
  const { subject, body } = req.body || {};
  if (!subject?.trim() || !body?.trim()) return res.status(400).json({ error: 'Subject and body are required.' });
  const profile = (await store.getProfile(req.userId)) || {};
  const found = await findFounderEmail(f).catch(() => ({}));
  const sent = await sendTestEmail({ fromName: profile.name, replyTo: profile.email, intendedTo: found.best, founderName: f.name, subject, body });
  const row = await store.upsertOutreach(req.userId, f.id, { subject, body, status: 'sent', sentAt: new Date(), previewUrl: sent.previewUrl || undefined });
  res.json({ ...row, delivery: sent });
}));

app.use('/api', api);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 4 MB).' : err.message || 'Something went wrong';
  res.status(err.status || 500).json({ error: msg });
});

export default app;
