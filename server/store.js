// User data (profiles + outreach) lives in MongoDB Atlas.
// The founder database is static code (server/data/startups.js): versioned, instant, free to read.
// Without MONGODB_URI the app falls back to an in-memory store so it still runs locally.
import dns from 'node:dns';
import mongoose from 'mongoose';

const STATUSES = ['draft', 'sent', 'replied', 'meeting', 'no_reply', 'not_interested'];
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
    status: { type: String, enum: STATUSES, default: 'draft' },
    sentAt: Date, previewUrl: String,
    history: [{ _id: false, status: String, at: Date }],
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
