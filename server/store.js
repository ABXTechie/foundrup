// User data (profiles + outreach) lives in MongoDB Atlas.
// The founder database is static code (server/data/startups.js): versioned, instant, free to read.
// Without MONGODB_URI the app falls back to an in-memory store so it still runs locally.
import dns from 'node:dns';
import mongoose from 'mongoose';

const STATUSES = ['draft', 'scheduled', 'sent', 'replied', 'meeting', 'no_reply', 'not_interested'];
export { STATUSES };

const profileSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: String, email: String, headline: String, location: String, about: String,
    education: [{ _id: false, institute: String, degree: String, year: String }],
    companies: [{ _id: false, name: String, role: String }],
    skills: [String], interests: [String], highlights: [String],
    lookingFor: [String], sectors: [String], cities: [String],
  },
  { timestamps: true }
);

const outreachSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    founderId: { type: String, required: true },
    subject: String, body: String, notes: String,
    status: { type: String, enum: [...STATUSES, 'sending'], default: 'draft' },
    kind: { type: String, default: 'first' }, // which email the current draft is: first | followup | thanks
    sentAt: Date, previewUrl: String, scheduledAt: Date, meetingAt: Date, lastError: String,
    history: [{ _id: false, status: String, at: Date }],
    // every email actually sent, so follow-ups and thank-yous build on what was said
    thread: [{ _id: false, kind: String, subject: String, body: String, sentAt: Date, previewUrl: String }],
  },
  { timestamps: true }
);
outreachSchema.index({ userId: 1, founderId: 1 }, { unique: true });

const Profile = mongoose.models.Profile || mongoose.model('Profile', profileSchema);
const Outreach = mongoose.models.Outreach || mongoose.model('Outreach', outreachSchema);

// A URI still holding the <db_password> placeholder counts as not configured.
const mongoConfigured = () => Boolean(process.env.MONGODB_URI && !process.env.MONGODB_URI.includes('<'));

// Reuse the connection across serverless invocations.
let conn = globalThis.__mongo;
async function db() {
  if (!mongoConfigured()) return null;
  if (!conn) conn = globalThis.__mongo = mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  try {
    await conn;
  } catch (e) {
    conn = globalThis.__mongo = null;
    // Some machines' system DNS can't answer the SRV lookup mongodb+srv needs:
    // retry once with public resolvers.
    if (/querySrv|ENOTFOUND|ECONNREFUSED/.test(e.message) && !dnsSwitched) {
      dnsSwitched = true;
      dns.setServers(['1.1.1.1', '8.8.8.8']);
      return db();
    }
    throw e;
  }
  return true;
}
let dnsSwitched = false;

export const dbMode = () => (mongoConfigured() ? 'mongodb' : 'memory');

// ---------- in-memory fallback ----------
const mem = { profiles: new Map(), outreach: new Map() };
const key = (u, f) => `${u}::${f}`;
const clone = (o) => (o ? JSON.parse(JSON.stringify(o)) : o);

// ---------- API ----------
export async function getProfile(userId) {
  if (await db()) return Profile.findOne({ userId }).lean();
  return clone(mem.profiles.get(userId)) || null;
}

export async function saveProfile(userId, data) {
  const { _id, userId: _u, createdAt, updatedAt, source, ...clean } = data;
  if (await db()) return Profile.findOneAndUpdate({ userId }, { ...clean, userId }, { upsert: true, new: true, runValidators: true }).lean();
  const doc = { ...clean, userId, updatedAt: new Date() };
  mem.profiles.set(userId, doc);
  return clone(doc);
}

export async function listOutreach(userId) {
  if (await db()) return Outreach.find({ userId }).sort({ updatedAt: -1 }).lean();
  return [...mem.outreach.values()].filter((o) => o.userId === userId).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).map(clone);
}

export async function getOutreach(userId, founderId) {
  if (await db()) return Outreach.findOne({ userId, founderId }).lean();
  return clone(mem.outreach.get(key(userId, founderId))) || null;
}

// patch may contain subject/body/notes/status/sentAt/previewUrl; status changes are logged in history.
export async function upsertOutreach(userId, founderId, patch) {
  const existing = await getOutreach(userId, founderId);
  const history = existing?.history || [];
  if (patch.status && patch.status !== existing?.status) history.push({ status: patch.status, at: new Date() });
  if (!existing && !patch.status) history.push({ status: 'draft', at: new Date() });
  const update = { ...patch, history };
  if (await db()) return Outreach.findOneAndUpdate({ userId, founderId }, { $set: update }, { upsert: true, new: true, runValidators: true }).lean();
  const doc = { status: 'draft', ...existing, ...update, userId, founderId, _id: existing?._id || key(userId, founderId), updatedAt: new Date(), createdAt: existing?.createdAt || new Date() };
  mem.outreach.set(key(userId, founderId), doc);
  return clone(doc);
}

export async function deleteOutreach(userId, founderId) {
  if (await db()) return (await Outreach.deleteOne({ userId, founderId })).deletedCount > 0;
  return mem.outreach.delete(key(userId, founderId));
}

// Scheduled emails whose time has come, across all users.
export async function listDue(now = new Date()) {
  if (await db()) return Outreach.find({ status: 'scheduled', scheduledAt: { $lte: now } }).lean();
  return [...mem.outreach.values()].filter((o) => o.status === 'scheduled' && o.scheduledAt && new Date(o.scheduledAt) <= now).map(clone);
}

// Atomically move an email from scheduled to sending, so two workers never send it twice.
export async function claimScheduled(userId, founderId) {
  if (await db()) return Boolean(await Outreach.findOneAndUpdate({ userId, founderId, status: 'scheduled' }, { $set: { status: 'sending' } }));
  const o = mem.outreach.get(key(userId, founderId));
  if (o?.status !== 'scheduled') return false;
  o.status = 'sending';
  return true;
}

export function _resetMemory() {
  mem.profiles.clear();
  mem.outreach.clear();
}
