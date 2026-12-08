import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getBankTopics, bankSize } from '../services/topicBank.js';
import { analyzeLocally, countFillers } from '../services/localFeedback.js';
import { titleToTopic } from '../services/googleSearch.js';
import { filterDone } from '../services/engines.js';
import { extractJson } from '../services/claudeClient.js';

test('topic bank has 200+ topics', () => {
  assert.ok(bankSize() >= 200);
});

test('topic bank returns 3 candidates and skips done topics', () => {
  const first = getBankTopics({ field: 'Software Engineering', level: 'beginner' });
  assert.equal(first.length, 3);
  const next = getBankTopics({ field: 'Software Engineering', level: 'beginner', done: first.map((c) => c.title) });
  assert.equal(next.length, 3);
  for (const c of next) assert.ok(!first.some((f) => f.title === c.title));
  assert.ok(next[0].sources.length >= 1);
});

test('topic bank picks list by field', () => {
  const english = getBankTopics({ field: 'English Speaking' });
  assert.match(english[0].title, /yourself/i);
});

test('filterDone ignores case and punctuation', () => {
  const out = filterDone([{ title: 'How HTTP Caching Works!' }, { title: 'CORS' }], ['how http caching works']);
  assert.deepEqual(out.map((c) => c.title), ['CORS']);
});

test('google titles are cleaned', () => {
  assert.equal(titleToTopic('HTTP caching - HTTP | MDN'), 'HTTP caching - HTTP');
  assert.equal(titleToTopic('Binary Search - GeeksforGeeks'), 'Binary Search');
});

test('local feedback counts fillers and pace', () => {
  assert.equal(countFillers('um so like I mean um it works').total, 4);
  const r = analyzeLocally({ transcript: 'Why does this matter? First, caching. For example a CDN. To recap, cache.', durationSeconds: 60 });
  assert.equal(r.structureScore, 4);
  assert.equal(r.tips.length, 3);
});

test('extractJson handles fenced and bare JSON', () => {
  assert.deepEqual(extractJson('Here:\n```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(extractJson('text {"b":[1,2]} more'), { b: [1, 2] });
});

import { chooseEngine } from '../routes/topics.js';
import { isGoodTitle, wikipediaSuits } from '../services/wikipediaSearch.js';

test('engine choice: configured engine is used as asked', () => {
  const status = { claude: true, google: false, wikipedia: true, bank: true };
  assert.deepEqual(chooseEngine('claude', 'Software Engineering', status), { engine: 'claude' });
});

test('engine choice: missing key falls back to Wikipedia with a friendly note', () => {
  const status = { claude: false, google: false, wikipedia: true, bank: true };
  const r = chooseEngine('claude', 'Software Engineering', status);
  assert.equal(r.engine, 'wikipedia');
  assert.match(r.note, /Anthropic API key/);
});

test('engine choice: speaking challenges use the prompt bank', () => {
  const status = { claude: false, google: false, wikipedia: true, bank: true };
  assert.equal(chooseEngine('claude', 'English Speaking', status).engine, 'bank');
  assert.equal(chooseEngine('wikipedia', 'Public speaking', status).engine, 'bank');
  assert.equal(wikipediaSuits('Business'), true);
});

test('wikipedia titles: skip organisations, lists and the field itself', () => {
  assert.equal(isGoodTitle('Software architecture', 'Software Engineering'), true);
  assert.equal(isGoodTitle('Software engineering', 'Software Engineering'), false);
  assert.equal(isGoodTitle('Software Engineering Institute', 'Software Engineering'), false);
  assert.equal(isGoodTitle('History of software engineering', 'Software Engineering'), false);
  assert.equal(isGoodTitle('List of programming languages', 'Software Engineering'), false);
  assert.equal(isGoodTitle('Engineering', 'Software Engineering'), false);
});
