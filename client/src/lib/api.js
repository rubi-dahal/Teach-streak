// Calls to the TeachStreak backend. Keys never live in the browser.
import bank from '../data/topicBank.json';

const norm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

function base(serverUrl) {
  return (serverUrl || '').replace(/\/$/, '');
}

async function request(serverUrl, path, opts = {}) {
  const res = await fetch(`${base(serverUrl)}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    signal: opts.signal || AbortSignal.timeout(opts.timeout || 90000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);
  return data;
}

export function getHealth(serverUrl) {
  return request(serverUrl, '/api/health', { timeout: 5000 });
}

export function fetchTopics(serverUrl, { challengeId, field, level, engine, date, done, refresh }) {
  return request(serverUrl, '/api/topics', {
    method: 'POST',
    body: JSON.stringify({ challengeId, field, level, engine, date, done, refresh }),
  });
}

export function fetchFeedback(serverUrl, { transcript, durationSeconds, topic }) {
  return request(serverUrl, '/api/feedback', {
    method: 'POST',
    body: JSON.stringify({ transcript, durationSeconds, topic }),
  });
}

/** Offline fallback inside the browser: same rules as the server's topic bank. */
export function localBankTopics({ field = '', level = 'beginner', done = [], count = 3 }) {
  const f = field.toLowerCase();
  let list = bank.software;
  if (/english|speak|language|communicat/.test(f)) list = bank.english;
  else if (/business|market|financ|startup|manag|product/.test(f)) list = bank.business;
  else if (/data|machine|ai|ml|analytic/.test(f)) list = [...bank.data, ...bank.software];

  const doneSet = new Set(done.map(norm));
  const remaining = list.filter((t) => !doneSet.has(norm(t.title)));
  const pool = remaining.length ? remaining : list;
  const ordered = [...pool.filter((t) => t.level === level), ...pool.filter((t) => t.level !== level)];
  return ordered.slice(0, count).map((t) => ({
    title: t.title,
    why: t.why,
    level: t.level,
    sources: [
      { title: `Wikipedia search: ${t.title}`, url: `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(t.title)}` },
      { title: `Google: ${t.title}`, url: `https://www.google.com/search?q=${encodeURIComponent(t.title)}` },
    ],
  }));
}

export const isSameTopic = (a, b) => norm(a) === norm(b);
