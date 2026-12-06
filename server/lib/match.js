// Explainable matching: every point a founder gets comes with a human-readable reason.
// No AI here on purpose: it is instant, free, and easy to explain and audit.

import { founders } from './founders.js';

export const WEIGHTS = {
  sameCollege: 35,
  collegeFamily: 15,
  sameCompany: 30,
  skill: 6, // per shared skill
  skillMax: 24,
  sector: 15,
  role: 8,
  city: 6,
  reachHigh: 15,
  reachMedium: 6,
  hiring: 5,
};

// ---------- normalisation ----------
const clean = (s = '') => s.toLowerCase().replace(/[.,()]/g, ' ').replace(/\s+/g, ' ').trim();
const title = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());

const IIT_CAMPUS = { b: 'bombay', d: 'delhi', m: 'madras', k: 'kanpur', kgp: 'kharagpur', r: 'roorkee', g: 'guwahati', h: 'hyderabad' };

export function canonicalCollege(raw = '') {
  const s = clean(raw);
  let m;
  if ((m = s.match(/indian institute of technology(?: \(?bhu\)?)?[ ,-]*(bombay|delhi|madras|kanpur|kharagpur|roorkee|guwahati|hyderabad|bhu|varanasi|indore|mandi|patna|ropar|jodhpur|gandhinagar|bhubaneswar|dhanbad|tirupati|palakkad|goa|jammu|dharwad|bhilai)/)))
    return `IIT ${m[1] === 'varanasi' ? 'BHU' : m[1] === 'bhu' ? 'BHU' : title(m[1])}`;
  if ((m = s.match(/\biit[ -]?(bombay|delhi|madras|kanpur|kharagpur|roorkee|guwahati|hyderabad|bhu|indore|mandi|patna|ropar|jodhpur|gandhinagar|bhubaneswar|dhanbad|ism)\b/)))
    return `IIT ${['bhu'].includes(m[1]) ? 'BHU' : m[1] === 'ism' ? 'Dhanbad' : title(m[1])}`;
  if ((m = s.match(/\biit[ -]?(kgp|b|d|m|k|r|g|h)\b/))) return `IIT ${title(IIT_CAMPUS[m[1]])}`;
  if ((m = s.match(/\biit(kgp|b|d|m|k|r|g|h)\b/))) return `IIT ${title(IIT_CAMPUS[m[1]])}`;
  if (/birla institute of technology (and|&) science|\bbits\b/.test(s)) {
    const campus = s.match(/goa|hyderabad|dubai/);
    return `BITS ${campus ? title(campus[0]) : 'Pilani'}`;
  }
  if ((m = s.match(/(?:indian institute of management|\biim)[ ,-]*(ahmedabad|bangalore|bengaluru|calcutta|kolkata|lucknow|indore|kozhikode)/)))
    return `IIM ${({ bengaluru: 'Bangalore', kolkata: 'Calcutta' })[m[1]] || title(m[1])}`;
  if ((m = s.match(/(?:international institute of information technology|\biiit)[ ,-]*(hyderabad|bangalore|delhi|allahabad)/)))
    return `IIIT ${title(m[1])}`;
  if ((m = s.match(/(?:national institute of technology|\bnit)[ ,-]*([a-z]+)/))) return `NIT ${title(m[1])}`;
  if (/\bnmims\b|narsee monjee/.test(s)) return 'NMIMS Mumbai';
  if (/\bdtu\b|delhi technological|delhi college of engineering/.test(s)) return 'DTU';
  if (/\bnsut\b|netaji subhas/.test(s)) return 'NSUT';
  if (/\bvit\b|vellore institute/.test(s)) return 'VIT';
  if (/\bisb\b|indian school of business/.test(s)) return 'ISB Hyderabad';
  if (/aiims/.test(s)) return 'AIIMS Delhi';
  if (/stanford/.test(s)) return 'Stanford University';
  if (/wharton|university of pennsylvania|upenn/.test(s)) return 'University of Pennsylvania';
  if (/carnegie mellon|\bcmu\b/.test(s)) return 'Carnegie Mellon University';
  return raw.trim();
}

const familyOf = (c) => (c.match(/^(IIT|IIM|IIIT|NIT|BITS)\b/) || [])[1];
const FAMILY_LABEL = { IIT: 'IIT', IIM: 'IIM', IIIT: 'IIIT', NIT: 'NIT', BITS: 'BITS' };

const canonicalCompany = (raw = '') =>
  clean(raw)
    .replace(/\b(pvt|private|ltd|limited|inc|llp|technologies|technology|labs|india|internet|software|solutions|services|corp|corporation|co|research)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const SKILL_SYNONYMS = {
  js: 'javascript', reactjs: 'react', 'react.js': 'react', node: 'node.js', nodejs: 'node.js', expressjs: 'node.js', express: 'node.js',
  golang: 'go', 'machine learning': 'ml', 'deep learning': 'ml', ai: 'ml', 'artificial intelligence': 'ml', tensorflow: 'ml', pytorch: 'ml',
  'large language models': 'llm', llms: 'llm', genai: 'llm', 'generative ai': 'llm', 'natural language processing': 'llm', nlp: 'llm',
  'data analysis': 'data', 'data analytics': 'data', sql: 'data', pandas: 'data', 'data science': 'data science',
  kotlin: 'android', swift: 'ios', 'react native': 'android', flutter: 'android',
  'ui/ux': 'design', ux: 'design', ui: 'design', figma: 'design', 'product design': 'design',
  'product management': 'product', pm: 'product', marketing: 'growth', seo: 'growth',
  aws: 'cloud', gcp: 'cloud', azure: 'cloud', docker: 'devops', kubernetes: 'devops',
  'computer vision': 'computer vision', opencv: 'computer vision', mongodb: 'databases', postgresql: 'databases', mysql: 'databases',
  'c++': 'embedded', arduino: 'embedded', iot: 'embedded',
};
const canonicalSkill = (s = '') => {
  const c = String(s).toLowerCase().replace(/\s+/g, ' ').trim();
  return SKILL_SYNONYMS[c] || c;
};

// "What role are you looking for?" -> startup tags that signal that role
const ROLE_TAGS = {
  'Backend': ['backend', 'go', 'java', 'node.js', 'python', 'distributed systems', 'apis'],
  'Frontend': ['react', 'frontend', 'javascript', 'design'],
  'Full-stack': ['react', 'backend', 'node.js', 'frontend'],
  'Mobile': ['android', 'ios', 'kotlin'],
  'Data / ML': ['ml', 'data science', 'llm', 'data', 'data engineering', 'computer vision', 'recommendation systems'],
  'Product': ['product'],
  'Design': ['design'],
  'Growth / Marketing': ['growth', 'marketing', 'content', 'brand'],
  'Operations / Business': ['operations', 'supply chain'],
  'Hardware': ['hardware', 'embedded', 'aerospace', 'mechanical'],
};
export const ROLES = Object.keys(ROLE_TAGS);

// ---------- scoring ----------
export function scoreFounder(profile, founder) {
  const reasons = [];
  let score = 0;
  const st = founder.startup;

  // 1. College (strongest warm-intro signal)
  const userColleges = (profile.education || []).map((e) => canonicalCollege(e.institute || e)).filter(Boolean);
  const founderColleges = founder.education.map(canonicalCollege);
  const sameCollege = founderColleges.find((c) => userColleges.some((u) => u.toLowerCase() === c.toLowerCase()));
  if (sameCollege) {
    score += WEIGHTS.sameCollege;
    reasons.push({ type: 'college', label: `You both studied at ${sameCollege}`, points: WEIGHTS.sameCollege });
  } else {
    const fam = founderColleges.map(familyOf).find((f) => f && userColleges.some((u) => familyOf(u) === f));
    if (fam) {
      const fc = founderColleges.find((c) => familyOf(c) === fam);
      score += WEIGHTS.collegeFamily;
      reasons.push({ type: 'college', label: `Fellow ${FAMILY_LABEL[fam]} alum (${fc})`, points: WEIGHTS.collegeFamily });
    }
  }

  // 2. Past company overlap
  const userCompanies = (profile.companies || []).map((c) => ({ raw: c.name || c, key: canonicalCompany(c.name || c) })).filter((c) => c.key);
  const sameCo = (a, b) => a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);
  const sharedCo = founder.pastCompanies.find((fc) => userCompanies.some((u) => sameCo(u.key, canonicalCompany(fc))));
  if (sharedCo) {
    score += WEIGHTS.sameCompany;
    reasons.push({ type: 'company', label: `You both worked at ${sharedCo}`, points: WEIGHTS.sameCompany });
  }

  // 3. Skills the startup hires for
  const tagSet = new Set(st.tags.map(canonicalSkill));
  const shared = [...new Set((profile.skills || []).filter((s) => tagSet.has(canonicalSkill(s))))];
  if (shared.length) {
    const pts = Math.min(shared.length * WEIGHTS.skill, WEIGHTS.skillMax);
    score += pts;
    reasons.push({ type: 'skills', label: `Your skills fit their team: ${shared.slice(0, 4).join(', ')}`, points: pts });
  }

  // 4. Sector interest
  const sectors = (profile.sectors || []).map((s) => s.toLowerCase());
  const interestText = (profile.interests || []).join(' ').toLowerCase();
  const sectorKey = st.sector.toLowerCase();
  const sectorWords = sectorKey.split(/[\s/]+/).filter((w) => w.length > 2);
  if (sectors.includes(sectorKey) || sectorWords.some((w) => interestText.includes(w))) {
    score += WEIGHTS.sector;
    reasons.push({ type: 'sector', label: `You're interested in ${st.sector}`, points: WEIGHTS.sector });
  }

  // 5. Role fit
  const roleHit = (profile.lookingFor || []).find((r) => (ROLE_TAGS[r] || []).some((t) => tagSet.has(t)));
  if (roleHit) {
    score += WEIGHTS.role;
    reasons.push({ type: 'role', label: `They hire for ${roleHit} roles`, points: WEIGHTS.role });
  }

  // 6. City
  const cities = (profile.cities || []).map((c) => c.toLowerCase());
  if (cities.includes(st.city.toLowerCase())) {
    score += WEIGHTS.city;
    reasons.push({ type: 'city', label: `Based in ${st.city}, where you want to work`, points: WEIGHTS.city });
  }

  // 7. Will they actually reply? Small early teams beat famous founders with flooded inboxes.
  const reachPts = { High: WEIGHTS.reachHigh, Medium: WEIGHTS.reachMedium }[st.reach?.level] || 0;
  if (reachPts) {
    score += reachPts;
    reasons.push({ type: 'reach', label: st.reach.note, points: reachPts });
  }
  if (st.hiring) {
    score += WEIGHTS.hiring;
    reasons.push({ type: 'hiring', label: 'Hiring right now (YC jobs board)', points: WEIGHTS.hiring });
  }

  reasons.sort((a, b) => b.points - a.points);
  return { score: Math.min(100, score), reasons };
}

export function rankFounders(profile, { sector, city, q, reach } = {}) {
  const query = (q || '').toLowerCase().trim();
  return founders
    .filter((f) => (!sector || f.startup.sector === sector) && (!city || f.startup.city === city))
    .filter((f) => !reach || f.startup.reach?.level === reach)
    .filter((f) => !query || `${f.name} ${f.startup.name} ${f.startup.sector} ${f.startup.oneLiner} ${f.bio}`.toLowerCase().includes(query))
    .map((f) => ({ founder: f, ...scoreFounder(profile, f) }))
    .sort((a, b) => b.score - a.score || a.founder.startup.name.localeCompare(b.founder.startup.name));
}
