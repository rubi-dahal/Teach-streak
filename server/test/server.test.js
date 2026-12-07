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
