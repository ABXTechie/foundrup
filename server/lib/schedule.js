// Spreads a batch of emails over the user's preferred sending days and time window,
// like a human would send them (not 60 emails in the same second).
// Pure function: no I/O, so it is easy to test.
//
// tzOffset uses the browser's Date#getTimezoneOffset() convention: minutes to ADD to local
// time to get UTC (IST is -330).

const DAY_MS = 864e5;
export const toMinutes = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  if (!m || +m[1] > 23 || +m[2] > 59) throw new Error(`Invalid time "${hhmm}", use HH:MM`);
  return +m[1] * 60 + +m[2];
};

export function planSchedule(ids, { days = [1, 2, 3, 4, 5], start = '10:00', end = '14:00', tzOffset = -330, perDay = 20, now = new Date(), horizonDays = 28, leadMinutes = 5 } = {}) {
  if (!Array.isArray(ids) || ids.length === 0) return [];
  const daySet = new Set(days.map(Number).filter((d) => d >= 0 && d <= 6));
  if (daySet.size === 0) throw new Error('Pick at least one sending day.');
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (e <= s) throw new Error('The end time must be after the start time.');
  perDay = Math.max(1, Math.min(200, Math.floor(perDay)));

  const offMs = tzOffset * 60000;
  const nowMs = new Date(now).getTime();
  const earliest = nowMs + leadMinutes * 60000;
  // midnight of "today" in the user's local time, expressed as a UTC-based timestamp of local wall time
  const localNow = nowMs - offMs;
  const localMidnight = Math.floor(localNow / DAY_MS) * DAY_MS;

  const out = [];
  let i = 0;
  for (let d = 0; d < horizonDays && i < ids.length; d++) {
    const dayStart = localMidnight + d * DAY_MS;
    if (!daySet.has(new Date(dayStart).getUTCDay())) continue;
    const k = Math.min(perDay, ids.length - i);
    const spacing = (e - s) / k;
    for (let j = 0; j < k; j++) {
      const at = dayStart + (s + spacing * j) * 60000 + offMs; // back to real UTC
      if (at < earliest) continue; // slot already passed today
      out.push({ founderId: ids[i++], at: new Date(Math.round(at / 60000) * 60000) });
      if (i >= ids.length) break;
    }
  }
  if (i < ids.length) throw new Error(`Only ${i} of ${ids.length} emails fit in the next ${horizonDays} days. Add days or raise the daily limit.`);
  return out;
}
