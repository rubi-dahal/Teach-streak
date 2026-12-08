// Free web engine: Wikipedia's public search API. No key needed.
// Finds concept articles for the challenge field, rotating the query daily so
// topics stay fresh, and links each topic to its article. Each article's short
// description is used to skip companies, people, degrees and other non-topics.
import { cleanText, filterDone, normTitle } from './engines.js';

const API = 'https://en.wikipedia.org/w/api.php';
// Wikimedia asks API clients to identify themselves with a descriptive User-Agent.
const UA = 'TeachStreak/1.0 (daily learning topic suggestions)';

const ANGLES = ['concept', 'technique', 'principle', 'method', 'strategy', 'model', 'process', 'theory'];

// Titles that make poor teaching topics.
const SKIP_TITLE = /\b(institute|university|college|school|union|society|association|foundation|journal|magazine|award|prize|conference|bachelor|master of|phd|doctor of|mba|degree|certification|history of|timeline of|outline of|list of|index of|glossary|company|inc\.?|ltd|movement|\(film\)|\(band\)|\(album\)|\(test\)|\(disambiguation\))\b/i;
// Short descriptions that mark an article as an organisation, product line, person, etc.
const SKIP_DESC = /\b(company|corporation|provider|organi[sz]ation|foundation|non-?profit|agency|university|college|school|degree|academic|journal|magazine|award|conference|discontinued|defunct|person|born|politician|businessman|businesswoman|actor|singer|film|album|band|song|novel|book|essays|series of|video game|television|website|brand|timeline|disambiguation|explosion)\b/i;

/** Speaking/language challenges get better prompts from the built-in bank. */
export function wikipediaSuits(field = '') {
  return !/english|speak|language|communicat|pronunciation|grammar/i.test(field);
}

export function isGoodTitle(title, field, description = '') {
  const t = normTitle(title);
  const f = normTitle(field);
  if (!t || SKIP_TITLE.test(title) || SKIP_DESC.test(description)) return false;
  if (t === f || f.split(' ').includes(t)) return false; // the field itself, or one word of it
  if (/^\d/.test(title)) return false; // years, numbered events
  return title.length <= 70;
}

async function search(query, offset) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: `${query} -incategory:"Living people" -hastemplate:"Infobox person"`,
    gsrnamespace: '0',
    gsrlimit: '20',
    gsroffset: String(offset),
    prop: 'description|extracts|pageprops',
    exintro: '1',
    explaintext: '1',
    exsentences: '1',
    exlimit: 'max',
    ppprop: 'disambiguation',
    format: 'json',
    formatversion: '2',
  });
  const res = await fetch(`${API}?${params}`, {
    headers: { 'User-Agent': UA, 'Api-User-Agent': UA },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Wikipedia search failed (${res.status})`);
  const data = await res.json();
  if (data.error) throw new Error(`Wikipedia search error: ${data.error.info || data.error.code}`);
  return (data.query?.pages || [])
    .filter((p) => !p.pageprops?.disambiguation)
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
}

export async function getWikipediaTopics({ field, level = 'beginner', done = [], count = 3, date }) {
  const day = Math.floor(new Date(date || Date.now()).getTime() / 86400000);
  const candidates = [];

  // Try a few angles starting from today's, until there are enough new topics.
  for (let i = 0; i < 4 && candidates.length < count; i++) {
    const angle = ANGLES[(day + i) % ANGLES.length];
    const offset = ((day + i) * 3) % 12;
    const pages = await search(`${field} ${angle}`, offset);
    const fresh = pages
      .filter((p) => isGoodTitle(p.title, field, p.description))
      .map((p) => ({
        title: cleanText(p.title, 100),
        why: summarise(p, field),
        level,
        sources: [
          { title: `Wikipedia: ${p.title}`, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` },
          { title: `Google: ${p.title}`, url: `https://www.google.com/search?q=${encodeURIComponent(p.title)}` },
        ],
      }));
    candidates.push(...filterDone(fresh, [...done, ...candidates.map((c) => c.title)]));
  }

  if (!candidates.length) throw new Error('Wikipedia returned no new topics');
  return candidates.slice(0, count);
}

function summarise(page, field) {
  const extract = cleanText(page.extract, 400);
  if (extract.length > 40) return extract.length > 170 ? `${extract.slice(0, 170).replace(/\s+\S*$/, '')}…` : extract;
  const desc = cleanText(page.description, 120);
  return desc ? `${desc[0].toUpperCase()}${desc.slice(1)}.` : `A core idea in ${field}.`;
}
