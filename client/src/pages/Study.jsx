import { useNavigate } from 'react-router-dom';
import { useActive, useStore } from '../lib/store.jsx';
import { useTimer } from '../lib/useTimer.js';
import { formatClock } from '../lib/dates.js';
import { notify } from '../lib/reminders.js';
import { PageHeader, SourceLinks, Notice } from '../components/ui.jsx';

const STUDY_MS = 60 * 60 * 1000;

export default function Study() {
  const nav = useNavigate();
  const { updateEntry } = useStore();
  const { challenge, entry, today } = useActive();
  const timer = useTimer(`teachstreak:timer:study:${challenge.id}:${today}`, STUDY_MS, () => {
    updateEntry(challenge.id, today, { studyDone: true, studyMinutes: 60 });
    notify('Study time is up!', 'Great work. Time to teach it in 5 minutes.');
  });

  const minutes = Math.floor(timer.elapsed / 60000);
  const pct = Math.min(100, (timer.elapsed / STUDY_MS) * 100);

  const ready = () => {
    timer.pause();
    updateEntry(challenge.id, today, { studyDone: true, studyMinutes: Math.max(minutes, entry?.studyMinutes || 0) });
    nav('/speak');
  };

  return (
    <div>
      <PageHeader title="Study" subtitle={entry?.topic || 'Pick a topic on the Today screen'} back="/" />
      <div className="space-y-4 px-4 lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-6 lg:space-y-0 lg:px-0">
        <div className="space-y-4">
          <section className="card text-center">
            <div className="relative mx-auto my-2 h-56 w-56 lg:h-64 lg:w-64">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <defs>
                  <linearGradient id="studyGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#a4cdf2" />
                    <stop offset="0.5" stopColor="#c6b6f6" />
                    <stop offset="1" stopColor="#f8aabd" />
                  </linearGradient>
                </defs>
                <circle cx="50" cy="50" r="45" fill="none" strokeWidth="7" className="stroke-mist-100 dark:stroke-mist-800" />
                <circle
                  cx="50" cy="50" r="45" fill="none" strokeWidth="7" strokeLinecap="round"
                  stroke="url(#studyGrad)" className="transition-[stroke-dashoffset] duration-300"
                  strokeDasharray={2 * Math.PI * 45}
                  strokeDashoffset={(1 - pct / 100) * 2 * Math.PI * 45}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-5xl font-extrabold tabular-nums lg:text-6xl">{formatClock(timer.remaining)}</div>
                <div className="muted text-sm font-semibold">{timer.finished ? 'done!' : timer.running ? 'studying' : timer.elapsed ? 'paused' : 'ready'}</div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {!timer.running && !timer.finished && (
                <button className="btn-primary min-w-36" onClick={timer.start}>{timer.elapsed ? 'Resume' : 'Start studying'}</button>
              )}
              {timer.running && <button className="btn-secondary min-w-36" onClick={timer.pause}>Pause</button>}
              {timer.elapsed > 0 && !timer.running && (
                <button className="btn-ghost" onClick={() => confirm('Reset the study timer?') && timer.reset()}>Reset</button>
              )}
            </div>
            <p className="muted mt-3 text-xs">The timer keeps running if you switch tabs or close the page.</p>
          </section>

          {entry?.sources?.length > 0 && (
            <section className="card">
              <h2 className="font-bold">Sources</h2>
              <SourceLinks sources={entry.sources} />
            </section>
          )}
        </div>

        <div className="space-y-4">
          <section className="card">
            <label className="label" htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              className="input min-h-48 font-mono lg:min-h-96"
              placeholder={'Key ideas, examples, questions…\n\nHook:\nPoint 1:\nPoint 2:\nPoint 3:\nExample:\nRecap:'}
              value={entry?.notes || ''}
              onChange={(e) => updateEntry(challenge.id, today, { notes: e.target.value })}
            />
            <p className="muted mt-1 text-xs">Saved automatically. Shown beside you while you speak.</p>
          </section>

          {minutes < 20 && !timer.finished && (
            <Notice tone="info">Short on time? 20 minutes is the minimum for a small day.</Notice>
          )}
          <button className="btn-primary w-full py-4 text-base" onClick={ready}>
            I am ready to speak →
          </button>
        </div>
      </div>
    </div>
  );
}
