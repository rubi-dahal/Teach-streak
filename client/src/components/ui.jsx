// Small shared UI pieces.
import { useNavigate } from 'react-router-dom';

export function PageHeader({ title, subtitle, back, right }) {
  const nav = useNavigate();
  return (
    <header className="flex items-center gap-3 px-4 pb-2 pt-5">
      {back && (
        <button className="btn-ghost -ml-2 px-2" onClick={() => nav(back)} aria-label="Back">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="muted truncate text-sm">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Flame({ className = 'h-6 w-6', lit = true }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2c1.2 4.8-3.6 6.6-3.6 11a3.6 3.6 0 0 0 7.2 0c0-1.8-.6-3-.6-3 3 1.8 5.4 5.4 5.4 9A8.4 8.4 0 0 1 3.6 19c0-7.2 7.2-10.2 8.4-17z"
        fill={lit ? 'url(#flameGrad)' : 'currentColor'}
        opacity={lit ? 1 : 0.3}
      />
      <defs>
        <linearGradient id="flameGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#ea580c" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Stat({ label, value, hint }) {
  return (
    <div className="card p-3 text-center">
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="muted text-xs font-medium uppercase tracking-wide">{label}</div>
      {hint && <div className="muted mt-0.5 text-xs">{hint}</div>}
    </div>
  );
}

export function Notice({ tone = 'info', children }) {
  const tones = {
    info: 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-100',
    warn: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100',
    error: 'border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100',
  };
  return <div className={`rounded-xl border px-3 py-2 text-sm ${tones[tone]}`}>{children}</div>;
}

export function SourceLinks({ sources = [] }) {
  if (!sources.length) return null;
  return (
    <ul className="mt-2 space-y-1">
      {sources.map((s) => (
        <li key={s.url} className="truncate text-sm">
          <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline-offset-2 hover:underline dark:text-brand-400">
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
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        earned ? 'bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100' : 'bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500'
      }`}
    >
      {children}
    </span>
  );
}
