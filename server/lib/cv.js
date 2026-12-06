// CV -> structured profile. PDF text via unpdf (runs fine on serverless),
// facts via Llama. If no LLM is configured, a simple rule-based parser is used.
import { extractText, getDocumentProxy } from 'unpdf';
import { chatJSON, llmEnabled } from './llm.js';

export async function pdfToText(buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

const SYSTEM = `You extract facts from a CV/resume. Return ONLY JSON with this shape:
{
  "name": string,
  "email": string,
  "headline": string,            // one line, e.g. "Final-year CSE student at IIT Delhi, full-stack developer"
  "location": string,
  "education": [{ "institute": string, "degree": string, "year": string }],
  "companies": [{ "name": string, "role": string }],   // internships and jobs, most recent first
  "skills": [string],            // technical + professional skills, max 15, short names like "React", "Python"
  "interests": [string],         // domains/sectors they care about, e.g. "fintech", "AI", "climate"
  "highlights": [string]         // max 3 concrete achievements copied faithfully (projects, ranks, wins)
}
Rules: copy facts exactly from the CV, never invent anything. Use full official institute names
(e.g. "Indian Institute of Technology Delhi"). Use "" or [] when something is missing.`;

export async function extractProfile(text) {
  const clipped = text.slice(0, 14000);
  if (llmEnabled()) {
    try {
      const p = await chatJSON(SYSTEM, `CV TEXT:\n"""\n${clipped}\n"""`, { temperature: 0 });
      return { ...normalise(p), source: 'ai' };
    } catch (err) {
      console.error('LLM extraction failed, using rule-based parser:', err.message);
    }
  }
  return { ...normalise(ruleBased(clipped)), source: 'rules' };
}

const arr = (v) => (Array.isArray(v) ? v : []);
function normalise(p = {}) {
  return {
    name: p.name || '',
    email: p.email || '',
    headline: p.headline || '',
    location: p.location || '',
    education: arr(p.education).map((e) => (typeof e === 'string' ? { institute: e, degree: '', year: '' } : { institute: e.institute || '', degree: e.degree || '', year: String(e.year || '') })).filter((e) => e.institute),
    companies: arr(p.companies).map((c) => (typeof c === 'string' ? { name: c, role: '' } : { name: c.name || '', role: c.role || '' })).filter((c) => c.name),
    skills: [...new Set(arr(p.skills).map(String).map((s) => s.trim()).filter(Boolean))].slice(0, 20),
    interests: arr(p.interests).map(String).filter(Boolean).slice(0, 10),
    highlights: arr(p.highlights).map(String).filter(Boolean).slice(0, 3),
  };
}

// --- fallback: no AI key configured ---
const KNOWN_SKILLS = ['JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL', 'MySQL', 'SQL', 'Python', 'Java', 'C++', 'Go', 'Rust', 'Kotlin', 'Swift', 'Flutter', 'React Native', 'Android', 'iOS', 'Django', 'Flask', 'FastAPI', 'Spring', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'NLP', 'LLM', 'Computer Vision', 'Data Analysis', 'Pandas', 'Figma', 'UI/UX', 'Product Management', 'Marketing', 'SEO', 'Excel', 'Tailwind', 'GraphQL', 'Redis', 'Git'];

function ruleBased(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const lower = text.toLowerCase();
  const email = (text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [''])[0];
  const name = (lines.find((l) => /^[A-Za-z][A-Za-z .'-]{2,40}$/.test(l)) || '').trim();
  const skills = KNOWN_SKILLS.filter((s) => new RegExp(`(^|[^a-z])${s.toLowerCase().replace(/[.+]/g, '\\$&')}([^a-z]|$)`).test(lower));
  const education = lines
    .filter((l) => /(institute|university|college|\biit\b|\bnit\b|\bbits\b|\biiit\b|school of)/i.test(l) && l.length < 120)
    .slice(0, 3)
    .map((l) => ({ institute: l, degree: '', year: (l.match(/20\d\d/) || [''])[0] }));
  return { name, email, education, skills, companies: [], interests: [], headline: '', highlights: [] };
}
