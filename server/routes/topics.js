// GET/POST /api/topics -> { date, candidates[3], engine, note?, fallbackReason? }
//   note           : informational (e.g. "Claude has no API key, so these come from Wikipedia")
//   fallbackReason : an engine failed and the offline bank was used instead
import { Router } from 'express';
import { engineStatus } from '../services/engines.js';
import { getBankTopics } from '../services/topicBank.js';
import { getGoogleTopics } from '../services/googleSearch.js';
import { getClaudeTopics } from '../services/claudeSearch.js';
import { getWikipediaTopics, wikipediaSuits } from '../services/wikipediaSearch.js';
import { describeError } from '../services/claudeClient.js';
import { getCached, setCached } from '../lib/cache.js';

const router = Router();

const ENGINES = {
  claude: { name: 'claude-web-search', label: 'Claude', run: getClaudeTopics },
  google: { name: 'google-search', label: 'Google', run: getGoogleTopics },
  wikipedia: { name: 'wikipedia-search', label: 'Wikipedia', run: getWikipediaTopics },
  bank: { name: 'topic-bank', label: 'the topic bank', run: async (args) => getBankTopics(args) },
};

function readParams(req) {
  const src = { ...req.query, ...(req.body || {}) };
  let done = src.done ?? src.exclude ?? [];
  if (typeof done === 'string') done = done.split('|');
  return {
    challengeId: String(src.challengeId || 'default').slice(0, 64),
    field: String(src.field || 'Software Engineering').slice(0, 80),
    level: ['beginner', 'intermediate', 'advanced'].includes(src.level) ? src.level : 'beginner',
    engine: String(src.engine || process.env.TOPIC_ENGINE || 'wikipedia'),
    date: /^\d{4}-\d{2}-\d{2}$/.test(src.date) ? src.date : new Date().toISOString().slice(0, 10),
    refresh: src.refresh === true || src.refresh === '1' || src.refresh === 'true',
    done: Array.isArray(done) ? done.map(String).slice(0, 500) : [],
  };
}

/** Pick the engine to run and an explanatory note if it differs from the one asked for. */
export function chooseEngine(requested, field, status = engineStatus()) {
  const freeWeb = wikipediaSuits(field) ? 'wikipedia' : 'bank';
  if (requested === 'bank') return { engine: 'bank' };
  if (requested === 'wikipedia') {
    return freeWeb === 'wikipedia'
      ? { engine: 'wikipedia' }
      : { engine: 'bank', note: 'Speaking practice topics come from the built-in prompt list.' };
  }
  if (ENGINES[requested] && status[requested]) return { engine: requested };
  const label = ENGINES[requested]?.label || requested;
  const key = requested === 'google' ? 'a Google API key and CX' : 'an Anthropic API key';
  return {
    engine: freeWeb,
    note: `${label} isn't set up on the server yet (it needs ${key}), so today's topics come from ${ENGINES[freeWeb].label}.`,
  };
}

async function handle(req, res) {
  const p = readParams(req);
  const { engine, note } = chooseEngine(p.engine, p.field);
  const cacheKey = `${p.date}|${p.challengeId}|${engine}|${p.field}|${p.level}`;

  if (!p.refresh) {
    const hit = getCached(cacheKey);
    if (hit) return res.json({ ...hit, cached: true });
  }

  const args = { field: p.field, level: p.level, done: p.done, count: 3, date: p.date };
  let result;
  try {
    const candidates = await ENGINES[engine].run(args);
    result = { date: p.date, candidates, engine: ENGINES[engine].name, ...(note ? { note } : {}) };
  } catch (err) {
    // Any failure -> offline bank, so the streak never waits on an API.
    const reason = describeError(err);
    console.warn(`[topics] ${engine} failed, using topic bank: ${reason}`);
    result = { date: p.date, candidates: getBankTopics(args), engine: 'topic-bank', fallbackReason: `${ENGINES[engine].label} failed: ${reason}` };
  }
  // Don't cache failures, so the next request tries the engine again.
  if (!result.fallbackReason) setCached(cacheKey, result, p.date);
  res.json(result);
}

router.get('/', handle);
router.post('/', handle);

export default router;
