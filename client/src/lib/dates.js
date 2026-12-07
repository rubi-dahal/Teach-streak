// Date helpers. Days are stored as local calendar keys "YYYY-MM-DD" so a streak
// follows the user's own midnight, not UTC. Math on keys uses UTC so DST never
// makes a day 23 or 25 hours long.

const pad = (n) => String(n).padStart(2, '0');

/** Local calendar day for a Date (defaults to now). */
export function toDateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const todayKey = () => toDateKey(new Date());

function keyToUTC(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Whole days from a to b (b - a). daysBetween('2026-01-01','2026-01-02') === 1 */
export function daysBetween(a, b) {
  return Math.round((keyToUTC(b) - keyToUTC(a)) / 86400000);
}

export function addDays(key, n) {
  const d = new Date(keyToUTC(key) + n * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Monday of the week containing `key`, as a key. Weeks run Monday to Sunday. */
export function weekStart(key) {
  const day = new Date(keyToUTC(key)).getUTCDay(); // 0 = Sunday
  const offset = (day + 6) % 7;
  return addDays(key, -offset);
}

export function formatDate(key, opts = { weekday: 'short', month: 'short', day: 'numeric' }) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, opts);
}

export function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${pad(m)}:${pad(s)}`;
}
