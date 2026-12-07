import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import BottomNav from './components/BottomNav.jsx';
import Today from './pages/Today.jsx';
import Study from './pages/Study.jsx';
import Speak from './pages/Speak.jsx';
import Rate from './pages/Rate.jsx';
import Progress from './pages/Progress.jsx';
import Challenges from './pages/Challenges.jsx';
import Review from './pages/Review.jsx';
import Settings from './pages/Settings.jsx';
import { useStore, statsFor } from './lib/store.jsx';
import { msUntil, notify } from './lib/reminders.js';

function useTheme(theme) {
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

function useDailyReminder() {
  const { state } = useStore();
  const { remindersEnabled, reminderTime } = state.settings;

  useEffect(() => {
    if (!remindersEnabled) return undefined;
    let timer;
    const schedule = () => {
      timer = setTimeout(() => {
        // Read the latest data at fire time.
        const s = JSON.parse(localStorage.getItem('teachstreak:v1') || '{}');
        const pending = (s.challenges || []).filter(
          (c) => c.status === 'active' && !statsFor({ entries: s.entries || [] }, c.id).doneToday,
        );
        if (pending.length) {
          notify('TeachStreak reminder', `Time to learn and teach! ${pending.map((c) => c.name).join(', ')} still open today.`);
        }
        schedule();
      }, msUntil(reminderTime));
    };
    schedule();
    return () => clearTimeout(timer);
  }, [remindersEnabled, reminderTime]);
}

export default function App() {
  const { state } = useStore();
  useTheme(state.settings.theme);
  useDailyReminder();

  return (
    <div className="min-h-dvh lg:pl-64">
      <main className="mx-auto max-w-2xl pb-32 lg:max-w-6xl lg:px-6 lg:pb-12">
      <Routes>
        <Route path="/" element={<Today />} />
        <Route path="/study" element={<Study />} />
        <Route path="/speak" element={<Speak />} />
        <Route path="/rate" element={<Rate />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/challenges" element={<Challenges />} />
        <Route path="/review" element={<Review />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </main>
      <BottomNav />
    </div>
  );
}
