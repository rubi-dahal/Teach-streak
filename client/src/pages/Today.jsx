import { Link, useLocation } from 'react-router-dom';
import { useActive, useStore, statsFor } from '../lib/store.jsx';
import { milestones, MILESTONES } from '../lib/streak.js';
import { formatDate } from '../lib/dates.js';
import TopicPicker from '../components/TopicPicker.jsx';
import { Flame, PageHeader, Badge, Notice } from '../components/ui.jsx';

function Step({ n, title, desc, done, to, active }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-4 rounded-2xl border p-4 transition ${
        done
          ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40'
          : active
            ? 'border-brand-400 bg-white shadow-md dark:bg-stone-900'
            : 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900'
      }`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${done ? 'bg-emerald-500 text-white' : active ? 'bg-brand-500 text-white' : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-300'}`}>
        {done ? '✓' : n}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="muted block text-sm">{desc}</span>
      </span>
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-stone-400" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 6l6 6-6 6" /></svg>
    </Link>
  );
}

export default function Today() {
  const { state, setActiveChallenge } = useStore();
  const { challenge, entry, stats, today } = useActive();
  const location = useLocation();
  const celebrate = location.state?.celebrate;
  const { earned, next } = milestones(stats.bestStreak, stats.currentStreak);
  const active = state.challenges.filter((c) => c.status === 'active');

  const studyDone = !!entry?.studyDone;
  const speakDone = !!entry?.speakDone;
  const rateDone = !!entry?.completed;
  const current = !studyDone ? 1 : !speakDone ? 2 : !rateDone ? 3 : 0;

  return (
    <div>
      <PageHeader title="TeachStreak" subtitle={formatDate(today, { weekday: 'long', month: 'long', day: 'numeric' })} />
      <div className="space-y-4 px-4">
        {active.length > 1 && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {active.map((c) => {
              const s = statsFor(state, c.id, today);
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveChallenge(c.id)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${c.id === challenge.id ? 'border-brand-500 bg-brand-500 text-white' : 'border-stone-300 dark:border-stone-700'}`}
                >
                  {c.name} · {s.currentStreak}{s.doneToday ? ' ✓' : ''}
                </button>
              );
            })}
          </div>
        )}

        {celebrate && (
          <Notice tone="success">
            {celebrate.milestone
              ? `🎉 Milestone: ${celebrate.milestone} days in a row! Reward yourself today.`
              : `Day done! Streak: ${celebrate.streak} ${celebrate.streak === 1 ? 'day' : 'days'}. See you tomorrow.`}
          </Notice>
        )}

        <section className="card flex items-center gap-4">
          <Flame className="h-16 w-16 shrink-0" lit={stats.currentStreak > 0} />
          <div className="flex-1">
            <div className="text-4xl font-extrabold tabular-nums">{stats.currentStreak}</div>
            <div className="muted text-sm">
              day streak · {challenge.name}
              {challenge.status !== 'active' && ` (${challenge.status})`}
            </div>
            <div className="muted mt-1 text-xs">
              Best {stats.bestStreak} · Total {stats.totalDays} · Rest day {stats.freezeAvailableThisWeek ? 'available' : 'used'} this week
            </div>
          </div>
        </section>

        {stats.usingFreeze && !stats.doneToday && (
          <Notice tone="warn">You missed yesterday. Your weekly rest day covers it — finish today to keep the streak alive.</Notice>
        )}
        {stats.currentStreak === 0 && stats.bestStreak > 0 && (
          <Notice tone="info">Streak reset — your best ({stats.bestStreak}) and total days ({stats.totalDays}) are safe. Start again today.</Notice>
        )}

        <div className="flex flex-wrap gap-1.5">
          {MILESTONES.map((m) => (
            <Badge key={m} earned={earned.includes(m)}>
              {earned.includes(m) ? '★' : '☆'} {m}d
            </Badge>
          ))}
          {next && <span className="muted self-center text-xs">{next - stats.currentStreak} days to {next}</span>}
        </div>

        <TopicPicker challenge={challenge} entry={entry} today={today} locked={rateDone} />

        <div className="space-y-3">
          <Step n={1} title="Study · 60 min" desc={studyDone ? `Studied ${entry?.studyMinutes ?? 0} min` : 'Timer, sources and notes'} done={studyDone} to="/study" active={current === 1} />
          <Step n={2} title="Speak · 5 min" desc={speakDone ? (entry?.videoId ? 'Video saved on this device' : 'Link added') : 'Record a non-stop explanation'} done={speakDone} to="/speak" active={current === 2} />
          <Step n={3} title="Rate · 2 min" desc={rateDone ? 'Day complete' : 'Clarity, confidence, filler words'} done={rateDone} to="/rate" active={current === 3} />
        </div>

        {rateDone && (
          <p className="muted pt-2 text-center text-sm">
            Today is done. {stats.totalDays % 7 === 0 ? <Link className="text-brand-600 underline" to="/review">Your weekly review is ready.</Link> : 'Come back tomorrow.'}
          </p>
        )}
        <p className="muted pb-4 text-center text-xs">Bad day? 20 minutes of study and a 2-minute video still counts.</p>
      </div>
    </div>
  );
}
