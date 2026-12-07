// Offline topic bank (Option D). Always available, no keys needed.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { filterDone, normTitle } from './engines.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const bank = JSON.parse(readFileSync(path.join(here, '..', 'data', 'topicBank.json'), 'utf8'));

/** Pick the topic list that best matches a field ("English Speaking" -> english). */
export function bankForField(field = '') {
  const f = field.toLowerCase();
  if (/english|speak|language|communicat/.test(f)) return bank.english;
  if (/business|market|financ|startup|manag|product/.test(f)) return bank.business;
  if (/data|machine|ai|ml|analytic/.test(f)) return [...bank.data, ...bank.software];
  return bank.software;
}

/**
 * Return up to `count` candidates in roadmap order, skipping done topics.
 * Level filters softly: matching level first, then anything else.
 */
export function getBankTopics({ field, level = 'beginner', done = [], count = 3 }) {
  const list = bankForField(field);
  const remaining = filterDone(list, done);
  const pool = remaining.length ? remaining : list; // everything done: start the cycle again
  const sameLevel = pool.filter((t) => t.level === level);
  const ordered = [...sameLevel, ...pool.filter((t) => t.level !== level)];
  return ordered.slice(0, count).map(toCandidate);
}

function toCandidate(t) {
  const q = encodeURIComponent(t.title);
  return {
    title: t.title,
    why: t.why,
    level: t.level,
    sources: [
      { title: `Wikipedia search: ${t.title}`, url: `https://en.wikipedia.org/w/index.php?search=${q}` },
      { title: `Google: ${t.title}`, url: `https://www.google.com/search?q=${q}` },
    ],
  };
}

export const bankSize = () =>
  Object.values(bank).reduce((n, list) => n + list.length, 0);

export { normTitle };
