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
      return avg >= 4.3 ? 'bg-brand-700' : avg >= 3.3 ? 'bg-brand-500' : 'bg-brand-400';
    }
    if (e?.studyDone || e?.speakDone) return 'bg-brand-100 dark:bg-brand-700/30';
    return 'bg-stone-200 dark:bg-stone-800';
  };

  const monthLabels = cols.map((c, i) => {
    const m = c[0].slice(5, 7);
    const prev = i > 0 ? cols[i - 1][0].slice(5, 7) : null;
    return m !== prev ? formatDate(c[0], { month: 'short' }) : '';
  });

  return (
    <div ref={scroller} className="overflow-x-auto">
      <div className="inline-flex flex-col gap-1">
        <div className="flex gap-[3px] pl-6 text-[10px] text-stone-500">
          {monthLabels.map((m, i) => (
            <span key={i} className="w-3 overflow-visible whitespace-nowrap">{m}</span>
          ))}
        </div>
        <div className="flex gap-[3px]">
          <div className="flex w-5 flex-col gap-[3px] text-[10px] leading-3 text-stone-500">
            {['M', '', 'W', '', 'F', '', 'S'].map((d, i) => <span key={i} className="h-3">{d}</span>)}
          </div>
          {cols.map((col, i) => (
            <div key={i} className="flex flex-col gap-[3px]">
              {col.map((date) => (
                <div
                  key={date}
                  title={`${formatDate(date)}${byDate.get(date)?.completed ? ` · ${byDate.get(date).topic || 'done'}` : ''}`}
                  className={`h-3 w-3 rounded-[3px] ${color(date)} ${date === today ? 'ring-2 ring-brand-500 ring-offset-1 ring-offset-white dark:ring-offset-stone-900' : ''}`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="muted mt-1 flex items-center gap-2 pl-6 text-[11px]">
          <span>Less</span>
          <span className="h-3 w-3 rounded-[3px] bg-stone-200 dark:bg-stone-800" />
          <span className="h-3 w-3 rounded-[3px] bg-brand-400" />
          <span className="h-3 w-3 rounded-[3px] bg-brand-500" />
          <span className="h-3 w-3 rounded-[3px] bg-brand-700" />
          <span>Better ratings</span>
          {freezeWeeks.length > 0 && <span className="ml-2">· {freezeWeeks.length} rest day{freezeWeeks.length > 1 ? 's' : ''} used</span>}
        </div>
      </div>
    </div>
  );
}
