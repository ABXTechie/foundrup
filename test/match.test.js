import './setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreFounder, rankFounders, canonicalCollege, WEIGHTS } from '../server/lib/match.js';
import { founders } from '../server/lib/founders.js';

const razorpay = founders.find((f) => f.id === 'harshil-mathur-razorpay');

test('college aliases resolve to one canonical name', () => {
  assert.equal(canonicalCollege('IIT Roorkee'), canonicalCollege('Indian Institute of Technology Roorkee'));
});

test('same college earns points and a human-readable reason', () => {
  const { score, reasons } = scoreFounder({ education: [{ institute: 'Indian Institute of Technology Roorkee' }] }, razorpay);
  const r = reasons.find((x) => x.type === 'college');
  assert.ok(r, 'expected a college reason');
  assert.match(r.label, /Roorkee/);
  assert.ok(score >= WEIGHTS.sameCollege);
});

test('shared past company is detected', () => {
  const { reasons } = scoreFounder({ companies: [{ name: 'Schlumberger', role: 'Intern' }] }, razorpay);
  assert.ok(reasons.some((r) => r.type === 'company' && /Schlumberger/.test(r.label)));
});

test('every point is explained and the score is capped at 100', () => {
  const profile = { education: [{ institute: 'IIT Roorkee' }], companies: [{ name: 'Schlumberger' }], skills: razorpay.startup.tags, sectors: [razorpay.startup.sector], cities: [razorpay.startup.city], lookingFor: ['Engineering'] };
  const { score, reasons } = scoreFounder(profile, razorpay);
  assert.ok(score <= 100);
  const sum = reasons.reduce((a, r) => a + r.points, 0);
  assert.equal(score, Math.min(100, sum));
  for (let i = 1; i < reasons.length; i++) assert.ok(reasons[i - 1].points >= reasons[i].points, 'reasons sorted by weight');
});

test('an empty profile gets no personal reasons', () => {
  const { reasons } = scoreFounder({}, razorpay);
  assert.ok(reasons.every((r) => ['reach', 'hiring'].includes(r.type)));
});

test('ranking is sorted and filters work', () => {
  const ranked = rankFounders({ education: [{ institute: 'IIT Roorkee' }] });
  assert.equal(ranked.length, founders.length);
  for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i - 1].score >= ranked[i].score);
  const fintech = rankFounders({}, { sector: 'Fintech' });
  assert.ok(fintech.length > 0 && fintech.every((m) => m.founder.startup.sector === 'Fintech'));
  const q = rankFounders({}, { q: 'razorpay' });
  assert.ok(q.some((m) => m.founder.id === razorpay.id));
});
