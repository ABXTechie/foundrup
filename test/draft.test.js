import './setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftEmail } from '../server/lib/draft.js';
import { extractProfile } from '../server/lib/cv.js';
import { scoreFounder } from '../server/lib/match.js';
import { founders } from '../server/lib/founders.js';

const founder = founders.find((f) => f.id === 'harshil-mathur-razorpay');
const profile = { name: 'Asha Rao', headline: 'Final-year CSE student at IIT Roorkee', education: [{ institute: 'IIT Roorkee' }], companies: [{ name: 'Zerodha', role: 'SDE Intern' }], skills: ['React', 'Go'], lookingFor: ['Engineering'], highlights: ['Built a UPI reconciliation tool used by 3 teams'] };
const { reasons } = scoreFounder(profile, founder);

test('first email (no AI key) uses only real facts and the common ground', async () => {
  const d = await draftEmail(profile, founder, reasons, 'warm');
  assert.equal(d.source, 'template');
  assert.match(d.body, /^Hi Harshil,/);
  assert.match(d.body, /IIT Roorkee/, 'mentions the shared college');
  assert.match(d.body, /Zerodha/, 'mentions the sender\'s real experience');
  assert.match(d.body, /Asha$/, 'signed with the sender\'s first name');
  const words = d.body.split(/\s+/).length;
  assert.ok(words > 40 && words < 160, `length ${words}`);
});

test('follow-up replies on the original subject and adds a new detail', async () => {
  const d = await draftEmail(profile, founder, reasons, 'warm', 'followup', { original: { subject: 'Engineering at Razorpay?', body: '...' } });
  assert.equal(d.kind, 'followup');
  assert.equal(d.subject, 'Re: Engineering at Razorpay?');
  assert.match(d.body, /UPI reconciliation/);
  assert.doesNotMatch(d.body, /circling back|just bumping/i);
});

test('thank-you never invents what was discussed', async () => {
  const d = await draftEmail(profile, founder, reasons, 'warm', 'thanks', { notes: 'talked about their Go monolith split' });
  assert.equal(d.kind, 'thanks');
  assert.match(d.subject, /Thank you, Harshil/);
  assert.doesNotMatch(d.body, /monolith/, 'template must not paraphrase notes it cannot verify');
});

test('rule-based CV parser extracts name, email, skills and education', async () => {
  const p = await extractProfile(`Asha Rao\nasha@example.com\nIndian Institute of Technology Roorkee, B.Tech CSE 2026\nSkills: React, Node.js, Python, Docker\nSDE Intern at Zerodha`);
  assert.equal(p.source, 'rules');
  assert.equal(p.name, 'Asha Rao');
  assert.equal(p.email, 'asha@example.com');
  assert.ok(p.skills.includes('React') && p.skills.includes('Python'));
  assert.match(p.education[0].institute, /Roorkee/);
});
