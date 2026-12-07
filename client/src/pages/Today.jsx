import { Link, useLocation } from 'react-router-dom';
import { useActive, useStore, statsFor } from '../lib/store.jsx';
import { milestones, MILESTONES } from '../lib/streak.js';
import { formatDate } from '../lib/dates.js';
import TopicPicker from '../components/TopicPicker.jsx';
import { Flame, PageHeader, Badge, Notice } from '../components/ui.jsx';

const STEP_TONES = {
  sky: { ring: 'border-sky-300 dark:border-sky-500/50', dot: 'bg-sky-200 text-sky-900 dark:bg-sky-400/25 dark:text-sky-100' },
  lavender: { ring: 'border-lavender-300 dark:border-lavender-500/50', dot: 'bg-lavender-200 text-lavender-900 dark:bg-lavender-400/25 dark:text-lavender-100' },
  butter: { ring: 'border-butter-300 dark:border-butter-500/50', dot: 'bg-butter-200 text-butter-900 dark:bg-butter-400/25 dark:text-butter-100' },
};

function Step({ n, title, desc, done, to, active, tone }) {
  const t = STEP_TONES[tone];
  return (
    <Link
      to={to}
      className={`group flex items-center gap-4 rounded-3xl border-2 p-4 transition hover:-translate-y-0.5 hover:shadow-soft ${
        done
          ? 'border-mint-200 bg-mint-50/80 dark:border-mint-700/40 dark:bg-mint-400/10'
          : active
            ? `${t.ring} bg-white/90 shadow-soft dark:bg-mist-900/80`
            : 'border-transparent bg-white/70 dark:bg-mist-900/60'
      }`}
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold ${done ? 'bg-mint-200 text-mint-900 dark:bg-mint-400/25 dark:text-mint-100' : t.dot}`}>
        {done ? '✓' : n}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="muted block text-sm">{desc}</span>
      </span>
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-mist-400 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 6l6 6-6 6" /></svg>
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
  const doneCount = [studyDone, speakDone, rateDone].filter(Boolean).length;

  return (
    <div>
      <PageHeader title={greeting()} subtitle={formatDate(today, { weekday: 'long', month: 'long', day: 'numeric' })} />
      <div className="space-y-4 px-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start lg:gap-6 lg:space-y-0 lg:px-0">
        {/* Left: streak */}
        <div className="space-y-4">
          {active.length > 1 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
              {active.map((c) => {
                const s = statsFor(state, c.id, today);
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveChallenge(c.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                      c.id === challenge.id
                        ? 'bg-lavender-200 text-lavender-900 dark:bg-lavender-400/25 dark:text-lavender-100'
                        : 'bg-white/70 text-mist-600 hover:bg-white dark:bg-mist-900/60 dark:text-mist-300'
                    }`}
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

          <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-brand-100 via-rose-100 to-lavender-100 p-6 shadow-soft dark:from-brand-300/15 dark:via-rose-300/10 dark:to-lavender-400/15 dark:shadow-none">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/40 blur-2xl dark:bg-white/5" />
            <div className="relative flex items-center gap-5">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-white/70 dark:bg-mist-950/40">
                <Flame className="h-16 w-16" lit={stats.currentStreak > 0} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-5xl font-extrabold tabular-nums lg:text-6xl">{stats.currentStreak}</div>
                <div className="font-semibold text-mist-700 dark:text-mist-200">
                  day streak · {challenge.name}
                  {challenge.status !== 'active' && ` (${challenge.status})`}
                </div>
              </div>
            </div>
            <div className="relative mt-5 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-2xl bg-white/60 py-2 dark:bg-mist-950/30"><div className="text-lg font-extrabold">{stats.bestStreak}</div><div className="muted text-xs">best</div></div>
              <div className="rounded-2xl bg-white/60 py-2 dark:bg-mist-950/30"><div className="text-lg font-extrabold">{stats.totalDays}</div><div className="muted text-xs">total days</div></div>
              <div className="rounded-2xl bg-white/60 py-2 dark:bg-mist-950/30"><div className="text-lg font-extrabold">{stats.freezeAvailableThisWeek ? '1' : '0'}</div><div className="muted text-xs">rest day left</div></div>
            </div>
          </section>

          {stats.usingFreeze && !stats.doneToday && (
            <Notice tone="warn">You missed yesterday. Your weekly rest day covers it — finish today to keep the streak alive.</Notice>
          )}
          {stats.currentStreak === 0 && stats.bestStreak > 0 && (
            <Notice tone="info">Streak reset — your best ({stats.bestStreak}) and total days ({stats.totalDays}) are safe. Start again today.</Notice>
          )}

          <section className="card">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-bold">Milestones</h2>
              {next && <span className="muted text-xs">{next - stats.currentStreak} days to {next}</span>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MILESTONES.map((m) => (
                <Badge key={m} earned={earned.includes(m)}>
                  {earned.includes(m) ? '★' : '☆'} {m} days
                </Badge>
              ))}
            </div>
          </section>
        </div>

        {/* Right: today's work */}
        <div className="space-y-4">
          <TopicPicker challenge={challenge} entry={entry} today={today} locked={rateDone} />

          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-bold">Today's steps</h2>
              <span className="muted text-sm font-semibold">{doneCount}/3 done</span>
            </div>
            <Step n={1} tone="sky" title="Study · 60 min" desc={studyDone ? `Studied ${entry?.studyMinutes ?? 0} min` : 'Timer, sources and notes'} done={studyDone} to="/study" active={current === 1} />
            <Step n={2} tone="lavender" title="Speak · 5 min" desc={speakDone ? (entry?.videoId ? 'Video saved on this device' : 'Link added') : 'Record a non-stop explanation'} done={speakDone} to="/speak" active={current === 2} />
            <Step n={3} tone="butter" title="Rate · 2 min" desc={rateDone ? 'Day complete' : 'Clarity, confidence, filler words'} done={rateDone} to="/rate" active={current === 3} />
          </section>

          {rateDone && (
            <p className="muted pt-1 text-center text-sm">
              Today is done. {stats.totalDays % 7 === 0 ? <Link className="link" to="/review">Your weekly review is ready.</Link> : 'Come back tomorrow.'}
            </p>
          )}
          <p className="muted pb-4 text-center text-xs">Bad day? 20 minutes of study and a 2-minute video still counts.</p>
        </div>
      </div>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}
