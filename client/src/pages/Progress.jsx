import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useActive, useStore } from '../lib/store.jsx';
import { formatDate } from '../lib/dates.js';
import { milestones, MILESTONES } from '../lib/streak.js';
import Heatmap from '../components/Heatmap.jsx';
import VideoLibrary from '../components/VideoLibrary.jsx';
import { PageHeader, Stat, Badge, useIsDesktop } from '../components/ui.jsx';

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
  const isDesktop = useIsDesktop();
  const axis = isDark ? '#aea5bc' : '#746b83';

  return (
    <div>
      <PageHeader title="Progress" subtitle={challenge.name} />
      <div className="space-y-4 px-4 lg:space-y-6 lg:px-0">
        <div className="grid grid-cols-3 gap-3 lg:grid-cols-4 lg:gap-4">
          <Stat tone="peach" label="Current" value={stats.currentStreak} hint="day streak" />
          <Stat tone="lavender" label="Best" value={stats.bestStreak} hint="day streak" />
          <Stat tone="mint" label="Total" value={stats.totalDays} hint="days taught" />
          <div className="hidden lg:block">
            <Stat tone="sky" label="Studied" value={`${Math.round(studyTotal / 60)}h`} hint={`${studyTotal} minutes`} />
          </div>
        </div>

        <section className="card">
          <h2 className="mb-3 font-bold">{isDesktop ? 'Last 12 months' : 'Last 6 months'}</h2>
          <Heatmap entries={entries} today={today} weeks={isDesktop ? 52 : 26} freezeWeeks={stats.freezeWeeks} />
        </section>

        <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
          <section className="card">
            <h2 className="mb-3 font-bold">Ratings trend</h2>
            {chartData.length < 2 ? (
              <p className="muted text-sm">Complete at least 2 days to see your trend.</p>
            ) : (
              <div className="h-64 lg:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#332d42' : '#e8e3ef'} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: axis }} stroke={isDark ? '#332d42' : '#e8e3ef'} />
                    <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: axis }} stroke={isDark ? '#332d42' : '#e8e3ef'} />
                    <Tooltip contentStyle={{ background: isDark ? '#262134' : '#fff', borderRadius: 16, border: `1px solid ${isDark ? '#332d42' : '#e8e3ef'}`, color: isDark ? '#f3f0f7' : '#262134' }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="Clarity" stroke="#f08b69" strokeWidth={3} dot={false} />
                    <Line type="monotone" dataKey="Confidence" stroke="#9077e2" strokeWidth={3} dot={false} />
                    <Line type="monotone" dataKey="Filler words" stroke="#51b286" strokeWidth={3} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
            <p className="muted mt-2 text-xs">Higher is better for all three (5 on filler words = under 5 fillers).</p>
          </section>

          <section className="card">
            <h2 className="mb-3 font-bold">Milestones</h2>
            <div className="flex flex-wrap gap-1.5">
              {MILESTONES.map((m) => (
                <Badge key={m} earned={earned.includes(m)}>{earned.includes(m) ? '★' : '☆'} {m} days</Badge>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
          <VideoLibrary challengeId={challenge.id} />

          <section className="card">
            <h2 className="mb-2 font-bold">Topics taught ({completed.length})</h2>
            {completed.length === 0 ? (
              <p className="muted text-sm">Your topic archive will grow here.</p>
            ) : (
              <ul className="divide-y divide-mist-200/70 dark:divide-mist-800 lg:max-h-[32rem] lg:overflow-y-auto">
                {[...completed].reverse().map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{e.topic || 'Untitled'}</div>
                      <div className="muted text-xs">
                        {formatDate(e.date)} · C{e.clarity} · Conf{e.confidence} · F{e.fillerWords}
                        {e.note ? ` · ${e.note}` : ''}
                      </div>
                    </div>
                    {e.videoLink && (
                      <a href={e.videoLink} target="_blank" rel="noopener noreferrer" className="link shrink-0">link</a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
