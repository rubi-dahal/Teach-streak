// Shows today's topic. Fetches 3 candidates once per day (cached for offline use),
// auto-picks the first so the streak never waits, and lets the user switch,
// "Surprise me", or add their own topic.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { fetchTopics, localBankTopics } from '../lib/api.js';
import { SourceLinks, Notice } from './ui.jsx';

const ENGINE_LABEL = {
  'claude-web-search': 'Claude web search',
  'google-search': 'Google search',
  'wikipedia-search': 'Wikipedia (free web search)',
  'topic-bank': 'offline topic bank',
  'browser-bank': 'offline topic bank (server not reachable)',
  custom: 'your topic list',
};

export default function TopicPicker({ challenge, entry, today, locked }) {
  const { state, setTopic, cacheTopics } = useStore();
  const cache = state.topicCache[challenge.id];
  const candidates = cache?.date === today ? cache.candidates : null;
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [own, setOwn] = useState('');
  const inflight = useRef(false);

  const done = state.topicLog.filter((t) => t.challengeId === challenge.id && t.date !== today).map((t) => t.title);

  const load = useCallback(
    async (refresh = false) => {
      if (inflight.current) return;
      inflight.current = true;
      setLoading(true);
      setError('');
      let payload;
      try {
        if (challenge.topicMode === 'custom') {
          const mine = challenge.customTopics.filter((t) => !t.done && !done.includes(t.title));
          const list = mine.length
            ? mine.slice(0, 3).map((t) => ({ title: t.title, why: 'From your own topic list.', level: challenge.level, sources: [] }))
            : localBankTopics({ field: challenge.field, level: challenge.level, done });
          payload = { date: today, candidates: list, engine: mine.length ? 'custom' : 'topic-bank', note: mine.length ? '' : 'Your custom list is empty, so these come from the topic bank.' };
        } else {
          const engine = challenge.topicMode === 'bank' ? 'bank' : state.settings.apiMode;
          try {
            payload = await fetchTopics(state.settings.serverUrl, {
              challengeId: challenge.id, field: challenge.field, level: challenge.level, engine, date: today, done, refresh,
            });
          } catch (e) {
            payload = { date: today, candidates: localBankTopics({ field: challenge.field, level: challenge.level, done }), engine: 'browser-bank', fallbackReason: e.message };
          }
        }
        cacheTopics(challenge.id, payload);
        return payload;
      } catch (e) {
        setError(e.message);
        return null;
      } finally {
        inflight.current = false;
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [challenge.id, challenge.topicMode, challenge.field, challenge.level, challenge.customTopics, state.settings.apiMode, state.settings.serverUrl, today, done.join('|')],
  );

  // Each morning: fetch candidates once (then they are cached for the day)...
  useEffect(() => {
    if (!candidates && !entry?.topic) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge.id, today]);

  // ...and auto-pick the first one if nothing is chosen, so the streak never waits.
  useEffect(() => {
    if (candidates?.length && !entry?.topic) {
      const c = candidates[0];
      setTopic(challenge.id, today, c.title, c.sources, { topicWhy: c.why, topicEngine: cache.engine, autoPicked: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidates, entry?.topic, challenge.id, today]);

  const pick = (c, engine = cache?.engine) => {
    setTopic(challenge.id, today, c.title, c.sources || [], { topicWhy: c.why, topicEngine: engine, autoPicked: false });
    setOpen(false);
  };

  const surprise = () => {
    const list = candidates || [];
    if (list.length) pick(list[Math.floor(Math.random() * list.length)]);
  };

  const addOwn = (e) => {
    e.preventDefault();
    const title = own.trim();
    if (!title) return;
    pick({ title, why: 'Your own topic.', sources: [] }, 'custom');
    setOwn('');
  };

  return (
    <section className="card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="muted text-xs font-semibold uppercase tracking-wide">Today's topic</p>
          {entry?.topic ? (
            <h2 className="mt-1 text-xl font-bold leading-snug">{entry.topic}</h2>
          ) : (
            <h2 className="mt-1 text-xl font-bold text-mist-400">{loading ? 'Finding a topic…' : 'No topic yet'}</h2>
          )}
          {entry?.topicWhy && <p className="muted mt-1 text-sm">{entry.topicWhy}</p>}
        </div>
        {!locked && (
          <button className="btn-secondary shrink-0 px-3" onClick={() => {
              setOpen((o) => !o);
              if (!candidates && !loading) load();
            }}>
            {open ? 'Close' : 'Change topic'}
          </button>
        )}
      </div>
      <SourceLinks sources={entry?.sources} />
      {entry?.topicEngine && (
        <p className="muted mt-2 text-xs">
          Source: {ENGINE_LABEL[entry.topicEngine] || entry.topicEngine}
          {entry.autoPicked ? ' · picked for you automatically' : ''}
        </p>
      )}

      {open && (
        <div className="mt-4 space-y-3 border-t border-mist-200 pt-4 dark:border-mist-800">
          {cache?.note && cache?.date === today && <Notice tone="info">{cache.note}</Notice>}
          {cache?.fallbackReason && cache?.date === today && (
            <Notice tone="warn">Using the offline topic bank for now. {cache.fallbackReason}</Notice>
          )}
          {error && <Notice tone="error">{error}</Notice>}
          {loading && <p className="muted text-sm">Searching for fresh topics… (web search can take up to a minute)</p>}
          {(candidates || []).map((c) => (
            <div key={c.title} className={`rounded-2xl border-2 p-4 transition ${entry?.topic === c.title ? 'border-lavender-300 bg-lavender-100 font-semibold text-lavender-900 dark:border-lavender-500/60 dark:bg-lavender-400/15 dark:text-lavender-100' : 'border-mist-200 dark:border-mist-800'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold">{c.title}</h3>
                  <p className="muted text-sm">{c.why}</p>
                  {c.level && <span className="muted text-xs">{c.level}</span>}
                </div>
                <button className="btn-primary shrink-0 px-3" onClick={() => pick(c)} disabled={entry?.topic === c.title}>
                  {entry?.topic === c.title ? 'Picked' : 'Pick'}
                </button>
              </div>
              <SourceLinks sources={c.sources} />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button className="btn-secondary" onClick={surprise} disabled={!candidates?.length}>Surprise me</button>
            <button className="btn-ghost" onClick={() => load(true)} disabled={loading}>New suggestions</button>
          </div>
          <form onSubmit={addOwn} className="flex gap-2">
            <input className="input" placeholder="Add my own topic…" value={own} onChange={(e) => setOwn(e.target.value)} maxLength={120} />
            <button className="btn-primary shrink-0" type="submit">Use</button>
          </form>
        </div>
      )}
    </section>
  );
}
