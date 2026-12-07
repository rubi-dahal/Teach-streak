// GET/POST /api/topics -> { date, candidates[3], engine, fallbackReason? }
import { Router } from 'express';
import { engineStatus } from '../services/engines.js';
import { getBankTopics } from '../services/topicBank.js';
import { getGoogleTopics } from '../services/googleSearch.js';
import { getClaudeTopics } from '../services/claudeSearch.js';
import { describeError } from '../services/claudeClient.js';
import { getCached, setCached } from '../lib/cache.js';

const router = Router();

const ENGINES = {
  google: { name: 'google-search', run: getGoogleTopics },
  claude: { name: 'claude-web-search', run: getClaudeTopics },
  bank: { name: 'topic-bank', run: async (args) => getBankTopics(args) },
};

function readParams(req) {
  const src = { ...req.query, ...(req.body || {}) };
  let done = src.done ?? src.exclude ?? [];
  if (typeof done === 'string') done = done.split('|');
  return {
    challengeId: String(src.challengeId || 'default').slice(0, 64),
    field: String(src.field || 'Software Engineering').slice(0, 80),
    level: ['beginner', 'intermediate', 'advanced'].includes(src.level) ? src.level : 'beginner',
    engine: String(src.engine || process.env.TOPIC_ENGINE || 'bank'),
    date: /^\d{4}-\d{2}-\d{2}$/.test(src.date) ? src.date : new Date().toISOString().slice(0, 10),
    refresh: src.refresh === true || src.refresh === '1' || src.refresh === 'true',
    done: Array.isArray(done) ? done.map(String).slice(0, 500) : [],
  };
}

async function handle(req, res) {
  const p = readParams(req);
  const status = engineStatus();
  const wanted = ENGINES[p.engine] && status[p.engine] ? p.engine : 'bank';
  const cacheKey = `${p.date}|${p.challengeId}|${wanted}|${p.field}|${p.level}`;

  if (!p.refresh) {
    const hit = getCached(cacheKey);
    if (hit) return res.json({ ...hit, cached: true });
  }

  const args = { field: p.field, level: p.level, done: p.done, count: 3 };
  let result;
  try {
    const candidates = await ENGINES[wanted].run(args);
    result = { date: p.date, candidates, engine: ENGINES[wanted].name };
  } catch (err) {
    // Any failure -> offline bank, so the streak never waits on an API.
    const reason = describeError(err);
    console.warn(`[topics] ${wanted} failed, using topic bank: ${reason}`);
    result = { date: p.date, candidates: getBankTopics(args), engine: 'topic-bank', fallbackReason: reason };
  }
  if (p.engine !== wanted && p.engine !== 'bank') {
    result.fallbackReason = result.fallbackReason || `${p.engine} engine is not configured on the server`;
  }
  setCached(cacheKey, result, p.date);
  res.json(result);
}

router.get('/', handle);
router.post('/', handle);

export default router;
