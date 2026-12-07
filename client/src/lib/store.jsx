// App-wide state: one React context backed by localStorage.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadState, saveState, normalizeState, defaultState, newChallenge, uid, clearState } from './storage.js';
import { computeStreak } from './streak.js';
import { todayKey } from './dates.js';
import { deleteVideosForChallenge, clearVideos } from './videoStore.js';

const StoreContext = createContext(null);

/** Streak stats for a challenge, derived from its completed entries. */
export function statsFor(state, challengeId, today = todayKey()) {
  const dates = state.entries.filter((e) => e.challengeId === challengeId && e.completed).map((e) => e.date);
  return computeStreak(dates, today);
}

/** Copy derived streak numbers onto the challenge record (matches the data model). */
function withStats(state, challengeId) {
  const s = statsFor(state, challengeId);
  return {
    ...state,
    challenges: state.challenges.map((c) =>
      c.id === challengeId
        ? { ...c, currentStreak: s.currentStreak, bestStreak: s.bestStreak, totalDays: s.totalDays, freezesUsedThisWeek: s.freezesUsedThisWeek }
        : c,
    ),
  };
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(() => {
    const s = loadState();
    // refresh stored streak numbers in case days passed while the app was closed
    return s.challenges.reduce((acc, c) => withStats(acc, c.id), s);
  });
  const [today, setToday] = useState(todayKey());

  useEffect(() => saveState(state), [state]);

  // Notice midnight while the app is open.
  useEffect(() => {
    const t = setInterval(() => {
      const k = todayKey();
      setToday((prev) => (prev === k ? prev : k));
    }, 30000);
    return () => clearInterval(t);
  }, []);

  const update = useCallback((fn) => setState((s) => fn(s)), []);

  const actions = useMemo(
    () => ({
      /** Merge a patch into the day entry (created if missing). */
      updateEntry(challengeId, date, patch) {
        update((s) => {
          const existing = s.entries.find((e) => e.challengeId === challengeId && e.date === date);
          const entries = existing
            ? s.entries.map((e) => (e === existing ? { ...e, ...patch } : e))
            : [...s.entries, { id: uid(), challengeId, date, sources: [], completed: false, ...patch }];
          return { ...s, entries };
        });
      },

      /** Set today's topic and log it so it is not suggested again. */
      setTopic(challengeId, date, topic, sources = [], extra = {}) {
        update((s) => {
          const existing = s.entries.find((e) => e.challengeId === challengeId && e.date === date);
          const patch = { topic, sources, ...extra };
          const entries = existing
            ? s.entries.map((e) => (e === existing ? { ...e, ...patch } : e))
            : [...s.entries, { id: uid(), challengeId, date, completed: false, ...patch }];
          const topicLog = [
            ...s.topicLog.filter((t) => !(t.challengeId === challengeId && t.date === date)),
            { challengeId, title: topic, date },
          ];
          return { ...s, entries, topicLog };
        });
      },

      cacheTopics(challengeId, payload) {
        update((s) => ({ ...s, topicCache: { ...s.topicCache, [challengeId]: payload } }));
      },

      /** Mark the day done and recompute the streak. */
      completeDay(challengeId, date, patch = {}) {
        update((s) => {
          const existing = s.entries.find((e) => e.challengeId === challengeId && e.date === date);
          const done = { ...patch, completed: true, completedAt: new Date().toISOString() };
          const entries = existing
            ? s.entries.map((e) => (e === existing ? { ...e, ...done } : e))
            : [...s.entries, { id: uid(), challengeId, date, sources: [], ...done }];
          // mark custom topic as done
          const topic = existing?.topic || patch.topic;
          const challenges = s.challenges.map((c) =>
            c.id === challengeId
              ? { ...c, customTopics: c.customTopics.map((t) => (t.title === topic ? { ...t, done: true } : t)) }
              : c,
          );
          return withStats({ ...s, entries, challenges }, challengeId);
        });
      },

      createChallenge(fields) {
        const c = newChallenge(fields);
        update((s) => ({ ...s, challenges: [...s.challenges, c], activeChallengeId: c.id }));
        return c.id;
      },

      updateChallenge(id, patch) {
        update((s) => ({ ...s, challenges: s.challenges.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
      },

      async deleteChallenge(id) {
        await deleteVideosForChallenge(id).catch(() => {});
        update((s) => {
          const challenges = s.challenges.filter((c) => c.id !== id);
          if (!challenges.length) return defaultState();
          return {
            ...s,
            challenges,
            entries: s.entries.filter((e) => e.challengeId !== id),
            topicLog: s.topicLog.filter((t) => t.challengeId !== id),
            reviews: s.reviews.filter((r) => r.challengeId !== id),
            activeChallengeId: s.activeChallengeId === id ? challenges[0].id : s.activeChallengeId,
          };
        });
      },

      setActiveChallenge(id) {
        update((s) => ({ ...s, activeChallengeId: id }));
      },

      setSettings(patch) {
        update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
      },

      saveReview(challengeId, weekStart, answers) {
        update((s) => ({
          ...s,
          reviews: [
            ...s.reviews.filter((r) => !(r.challengeId === challengeId && r.weekStart === weekStart)),
            { challengeId, weekStart, answers, savedAt: new Date().toISOString() },
          ],
        }));
      },

      replaceAll(data) {
        const s = normalizeState(data);
        setState(s.challenges.reduce((acc, c) => withStats(acc, c.id), s));
      },

      async resetAll() {
        await clearVideos().catch(() => {});
        clearState();
        setState(defaultState());
      },
    }),
    [update],
  );

  const value = useMemo(() => ({ state, today, ...actions }), [state, today, actions]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

/** Convenience hook: active challenge, today's entry and its streak stats. */
export function useActive() {
  const { state, today } = useStore();
  const challenge = state.challenges.find((c) => c.id === state.activeChallengeId) || state.challenges[0];
  const entry = state.entries.find((e) => e.challengeId === challenge.id && e.date === today) || null;
  const stats = statsFor(state, challenge.id, today);
  return { challenge, entry, stats, today };
}
