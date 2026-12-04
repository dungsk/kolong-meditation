// Pure logic. No DOM, no storage, no network: everything here is checked by tests/core.test.mjs.

/* ---------- dates: 'YYYY-MM-DD' strings in local time ---------- */
export const WD = '일월화수목금토';
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => ymd(new Date());
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const weekStart = s => { const d = parse(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); }; // Monday
export const monthDay = s => { const d = parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
export const dateLabel = s => `${monthDay(s)} ${WD[parse(s).getDay()]}요일`;
export const shortDate = s => `${monthDay(s)} (${WD[parse(s).getDay()]})`;
export const longDate = s => { const d = parse(s); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };

// consecutive days where has(day) is true, ending today (or yesterday if today is not done yet)
export function streak(has, t) {
  const doneToday = has(t);
  let d = doneToday ? t : addDays(t, -1), n = 0;
  while (has(d)) { n++; d = addDays(d, -1); }
  return { n, doneToday };
}

/* ---------- breathing ---------- */
// a pattern is a loop of [label, seconds, kind]; kind: 'in' grows, 'out' shrinks, 'hold' stays
export const PATTERNS = {
  calm: { name: '편안하게', steps: [['들이쉬고', 4, 'in'], ['내쉬고', 6, 'out']] },
  box: { name: '네모 호흡', steps: [['들이쉬고', 4, 'in'], ['멈추고', 4, 'hold'], ['내쉬고', 4, 'out'], ['멈추고', 4, 'hold']] },
  sleep: { name: '4-7-8', steps: [['들이쉬고', 4, 'in'], ['멈추고', 7, 'hold'], ['내쉬고', 8, 'out']] },
};
// where the breath is at t seconds: the step, seconds left in it, and size 0 (empty) .. 1 (full)
export function breathAt(steps, t) {
  const cycle = steps.reduce((s, x) => s + x[1], 0);
  let r = ((t % cycle) + cycle) % cycle, size = 0;
  for (const [label, sec, kind] of steps) {
    if (r < sec) {
      const f = r / sec;
      size = kind === 'in' ? f : kind === 'out' ? 1 - f : size;
      return { label, left: Math.ceil(sec - r), size };
    }
    r -= sec;
    size = kind === 'in' ? 1 : kind === 'out' ? 0 : size;
  }
  return { label: steps[0][0], left: steps[0][1], size: 0 };
}
export const clock = sec => { sec = Math.max(0, Math.ceil(sec)); return `${Math.floor(sec / 60)}:${pad(sec % 60)}`; };

/* ---------- log ---------- */
export const minutes = sec => Math.floor(sec / 60);
// bones for the meadow: 5 a minute, at most 100 a day. prevSec = seconds already logged today.
export const boneGain = (prevSec, sec) => Math.min(100, 5 * minutes(prevSec + sec)) - Math.min(100, 5 * minutes(prevSec));
export function stats(sessions, t) {
  const ws = weekStart(t), sum = f => minutes(sessions.filter(f).reduce((s, x) => s + x.sec, 0));
  const days = new Set(sessions.map(s => s.date));
  return {
    today: sum(s => s.date === t), week: sum(s => s.date >= ws && s.date <= t), total: sum(() => true),
    ...streak(d => days.has(d), t),
  };
}
/* ---------- sync: a collection is split into Drive files by fileOf(key, value) ---------- */
export function itemsOfFile(map, f, fileOf) { const o = {}; for (const k in map) if (fileOf(k, map[k]) === f) o[k] = map[k]; return o; }
// Last writer wins per item (a deletion is an item too: {deleted, updated}).
// Mutates map. changed: local data took something from remote. push: remote lacks something newer we have.
export function mergeFile(map, f, remote, fileOf) {
  let changed = false, push = false;
  for (const k in remote) {
    const r = remote[k], l = map[k];
    if (!r || typeof r.updated !== 'number') continue;
    if (!l || r.updated > l.updated) { map[k] = r; changed = true; }
    else if (l.updated > r.updated) push = true;
  }
  for (const k in map) if (fileOf(k, map[k]) === f && !(k in remote)) push = true;
  return { changed, push };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
