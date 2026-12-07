// Calendar heatmap: one square per day, columns are weeks (Mon-Sun).
import { useEffect, useRef } from 'react';
import { addDays, weekStart, formatDate } from '../lib/dates.js';

export default function Heatmap({ entries, today, weeks = 26, freezeWeeks = [] }) {
  const scroller = useRef(null);
  // Keep the current week in view on narrow screens.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [today]);
  const byDate = new Map(entries.map((e) => [e.date, e]));
  const start = addDays(weekStart(today), -(weeks - 1) * 7);
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));

  const color = (date) => {
    if (date > today) return 'bg-transparent';
    const e = byDate.get(date);
    if (e?.completed) {
      const avg = ((e.clarity || 3) + (e.confidence || 3) + (e.fillerWords || 3)) / 3;
      return avg >= 4.3 ? 'bg-mint-400 dark:bg-mint-400' : avg >= 3.3 ? 'bg-mint-300 dark:bg-mint-500/80' : 'bg-mint-200 dark:bg-mint-700/80';
    }
    if (e?.studyDone || e?.speakDone) return 'bg-lavender-200 dark:bg-lavender-500/30';
    return 'bg-mist-100 dark:bg-mist-800/70';
  };

  const monthLabels = cols.map((c, i) => {
    const m = c[0].slice(5, 7);
    const prev = i > 0 ? cols[i - 1][0].slice(5, 7) : null;
    return m !== prev ? formatDate(c[0], { month: 'short' }) : '';
  });

  // Columns stretch to fill the card (min 12px each, so phones scroll instead).
  const grid = { display: 'grid', gridTemplateColumns: `1.5rem repeat(${weeks}, minmax(12px, 1fr))`, columnGap: '3px' };

  return (
    <div>
    <div ref={scroller} className="overflow-x-auto pb-1">
      <div className="flex min-w-max flex-col gap-1 pr-4 sm:min-w-0">
        <div style={grid} className="text-[10px] text-mist-500 dark:text-mist-400">
          <span />
          {monthLabels.map((m, i) => (
            <span key={i} className="overflow-visible whitespace-nowrap">{m}</span>
          ))}
        </div>
        <div style={grid}>
          <div className="grid grid-rows-7 gap-[3px] text-[10px] text-mist-500 dark:text-mist-400">
            {['M', '', 'W', '', 'F', '', 'S'].map((d, i) => <span key={i} className="flex items-center">{d}</span>)}
          </div>
          {cols.map((col, i) => (
            <div key={i} className="grid grid-rows-7 gap-[3px]">
              {col.map((date) => (
                <div
                  key={date}
                  title={`${formatDate(date)}${byDate.get(date)?.completed ? ` · ${byDate.get(date).topic || 'done'}` : ''}`}
                  className={`aspect-square w-full rounded-[4px] ${color(date)} ${date === today ? 'ring-2 ring-brand-400 ring-offset-1 ring-offset-white dark:ring-offset-mist-900' : ''}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
      <div className="muted mt-2 flex items-center gap-2 flex-wrap text-[11px]">
        <span>Less</span>
        <span className="h-3 w-3 rounded-[4px] bg-mist-100 dark:bg-mist-800/70" />
        <span className="h-3 w-3 rounded-[4px] bg-mint-200 dark:bg-mint-700/80" />
        <span className="h-3 w-3 rounded-[4px] bg-mint-300 dark:bg-mint-500/80" />
        <span className="h-3 w-3 rounded-[4px] bg-mint-400" />
        <span>Better ratings</span>
        {freezeWeeks.length > 0 && <span className="ml-2">· {freezeWeeks.length} rest day{freezeWeeks.length > 1 ? 's' : ''} used</span>}
      </div>
    </div>
  );
}
