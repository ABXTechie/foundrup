import './setup.js';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app, { processDue } from '../server/app.js';
import * as store from '../server/store.js';

let server;
let base;
const USER = 'test-user-1234';
const call = async (method, path, body, user = USER) => {
  const res = await fetch(`${base}/api${path}`, { method, headers: { 'content-type': 'application/json', ...(user ? { 'x-user-id': user } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json() };
};

before(async () => {
  store._resetMemory();
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const profile = { name: 'Asha Rao', email: 'asha@example.com', headline: 'CSE student at IIT Roorkee', education: [{ institute: 'IIT Roorkee' }], companies: [{ name: 'Zerodha', role: 'SDE Intern' }], skills: ['React', 'Go'], lookingFor: ['Engineering'], sectors: ['Fintech'], cities: ['Bengaluru'], highlights: ['Shipped a payments dashboard'] };

test('health reports offline-safe modes', async () => {
  const { status, data } = await call('GET', '/health', null, null);
  assert.equal(status, 200);
  assert.equal(data.db, 'memory');
  assert.equal(data.mail, 'json');
  assert.equal(data.ai, null);
});

test('requests without a user id are rejected', async () => {
  assert.equal((await call('GET', '/profile', null, null)).status, 400);
});

test('CV text is parsed into a profile', async () => {
  const res = await fetch(`${base}/api/profile/parse`, { method: 'POST', body: (() => { const f = new FormData(); f.append('text', 'Asha Rao\nasha@example.com\nIIT Roorkee B.Tech 2026\nReact, Python, Docker'); return f; })() });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.name, 'Asha Rao');
});

test('full flow: profile -> ranked people -> drafts -> send -> follow-up -> meeting -> thanks', async () => {
  assert.equal((await call('PUT', '/profile', profile)).status, 200);

  const { data: people } = await call('GET', '/matches');
  assert.ok(people.length > 100);
  assert.ok(people[0].score >= people.at(-1).score);
  assert.ok(people[0].reasons.length > 0, 'top match explains itself');
  const [a, b, c] = people;

  // drafting before sending a first email: follow-up is refused
  assert.equal((await call('POST', `/founders/${a.id}/draft`, { kind: 'followup' })).status, 400);

  for (const p of [a, b, c]) {
    const { status, data } = await call('POST', `/founders/${p.id}/draft`, { tone: 'direct' });
    assert.equal(status, 200);
    assert.ok(data.subject && data.body.includes(p.name.split(' ')[0]));
  }
  let { data: rows } = await call('GET', '/outreach');
  assert.equal(rows.length, 3);
  assert.ok(rows.every((r) => r.status === 'draft'));

  // edit + send now
  const edited = 'Hi there,\n\nEdited by me.\n\nAsha';
  assert.equal((await call('PUT', `/outreach/${a.id}`, { body: edited })).data.body, edited);
  const sent = await call('POST', `/outreach/${a.id}/send`, { subject: 'Hello', body: edited });
  assert.equal(sent.status, 200);
  assert.equal(sent.data.status, 'sent');
  assert.equal(sent.data.thread.length, 1);
  assert.equal(sent.data.delivery.kind, 'json');

  // follow-up builds on the sent email
  const fu = await call('POST', `/founders/${a.id}/draft`, { kind: 'followup' });
  assert.equal(fu.status, 200);
  assert.equal(fu.data.subject, 'Re: Hello');

  // meeting + thank-you
  const meetingAt = new Date(Date.now() + 864e5).toISOString();
  const m = await call('PUT', `/outreach/${a.id}`, { meetingAt, notes: 'Coffee chat' });
  assert.equal(m.data.status, 'meeting');
  assert.equal(new Date(m.data.meetingAt).toISOString(), meetingAt);
  const ty = await call('POST', `/founders/${a.id}/draft`, { kind: 'thanks' });
  assert.match(ty.data.subject, /Thank you/);

  // discard a draft
  assert.equal((await call('DELETE', `/outreach/${c.id}`)).status, 200);
  assert.equal((await call('DELETE', `/outreach/${a.id}`)).status, 400, 'sent emails cannot be discarded');
  ({ data: rows } = await call('GET', '/outreach'));
  assert.equal(rows.length, 2);
});

test('schedule -> unschedule -> reschedule -> scheduler sends when due', async () => {
  const { data: people } = await call('GET', '/matches');
  const ids = people.slice(5, 8).map((p) => p.id);
  for (const id of ids) await call('POST', `/founders/${id}/draft`, {});

  const bad = await call('POST', '/outreach/schedule', { founderIds: ids, days: [] });
  assert.equal(bad.status, 400);
  const noDraft = await call('POST', '/outreach/schedule', { founderIds: [people.at(-1).id] });
  assert.equal(noDraft.status, 400);

  const all = [0, 1, 2, 3, 4, 5, 6];
  const ok = await call('POST', '/outreach/schedule', { founderIds: ids, days: all, start: '00:00', end: '23:59', tzOffset: 0, perDay: 50 });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.scheduled, 3);
  assert.ok(ok.data.rows.every((r) => r.status === 'scheduled' && new Date(r.scheduledAt) > new Date()));

  // a scheduled email cannot be redrafted
  assert.equal((await call('POST', `/founders/${ids[0]}/draft`, {})).status, 409);
  const un = await call('POST', `/outreach/${ids[0]}/unschedule`);
  assert.equal(un.data.status, 'draft');
  assert.equal(un.data.scheduledAt, null);

  // nothing is due yet
  assert.equal((await processDue(new Date())).sent, 0);
  // two days later, the two remaining scheduled emails go out exactly once
  const later = new Date(Date.now() + 2 * 864e5);
  const [r1, r2] = await Promise.all([processDue(later), processDue(later)]);
  assert.equal(r1.sent, 2);
  assert.equal(r2.sent, 2, 'concurrent calls share one run');
  assert.equal((await processDue(later)).sent, 0, 'never sends twice');
  const { data: rows } = await call('GET', '/outreach');
  const byId = Object.fromEntries(rows.map((r) => [r.founderId, r]));
  assert.equal(byId[ids[1]].status, 'sent');
  assert.equal(byId[ids[2]].thread.length, 1);
  assert.equal(byId[ids[0]].status, 'draft');
});

test('invalid inputs are rejected', async () => {
  assert.equal((await call('GET', '/founders/nobody')).status, 404);
  assert.equal((await call('PUT', '/outreach/nobody', {})).status, 404);
  const { data: people } = await call('GET', '/matches');
  assert.equal((await call('PUT', `/outreach/${people[0].id}`, { status: 'bogus' })).status, 400);
  assert.equal((await call('PUT', `/outreach/${people[0].id}`, { status: 'scheduled' })).status, 400);
  assert.equal((await call('PUT', `/outreach/${people[0].id}`, { meetingAt: 'not-a-date' })).status, 400);
  assert.equal((await call('POST', `/outreach/${people[0].id}/send`, { subject: '', body: '' })).status, 400);
  assert.equal((await call('POST', `/founders/${people[0].id}/draft`, { kind: 'poem' })).status, 400);
});
