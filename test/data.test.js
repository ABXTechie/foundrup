import './setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { founders, STARTUP_COUNT, getFounder } from '../server/lib/founders.js';
import { candidateEmails } from '../server/lib/emailFinder.js';

test('database has startups and founders with the fields the app needs', () => {
  assert.ok(STARTUP_COUNT >= 50);
  assert.ok(founders.length >= 100);
  const ids = new Set();
  for (const f of founders) {
    assert.ok(f.id && f.name && f.role, `founder basics: ${f.id}`);
    assert.ok(!ids.has(f.id), `duplicate id ${f.id}`);
    ids.add(f.id);
    assert.ok(Array.isArray(f.education) && Array.isArray(f.pastCompanies));
    const st = f.startup;
    assert.match(st.domain, /^[a-z0-9.-]+\.[a-z]{2,}$/i, `domain for ${f.id}`);
    assert.ok(st.city && st.sector && st.oneLiner && st.why, `startup fields for ${f.id}`);
    assert.ok(st.source, `source for ${f.id}`);
  }
  assert.equal(getFounder(founders[0].id), founders[0]);
});

test('email patterns are generated in priority order', () => {
  const c = candidateEmails('Harshil Mathur', 'razorpay.com');
  assert.deepEqual(c.slice(0, 3).map((x) => x.email), ['harshil@razorpay.com', 'harshil.mathur@razorpay.com', 'harshilmathur@razorpay.com']);
  assert.ok(c.every((x) => x.email.endsWith('@razorpay.com')));
});

test('single-name founders and accents are handled', () => {
  assert.deepEqual(candidateEmails('Madonna', 'x.com').map((x) => x.email), ['madonna@x.com']);
  assert.equal(candidateEmails("Ravi O'Neil", 'x.com')[1].email, 'ravi.oneil@x.com');
});
