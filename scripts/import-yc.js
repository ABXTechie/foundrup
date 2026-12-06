// Turns raw YC directory data (data/sources/yc-india.json) into FoundrUp's startup schema.
//
// Source: public YC company pages (ycombinator.com/companies/<slug>, allowed by robots.txt),
// filtered from the open yc-oss dataset to: active, India-based, batch 2022+, team of 2-60.
// The LLM only restructures text that is already in the founder's public YC bio. It never adds facts.
//
//   node --env-file=.env scripts/import-yc.js   -> server/data/yc-startups.json
import fs from 'node:fs';
import { chatJSON, llmEnabled } from '../server/lib/llm.js';

const SECTORS = ['AI', 'Fintech', 'SaaS', 'Dev Tools', 'Edtech', 'Healthtech', 'Consumer', 'E-commerce', 'B2B / Manufacturing', 'Web3', 'HR Tech', 'Media', 'Real Estate'];
const TAGS = ['Backend', 'Frontend', 'React', 'Node.js', 'Python', 'Go', 'Java', 'Android', 'iOS', 'ML', 'LLM', 'Data Science', 'Data', 'Computer Vision', 'Speech', 'DevOps', 'Infrastructure', 'Payments', 'Fintech', 'Security', 'Product', 'Design', 'Growth', 'Sales', 'Operations', 'Content', 'Hardware', 'Embedded', 'APIs', 'Distributed Systems', 'SaaS'];

const SYSTEM = `You convert public startup data into JSON. Use ONLY the text given. Never add facts.
Return: {
 "sector": one of ${JSON.stringify(SECTORS)},
 "tags": 4-7 items from ${JSON.stringify(TAGS)} that describe what this team builds / likely hires for,
 "why": one factual sentence (max 22 words) on what makes the problem interesting to work on, based only on the description,
 "founders": [{ "name": string, "education": [institutes named in the bio, official short names e.g. "IIT Bombay", "BITS Pilani"], "pastCompanies": [companies named in the bio as past employers or ventures], "bio": "the bio shortened to max 25 words, no new facts" }]
}
If the bio names no institute or company, return empty arrays.`;

const raw = JSON.parse(fs.readFileSync('data/sources/yc-india.json', 'utf8'));
if (!llmEnabled()) throw new Error('Set GROQ_API_KEY to run the importer.');

const OUT = 'server/data/yc-startups.json';
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : []; // resume: keep finished ones
for (const c of raw) {
  if (out.some((s) => s.source === c.ycUrl)) continue;
  const input = { name: c.name, oneLiner: c.one, description: c.long, industry: `${c.industry} / ${c.subindustry}`, ycTags: c.tags, founders: c.founders.map((f) => ({ name: f.name, bio: f.bio || '' })) };
  let ai;
  for (let attempt = 0; attempt < 5 && !ai; attempt++) {
    try { ai = await chatJSON(SYSTEM, JSON.stringify(input), { temperature: 0 }); } catch (e) { console.error(c.name, e.message); await new Promise((r) => setTimeout(r, 15000)); }
  }
  if (!ai) continue;
  const domain = new URL(c.website).hostname.replace(/^www\./, '');
  out.push({
    name: c.name,
    domain,
    city: c.city === 'New Delhi' || c.city === 'Delhi' ? 'Delhi NCR' : c.city || 'Bengaluru',
    sector: SECTORS.includes(ai.sector) ? ai.sector : 'SaaS',
    stage: 'Early',
    founded: c.year || undefined,
    teamSize: c.team,
    yc: c.batch,
    hiring: c.isHiring,
    oneLiner: c.one.replace(/&#x27;/g, "'").replace(/&amp;/g, '&'),
    why: `YC ${c.batch}, ${c.team} people${c.isHiring ? ', hiring now' : ''}. ${ai.why}`,
    tags: (ai.tags || []).filter((t) => TAGS.includes(t)),
    source: c.ycUrl,
    founders: c.founders.map((f) => {
      const a = (ai.founders || []).find((x) => x.name === f.name) || {};
      return { name: f.name.replace(/\b\w/g, (ch) => ch.toUpperCase()), role: f.title.replace('Founder/', 'Co-founder & '), education: a.education || [], pastCompanies: a.pastCompanies || [], bio: a.bio || '', linkedinUrl: f.linkedin || undefined, twitterUrl: f.twitter || undefined };
    }),
  });
  console.log('✓', c.name);
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`Wrote ${out.length} startups to server/data/yc-startups.json`);
