import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useActive, useStore } from '../lib/store.jsx';
import { formatDate } from '../lib/dates.js';
import { milestones, MILESTONES } from '../lib/streak.js';
import Heatmap from '../components/Heatmap.jsx';
import VideoLibrary from '../components/VideoLibrary.jsx';
import { PageHeader, Stat, Badge } from '../components/ui.jsx';

export default function Progress() {
  const { state } = useStore();
  const { challenge, stats, today } = useActive();
  const entries = useMemo(
    () => state.entries.filter((e) => e.challengeId === challenge.id).sort((a, b) => a.date.localeCompare(b.date)),
    [state.entries, challenge.id],
  );
  const completed = entries.filter((e) => e.completed);
  const chartData = completed.slice(-60).map((e) => ({
    date: formatDate(e.date, { month: 'short', day: 'numeric' }),
    Clarity: e.clarity,
    Confidence: e.confidence,
    'Filler words': e.fillerWords,
  }));
  const { earned } = milestones(stats.bestStreak);
  const studyTotal = completed.reduce((n, e) => n + (e.studyMinutes || 0), 0);
  const isDark = document.documentElement.classList.contains('dark');

  return (
    <div>
      <PageHeader title="Progress" subtitle={challenge.name} />
      <div className="space-y-4 px-4">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Current" value={stats.currentStreak} hint="day streak" />
          <Stat label="Best" value={stats.bestStreak} hint="day streak" />
          <Stat label="Total" value={stats.totalDays} hint={`${Math.round(studyTotal / 60)}h studied`} />
        </div>

        <section className="card">
          <h2 className="mb-3 font-semibold">Last 6 months</h2>
          <Heatmap entries={entries} today={today} freezeWeeks={stats.freezeWeeks} />
        </section>

        <section className="card">
          <h2 className="mb-2 font-semibold">Milestones</h2>
          <div className="flex flex-wrap gap-1.5">
            {MILESTONES.map((m) => (
              <Badge key={m} earned={earned.includes(m)}>{earned.includes(m) ? '★' : '☆'} {m} days</Badge>
            ))}
          </div>
        </section>

        <section className="card">
          <h2 className="mb-3 font-semibold">Ratings trend</h2>
          {chartData.length < 2 ? (
            <p className="muted text-sm">Complete at least 2 days to see your trend.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#292524' : '#e7e5e4'} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#a8a29e' }} />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#a8a29e' }} />
                  <Tooltip contentStyle={{ background: isDark ? '#1c1917' : '#fff', borderRadius: 12, border: '1px solid #d6d3d1' }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="Clarity" stroke="#f97316" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="Confidence" stroke="#0ea5e9" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="Filler words" stroke="#10b981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="muted mt-2 text-xs">Higher is better for all three (5 on filler words = under 5 fillers).</p>
        </section>

        <VideoLibrary challengeId={challenge.id} />

        <section className="card">
          <h2 className="mb-2 font-semibold">Topics taught ({completed.length})</h2>
          {completed.length === 0 ? (
            <p className="muted text-sm">Your topic archive will grow here.</p>
          ) : (
            <ul className="divide-y divide-stone-200 dark:divide-stone-800">
              {[...completed].reverse().map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{e.topic || 'Untitled'}</div>
                    <div className="muted text-xs">
                      {formatDate(e.date)} · C{e.clarity} · Conf{e.confidence} · F{e.fillerWords}
                      {e.note ? ` · ${e.note}` : ''}
                    </div>
                  </div>
                  {e.videoLink && (
                    <a href={e.videoLink} target="_blank" rel="noopener noreferrer" className="shrink-0 text-brand-600 underline">link</a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
