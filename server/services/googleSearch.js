// Option A: Google Programmable Search (Custom Search JSON API).
// Search result titles become topic candidates; the result link is the source.
import { cleanText, filterDone, safeUrl } from './engines.js';

const ENDPOINT = 'https://www.googleapis.com/customsearch/v1';

// Common suffixes on page titles we strip to get a clean topic name.
const SUFFIX = /\s*[|\-–—:]\s*(MDN.*|Wikipedia|GeeksforGeeks|freeCodeCamp.*|W3Schools.*|Medium|DEV Community.*|Stack Overflow|YouTube|Coursera|Udemy|Tutorial|Guide|Docs?|Documentation|Blog)$/i;

export function titleToTopic(title) {
  let t = cleanText(title, 120);
  for (let i = 0; i < 3; i++) t = t.replace(SUFFIX, '');
  return t.replace(/\.{3}$/, '').trim();
}

export async function getGoogleTopics({ field, level = 'beginner', done = [], count = 3 }) {
  const key = process.env.GOOGLE_API_KEY;
  const cx = process.env.GOOGLE_CX;
  if (!key || !cx) throw new Error('Google engine not configured');

  // Rotate the query a little each day so results stay fresh.
  const angles = ['fundamentals explained', 'concepts tutorial', 'how it works', 'best practices', 'interview questions explained'];
  const day = Math.floor(Date.now() / 86400000);
  const q = `${field} ${level} ${angles[day % angles.length]}`;

  const url = `${ENDPOINT}?key=${encodeURIComponent(key)}&cx=${encodeURIComponent(cx)}&num=10&safe=active&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Google search failed (${res.status})`);
  const data = await res.json();

  const candidates = (data.items || [])
    .map((item) => {
      const link = safeUrl(item.link);
      const title = titleToTopic(item.title);
      if (!link || title.length < 6) return null;
      return {
        title,
        why: cleanText(item.snippet, 160) || `A popular ${field} resource right now.`,
        level,
        sources: [{ title: cleanText(item.displayLink || item.title, 80), url: link }],
      };
    })
    .filter(Boolean);

  const fresh = filterDone(candidates, done);
  if (!fresh.length) throw new Error('Google returned no new topics');
  return fresh.slice(0, count);
}
