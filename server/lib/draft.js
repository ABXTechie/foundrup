// Personalised email drafting. The model only sees verified facts (user profile, founder
// record, match reasons) and is told to use nothing else. The user always reviews before sending.
import { chatJSON, llmEnabled } from './llm.js';

const SYSTEM = `You write short cold emails from a student or early-career person in India to a startup founder, asking about working at their startup.
Hard rules:
- Use ONLY facts in the JSON you are given. Never invent achievements, numbers, mutual friends, products or news.
- Do not embellish facts: no added words like "daily", "successfully", "graduated" (say "studied" unless a past year shows they graduated).
- Never claim the startup is currently hiring. Ask "if you're hiring for ..." instead.
- Never claim the sender has been following, reading about, admiring or using the startup, its approach, news or product ("I've been following...", "I've admired..."). Say why the startup fits the sender's interests instead.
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

// Three email types, matching the reference flow: first email -> follow-up -> thank-you after the chat.
export const KINDS = ['first', 'followup', 'thanks'];

const FOLLOWUP_SYSTEM = `You write a short follow-up to a cold email a student sent to a startup founder who has not replied.
Hard rules:
- Use ONLY facts in the JSON. Never invent news, numbers or achievements.
- Never claim the sender has followed, read about or used the startup's launches, news, blog or product: none of that is in the facts.
- 40-70 words. Plain text. Polite, no guilt-tripping, no "just bumping this", no "circling back".
- Add one small new reason or detail from the facts (a relevant skill or highlight) that the first email did not lead with.
- Repeat the single low-effort ask. Address the founder by first name. Sign with the sender's first name.
Return JSON: {"subject": "Re: <original subject>", "body": "..."}`;

const THANKS_SYSTEM = `You write a short thank-you email from a student to a startup founder after a call or coffee chat.
Hard rules:
- Use ONLY facts in the JSON, including the sender's own notes from the chat. Never invent what was discussed.
- Never claim the sender read or followed the startup's news or launches.
- If notes are empty, keep it general and do not make up topics.
- 50-90 words. Plain text. Thank them for their time, mention 1 specific thing from the notes if present, state the next step (for example, sending work samples or applying) without being pushy.
- Address the founder by first name. Sign with the sender's first name.
Return JSON: {"subject": "Thank you, <founder first name>", "body": "..."}`;

export async function draftEmail(profile, founder, reasons, tone = 'warm', kind = 'first', context = {}) {
  if (kind === 'followup' || kind === 'thanks') return draftLater(profile, founder, reasons, tone, kind, context);
  return draftFirst(profile, founder, reasons, tone);
}

async function draftLater(profile, founder, reasons, tone, kind, { original = {}, notes = '' }) {
  const facts = {
    sender: { name: profile.name, headline: profile.headline, skills: (profile.skills || []).slice(0, 8), highlights: profile.highlights, lookingFor: profile.lookingFor },
    founder: { name: founder.name, role: founder.role },
    startup: { name: founder.startup.name, whatTheyDo: founder.startup.oneLiner },
    commonGround: reasons.map((r) => r.label),
    originalEmail: { subject: original.subject || '', body: original.body || '' },
    sendersNotesFromChat: kind === 'thanks' ? notes : undefined,
  };
  if (llmEnabled()) {
    try {
      const out = await chatJSON(kind === 'followup' ? FOLLOWUP_SYSTEM : THANKS_SYSTEM, `${TONES[tone] || TONES.warm}\nFACTS:\n${JSON.stringify(facts, null, 2)}`, { temperature: 0.5, maxTokens: 400 });
      if (out.subject && out.body) return { subject: out.subject.trim(), body: out.body.trim(), source: 'ai', kind };
    } catch (err) {
      console.error('LLM draft failed, using template:', err.message);
    }
  }
  return { ...(kind === 'followup' ? followupTemplate(profile, founder, original) : thanksTemplate(profile, founder, notes)), source: 'template', kind };
}

function followupTemplate(profile, founder, original) {
  const first = founder.name.split(' ')[0];
  const me = (profile.name || 'there').split(' ')[0];
  const extra = (profile.highlights || [])[0];
  const role = (profile.lookingFor || [])[0] || 'engineering';
  const subj = original.subject ? `Re: ${original.subject.replace(/^Re:\s*/i, '')}` : `Following up: ${role} at ${founder.startup.name}`;
  return {
    subject: subj,
    body: `Hi ${first},\n\nI know your inbox is busy, so a quick follow-up on my note from last week.${extra ? ` One thing I didn't mention: ${extra.replace(/\.$/, '')}.` : ''}\n\nIf you're hiring for ${role} roles at ${founder.startup.name}, I'd love 15 minutes. And if it's not the right time, no worries at all.\n\nThanks,\n${me}`,
  };
}

function thanksTemplate(profile, founder, notes) {
  const first = founder.name.split(' ')[0];
  const me = (profile.name || 'there').split(' ')[0];
  // Without an AI key we don't rewrite the user's chat notes (that would risk inventing details);
  // the user adds one specific line before sending.
  void notes;
  return {
    subject: `Thank you, ${first}`,
    body: `Hi ${first},\n\nThank you for taking the time to speak with me about ${founder.startup.name}. It was great to hear how the team thinks about the problem.\n\nAs a next step, I'll send over a short note with relevant work samples. Please let me know if there's anything else that would help.\n\nThanks again,\n${me}`,
  };
}

async function draftFirst(profile, founder, reasons, tone = 'warm') {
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
  const opener = hook ? `${hook.label.replace(/^You both/, 'We both')}, so I wanted to reach out directly.` : `${st.name} is the kind of team I want to work with, so I wanted to reach out directly.`;
  const role = (profile.lookingFor || [])[0] || 'engineering';
  const lastCo = (profile.companies || [])[0];
  const skills = (profile.skills || []).slice(0, 3).join(', ');
  const proof = lastCo ? `Most recently I worked as ${lastCo.role || 'an intern'} at ${lastCo.name}${skills ? `, working with ${skills}` : ''}.` : skills ? `I work mostly with ${skills}.` : '';
  return {
    subject: `${role} at ${st.name}?`,
    body: `Hi ${first},\n\n${opener} ${profile.headline ? `A quick intro: ${profile.headline.replace(/\.$/, '')}.` : ''}\n\nWhat ${st.name} is doing (${st.oneLiner.charAt(0).toLowerCase()}${st.oneLiner.slice(1).replace(/\.$/, '')}) is exactly the kind of problem I want to work on. ${proof}\n\nWould you be open to a 15-minute chat, or could you point me to the right person if you're hiring for ${role} roles?\n\nThanks,\n${me}`.replace(/ +\n/g, '\n'),
  };
}
