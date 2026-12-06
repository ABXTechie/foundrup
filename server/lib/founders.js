// Flattens the startup database into one record per founder.
//  - startups.js       : well-known Indian startups (hand-curated)
//  - yc-startups.json  : early-stage Indian YC startups, imported from public YC pages (scripts/import-yc.js)
import { startups as curated } from '../data/startups.js';
import ycStartups from '../data/yc-startups.json' with { type: 'json' };
import evidence from '../data/email-evidence.json' with { type: 'json' };

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// How likely a founder is to read and answer a cold email from a student.
// Small, early teams: founders still read their own inbox. Large/public companies: almost never.
export function reachability(st) {
  if (st.teamSize && st.teamSize <= 25) return { level: 'High', note: `Small team of ${st.teamSize}: founders read their own inbox` };
  if (st.teamSize && st.teamSize <= 60) return { level: 'High', note: `Early team of ${st.teamSize}: founders still hire directly` };
  if (st.stage === 'Early') return { level: 'High', note: 'Early-stage: founders hire directly' };
  if (st.stage === 'Growth') return { level: 'Medium', note: 'Growth stage: founders are busy but reachable' };
  return { level: 'Low', note: 'Large company: founder inboxes are flooded' };
}

const all = [
  ...curated.map((s) => ({ ...s, source: s.source || `https://${s.domain}`, sourceLabel: 'Company website + public profiles' })),
  ...ycStartups.map((s) => ({ ...s, sourceLabel: 'YC company page' })),
];

export const founders = all.flatMap(({ founders: team, ...startup }) => {
  const st = { ...startup, reach: reachability(startup) };
  return team.map((f) => ({
    id: slugify(`${f.name}-${startup.name}`),
    name: f.name,
    role: f.role,
    bio: f.bio || '',
    education: f.education || [],
    pastCompanies: f.pastCompanies || [],
    cofounders: team.filter((x) => x !== f).map((x) => x.name),
    // Real profile URL when the founder published it (YC page); otherwise a LinkedIn search link.
    linkedin: f.linkedinUrl || `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${f.name} ${startup.name}`)}`,
    linkedinIsProfile: Boolean(f.linkedinUrl),
    twitter: f.twitterUrl || null,
    startup: st,
  }));
});
founders.forEach((f) => { f.emailEvidence = evidence.founders?.[f.id] || null; });

const byId = new Map(founders.map((f) => [f.id, f]));
export const getFounder = (id) => byId.get(id);
export const domainEvidence = (domain) => evidence.domains?.[domain] || null;

export const SECTORS = [...new Set(all.map((s) => s.sector))].sort();
export const CITIES = [...new Set(all.map((s) => s.city))].sort();
export const STARTUP_COUNT = all.length;
