// Small shared UI pieces.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/** True on laptop/desktop widths (Tailwind's lg breakpoint). */
export function useIsDesktop() {
  const q = '(min-width: 1024px)';
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return match;
}

export function PageHeader({ title, subtitle, back, right }) {
  const nav = useNavigate();
  return (
    <header className="flex items-center gap-3 px-4 pb-3 pt-6 lg:px-0 lg:pb-6 lg:pt-10">
      {back && (
        <button className="btn-ghost -ml-2 px-2" onClick={() => nav(back)} aria-label="Back">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-extrabold tracking-tight lg:text-3xl">{title}</h1>
        {subtitle && <p className="muted truncate text-sm lg:text-base">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Flame({ className = 'h-6 w-6', lit = true }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="flameGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde8a0" />
          <stop offset="0.5" stopColor="#fba585" />
          <stop offset="1" stopColor="#f088a2" />
        </linearGradient>
      </defs>
      <path
        d="M12 2c1.2 4.8-3.6 6.6-3.6 11a3.6 3.6 0 0 0 7.2 0c0-1.8-.6-3-.6-3 3 1.8 5.4 5.4 5.4 9A8.4 8.4 0 0 1 3.6 19c0-7.2 7.2-10.2 8.4-17z"
        fill={lit ? 'url(#flameGrad)' : 'currentColor'}
        className={lit ? '' : 'text-mist-300 dark:text-mist-700'}
      />
    </svg>
  );
}

const TONES = {
  peach: 'bg-brand-100/80 text-brand-900 dark:bg-brand-300/10 dark:text-brand-200',
  lavender: 'bg-lavender-100/80 text-lavender-900 dark:bg-lavender-400/10 dark:text-lavender-200',
  mint: 'bg-mint-100/80 text-mint-900 dark:bg-mint-400/10 dark:text-mint-200',
  sky: 'bg-sky-100/80 text-sky-900 dark:bg-sky-400/10 dark:text-sky-200',
  butter: 'bg-butter-100/80 text-butter-900 dark:bg-butter-400/10 dark:text-butter-200',
  rose: 'bg-rose-100/80 text-rose-900 dark:bg-rose-400/10 dark:text-rose-200',
};

export function Stat({ label, value, hint, tone = 'lavender' }) {
  return (
    <div className={`rounded-3xl p-4 text-center ${TONES[tone]}`}>
      <div className="text-3xl font-extrabold tabular-nums">{value}</div>
      <div className="text-xs font-bold uppercase tracking-wide opacity-75">{label}</div>
      {hint && <div className="mt-0.5 text-xs opacity-70">{hint}</div>}
    </div>
  );
}

export function Notice({ tone = 'info', children }) {
  const tones = {
    info: 'border-sky-200 bg-sky-50/90 text-sky-900 dark:border-sky-800/60 dark:bg-sky-400/10 dark:text-sky-100',
    warn: 'border-butter-200 bg-butter-50/90 text-butter-900 dark:border-butter-700/50 dark:bg-butter-400/10 dark:text-butter-100',
    error: 'border-rose-200 bg-rose-50/90 text-rose-900 dark:border-rose-800/60 dark:bg-rose-400/10 dark:text-rose-100',
    success: 'border-mint-200 bg-mint-50/90 text-mint-900 dark:border-mint-800/60 dark:bg-mint-400/10 dark:text-mint-100',
  };
  return <div className={`rounded-2xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}

export function SourceLinks({ sources = [] }) {
  if (!sources.length) return null;
  return (
    <ul className="mt-3 space-y-1.5">
      {sources.map((s) => (
        <li key={s.url} className="flex items-center gap-2 truncate text-sm">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-300" />
          <a href={s.url} target="_blank" rel="noopener noreferrer" className="link truncate font-medium">
            {s.title || s.url}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Badge({ children, earned = true }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
        earned ? 'bg-butter-200 text-butter-900 dark:bg-butter-400/20 dark:text-butter-200' : 'bg-mist-100 text-mist-400 dark:bg-mist-800/70 dark:text-mist-500'
      }`}
    >
      {children}
    </span>
  );
}
