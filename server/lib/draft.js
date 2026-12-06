// Personalised email drafting. The model only sees verified facts (user profile, founder
// record, match reasons) and is told to use nothing else. The user always reviews before sending.
import { chatJSON, llmEnabled } from './llm.js';

const SYSTEM = `You write short cold emails from a student or early-career person in India to a startup founder, asking about working at their startup.
Hard rules:
- Use ONLY facts in the JSON you are given. Never invent achievements, numbers, mutual friends, products or news.
- Do not embellish facts: no added words like "daily", "successfully", "graduated" (say "studied" unless a past year shows they graduated).
- Never claim the startup is currently hiring. Ask "if you're hiring for ..." instead.
- Write "we both studied at X" or "we both worked at X" only if X appears in commonGround.
- 90-140 words in the body. Plain text. No emojis, no bullet points, no "I hope this email finds you well".
- Open with the strongest genuine common ground (shared college or company first, then why this startup).
- Mention 1-2 concrete things the sender has done (from highlights/companies/skills) that are relevant to the startup.
- One clear, low-effort ask: a 15-minute chat or whether they are hiring for the sender's target role.
- Warm, confident, respectful, not flattering. Address the founder by first name.
- End with the sender's first name only. No placeholders like [Your Name].
Return JSON: {"subject": "<= 8 words, specific, no clickbait", "body": "..."}`;

const TONES = {
  warm: 'Tone: warm and personal.',
  direct: 'Tone: crisp and direct, get to the ask quickly.',
  bold: 'Tone: confident and ambitious, show initiative.',
};

export async function draftEmail(profile, founder, reasons, tone = 'warm') {
  const facts = {
    sender: {
      name: profile.name,
      headline: profile.headline,
      education: profile.education,
      companies: profile.companies,
      skills: (profile.skills || []).slice(0, 10),
      highlights: profile.highlights,
      lookingFor: profile.lookingFor,
      note: profile.about || '',
    },
    founder: { name: founder.name, role: founder.role, education: founder.education, pastCompanies: founder.pastCompanies },
    startup: { name: founder.startup.name, whatTheyDo: founder.startup.oneLiner, sector: founder.startup.sector, city: founder.startup.city },
    whySenderIsInterested: founder.startup.why,
    commonGround: reasons.map((r) => r.label),
  };

  if (llmEnabled()) {
    try {
      const out = await chatJSON(SYSTEM, `${TONES[tone] || TONES.warm}\nFACTS:\n${JSON.stringify(facts, null, 2)}`, { temperature: 0.6, maxTokens: 600 });
      if (out.subject && out.body) return { subject: out.subject.trim(), body: out.body.trim(), source: 'ai' };
    } catch (err) {
      console.error('LLM draft failed, using template:', err.message);
    }
  }
  return { ...templateDraft(profile, founder, reasons), source: 'template' };
}

function templateDraft(profile, founder, reasons) {
  const first = founder.name.split(' ')[0];
  const me = (profile.name || 'there').split(' ')[0];
  const st = founder.startup;
  const hook = reasons.find((r) => r.type === 'college' || r.type === 'company');
  const opener = hook ? `${hook.label.replace(/^You both/, 'We both')}, so I wanted to reach out directly.` : `I've been following ${st.name} and wanted to reach out directly.`;
  const role = (profile.lookingFor || [])[0] || 'engineering';
  const lastCo = (profile.companies || [])[0];
  const skills = (profile.skills || []).slice(0, 3).join(', ');
  const proof = lastCo ? `Most recently I worked as ${lastCo.role || 'an intern'} at ${lastCo.name}${skills ? `, working with ${skills}` : ''}.` : skills ? `I work mostly with ${skills}.` : '';
  return {
    subject: `${role} at ${st.name}?`,
    body: `Hi ${first},\n\n${opener} ${profile.headline ? `A quick intro: ${profile.headline.replace(/\.$/, '')}.` : ''}\n\nWhat ${st.name} is doing (${st.oneLiner.charAt(0).toLowerCase()}${st.oneLiner.slice(1).replace(/\.$/, '')}) is exactly the kind of problem I want to work on. ${proof}\n\nWould you be open to a 15-minute chat, or could you point me to the right person if you're hiring for ${role} roles?\n\nThanks,\n${me}`.replace(/ +\n/g, '\n'),
  };
}
