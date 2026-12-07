import { useEffect, useState } from 'react';
import { useActive, useStore } from '../lib/store.jsx';
import { addDays, weekStart, formatDate } from '../lib/dates.js';
import { PageHeader, Stat, Notice } from '../components/ui.jsx';

const QUESTIONS = [
  'What was the most useful thing you learned this week?',
  'Which video felt best, and what made it work?',
  'What one thing will you do differently next week?',
];

const avg = (xs) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : '–');
const score = (e) => ((e.clarity || 0) + (e.confidence || 0) + (e.fillerWords || 0)) / 3;

export default function Review() {
  const { state, saveReview } = useStore();
  const { challenge, stats, today } = useActive();
  const [week, setWeek] = useState(weekStart(today));
  const saved = state.reviews.find((r) => r.challengeId === challenge.id && r.weekStart === week);
  const [answers, setAnswers] = useState(saved?.answers || ['', '', '']);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setAnswers(saved?.answers || ['', '', '']);
    setMsg('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [week, challenge.id]);

  const weekEnd = addDays(week, 6);
  const days = state.entries
    .filter((e) => e.challengeId === challenge.id && e.completed && e.date >= week && e.date <= weekEnd)
    .sort((a, b) => a.date.localeCompare(b.date));
  const ranked = [...days].sort((a, b) => score(b) - score(a));
  const best = ranked[0];
  const weakest = ranked.length > 1 ? ranked.at(-1) : null;
  const unlocked = stats.totalDays >= 7;
  const pastReviews = state.reviews.filter((r) => r.challengeId === challenge.id).sort((a, b) => b.weekStart.localeCompare(a.weekStart));

  return (
    <div className="lg:mx-auto lg:max-w-3xl">
      <PageHeader title="Weekly review" subtitle={challenge.name} />
      <div className="space-y-4 px-4 lg:space-y-6 lg:px-0">
        {!unlocked && (
          <Notice tone="info">
            The weekly review unlocks after 7 completed days ({stats.totalDays}/7). Keep going — you can still see this week's numbers.
          </Notice>
        )}

        <div className="flex items-center justify-between">
          <button className="btn-ghost" onClick={() => setWeek(addDays(week, -7))}>← Prev</button>
          <span className="text-sm font-semibold">
            {formatDate(week, { month: 'short', day: 'numeric' })} – {formatDate(weekEnd, { month: 'short', day: 'numeric' })}
          </span>
          <button className="btn-ghost" onClick={() => setWeek(addDays(week, 7))} disabled={week >= weekStart(today)}>Next →</button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <Stat tone="lavender" label="Days" value={`${days.length}/7`} />
          <Stat tone="peach" label="Clarity" value={avg(days.map((d) => d.clarity))} />
          <Stat tone="sky" label="Confid." value={avg(days.map((d) => d.confidence))} />
          <Stat tone="mint" label="Fillers" value={avg(days.map((d) => d.fillerWords))} />
        </div>

        {best && (
          <section className="card space-y-2 text-sm">
            <div>
              <span className="font-semibold text-mint-700 dark:text-mint-300">Best video:</span> {best.topic} <span className="muted">({formatDate(best.date)}, {score(best).toFixed(1)})</span>
            </div>
            {weakest && (
              <div>
                <span className="font-semibold text-butter-700 dark:text-butter-300">Weakest video:</span> {weakest.topic} <span className="muted">({formatDate(weakest.date)}, {score(weakest).toFixed(1)})</span>
              </div>
            )}
            <p className="muted text-xs">Re-watch both under Progress → My videos. Notice what changed.</p>
          </section>
        )}

        {unlocked ? (
          <form
            className="card space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveReview(challenge.id, week, answers);
              setMsg('Review saved.');
            }}
          >
            {QUESTIONS.map((q, i) => (
              <div key={q}>
                <label className="label" htmlFor={`q${i}`}>{i + 1}. {q}</label>
                <textarea
                  id={`q${i}`}
                  className="input min-h-20"
                  value={answers[i]}
                  onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
                />
              </div>
            ))}
            <button className="btn-primary w-full" type="submit">Save review</button>
            {msg && <p className="text-center text-sm text-mint-700 dark:text-mint-300">{msg}</p>}
          </form>
        ) : null}

        {pastReviews.length > 0 && (
          <section className="card">
            <h2 className="mb-2 font-semibold">Past reviews</h2>
            <ul className="space-y-1 text-sm">
              {pastReviews.map((r) => (
                <li key={r.weekStart}>
                  <button className="link" onClick={() => setWeek(r.weekStart)}>
                    Week of {formatDate(r.weekStart, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="pb-4" />
      </div>
    </div>
  );
}
