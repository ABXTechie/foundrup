import './setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planSchedule, toMinutes } from '../server/lib/schedule.js';

const IST = -330;
// Monday 7 Dec 2026, 08:00 IST
const MON_8AM_IST = new Date('2026-12-07T02:30:00Z');
const ist = (d) => new Date(d.getTime() + 330 * 60000); // shift to read wall-clock IST via getUTC*

test('parses HH:MM and rejects bad input', () => {
  assert.equal(toMinutes('10:30'), 630);
  assert.throws(() => toMinutes('25:00'));
  assert.throws(() => toMinutes('ten'));
});

test('spreads emails inside the window on chosen days only', () => {
  const ids = Array.from({ length: 10 }, (_, i) => `f${i}`);
  const plan = planSchedule(ids, { days: [2, 4], start: '10:00', end: '14:00', tzOffset: IST, perDay: 4, now: MON_8AM_IST });
  assert.equal(plan.length, 10);
  assert.deepEqual(plan.map((p) => p.founderId), ids, 'order is kept');
  for (const { at } of plan) {
    const l = ist(at);
    assert.ok([2, 4].includes(l.getUTCDay()), 'Tue/Thu only');
    const m = l.getUTCHours() * 60 + l.getUTCMinutes();
    assert.ok(m >= 600 && m < 840, `inside 10:00-14:00, got ${m}`);
  }
  // 4 per day -> Tue, Thu, Tue(next week)
  const perDay = plan.reduce((acc, p) => ((acc[ist(p.at).toISOString().slice(0, 10)] ||= 0), acc[ist(p.at).toISOString().slice(0, 10)]++, acc), {});
  assert.deepEqual(Object.values(perDay), [4, 4, 2]);
  for (let i = 1; i < plan.length; i++) assert.ok(plan[i].at > plan[i - 1].at, 'times increase');
});

test('uses the rest of today when the window is still open', () => {
  const noon = new Date('2026-12-07T06:30:00Z'); // Mon 12:00 IST
  const plan = planSchedule(['a', 'b', 'c', 'd'], { days: [1], start: '10:00', end: '14:00', tzOffset: IST, perDay: 4, now: noon });
  const today = plan.filter((p) => ist(p.at).getUTCDate() === 7);
  assert.ok(today.length >= 1 && today.length < 4, 'only the slots after noon today');
  assert.ok(plan.every((p) => p.at > noon));
});

test('errors when nothing fits or input is invalid', () => {
  assert.throws(() => planSchedule(['a'], { days: [], now: MON_8AM_IST }), /at least one/);
  assert.throws(() => planSchedule(['a'], { start: '14:00', end: '10:00', now: MON_8AM_IST }), /after the start/);
  assert.throws(() => planSchedule(Array(50).fill('x'), { days: [1], perDay: 1, horizonDays: 14, now: MON_8AM_IST }), /fit/);
  assert.deepEqual(planSchedule([], {}), []);
});
