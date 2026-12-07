// localStorage persistence and the data model.
//
// Challenge    { id, name, field, level, topicMode, template, status, customTopics[], createdAt,
//                currentStreak, bestStreak, totalDays, freezesUsedThisWeek }
// DayEntry     { id, challengeId, date, topic, sources[], studyMinutes, notes, studyDone,
//                speakSeconds, speakDone, videoId, videoLink, transcript,
//                clarity, confidence, fillerWords, note, feedback, completed, completedAt }
// TopicLog     { challengeId, title, date }
// WeeklyReview { challengeId, weekStart, answers[3], savedAt }
// Settings     { reminderTime, remindersEnabled, theme, apiMode, serverUrl }

const KEY = 'teachstreak:v1';

export const TEMPLATES = {
  software: { name: 'Software Engineering', field: 'Software Engineering', level: 'beginner' },
  english: { name: 'English Speaking', field: 'English Speaking', level: 'beginner' },
  business: { name: 'Business', field: 'Business and Management', level: 'beginner' },
  custom: { name: 'My Challenge', field: '', level: 'beginner' },
};

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export function newChallenge({ name, field, level = 'beginner', topicMode = 'auto', template = 'custom' }) {
  return {
    id: uid(),
    name: name || 'My Challenge',
    field: field || name || 'General knowledge',
    level,
    topicMode, // auto (server engine) | bank (offline) | custom (my list)
    template,
    status: 'active', // active | paused | archived
    customTopics: [],
    createdAt: new Date().toISOString(),
    currentStreak: 0,
    bestStreak: 0,
    totalDays: 0,
    freezesUsedThisWeek: 0,
  };
}

export const DEFAULT_SETTINGS = {
  reminderTime: '19:00',
  remindersEnabled: false,
  theme: 'system', // light | dark | system
  apiMode: 'claude', // google | claude | bank
  serverUrl: '', // empty = same origin (Vite proxy in dev)
};

export function defaultState() {
  const first = newChallenge({ ...TEMPLATES.software, template: 'software' });
  return {
    version: 1,
    activeChallengeId: first.id,
    challenges: [first],
    entries: [],
    topicLog: [],
    reviews: [],
    topicCache: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

/** Fill in anything missing so older or imported data always has the full shape. */
export function normalizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const state = {
    ...base,
    ...raw,
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings || {}) },
    challenges: Array.isArray(raw.challenges) && raw.challenges.length ? raw.challenges : base.challenges,
    entries: Array.isArray(raw.entries) ? raw.entries : [],
    topicLog: Array.isArray(raw.topicLog) ? raw.topicLog : [],
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
    topicCache: raw.topicCache && typeof raw.topicCache === 'object' ? raw.topicCache : {},
  };
  state.challenges = state.challenges.map((c) => ({ ...newChallenge({}), ...c, customTopics: c.customTopics || [] }));
  if (!state.challenges.some((c) => c.id === state.activeChallengeId)) {
    state.activeChallengeId = state.challenges[0].id;
  }
  return state;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    return normalizeState(raw ? JSON.parse(raw) : null);
  } catch (e) {
    console.warn('Could not read saved data, starting fresh', e);
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Could not save data', e);
  }
}

export function clearState() {
  localStorage.removeItem(KEY);
}
