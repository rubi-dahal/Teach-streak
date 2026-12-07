// Navigation: a floating bottom bar on phones, a sidebar on laptops/desktops.
import { NavLink } from 'react-router-dom';
import { useActive } from '../lib/store.jsx';
import { Flame } from './ui.jsx';

const items = [
  { to: '/', label: 'Today', icon: 'M12 3c1 4-3 6-3 10a3 3 0 0 0 6 0c0-1.5-.5-2.5-.5-2.5 2.5 1.5 4.5 4.5 4.5 7.5a7 7 0 0 1-14 0c0-6 6-8.5 7-15z' },
  { to: '/progress', label: 'Progress', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { to: '/challenges', label: 'Challenges', icon: 'M4 6h16M4 12h16M4 18h10' },
  { to: '/review', label: 'Review', icon: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9' },
  { to: '/settings', label: 'Settings', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z' },
];

function Icon({ d, className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Sidebar() {
  const { challenge, stats } = useActive();
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-mist-200/70 bg-white/60 px-4 py-6 backdrop-blur-xl lg:flex dark:border-mist-800/80 dark:bg-mist-900/50">
      <div className="mb-8 flex items-center gap-3 px-2">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-brand-200 to-rose-200 dark:from-brand-300/30 dark:to-rose-300/20">
          <Flame className="h-6 w-6" />
        </span>
        <div>
          <div className="text-lg font-extrabold tracking-tight">TeachStreak</div>
          <div className="muted text-xs">Learn · Teach · Repeat</div>
        </div>
      </div>
      <nav className="flex-1">
        <ul className="space-y-1">
          {items.map((it) => (
            <li key={it.to}>
              <NavLink
                to={it.to}
                end={it.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-lavender-100 text-lavender-800 dark:bg-lavender-900/50 dark:text-lavender-200'
                      : 'text-mist-600 hover:bg-mist-100 hover:text-mist-900 dark:text-mist-400 dark:hover:bg-mist-800/70 dark:hover:text-mist-100'
                  }`
                }
              >
                <Icon d={it.icon} />
                {it.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <NavLink to="/" className="rounded-3xl bg-linear-to-br from-brand-100 via-rose-100 to-lavender-100 p-4 dark:from-brand-300/15 dark:via-rose-300/10 dark:to-lavender-400/15">
        <div className="muted truncate text-xs font-semibold uppercase tracking-wide">{challenge.name}</div>
        <div className="mt-1 flex items-end gap-2">
          <span className="text-3xl font-extrabold tabular-nums">{stats.currentStreak}</span>
          <span className="muted pb-1 text-sm">day streak {stats.doneToday ? '✓' : ''}</span>
        </div>
        <div className="muted text-xs">Best {stats.bestStreak} · Total {stats.totalDays}</div>
      </NavLink>
    </aside>
  );
}

function MobileBar() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 lg:hidden" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <ul className="mx-auto grid max-w-md grid-cols-5 rounded-3xl border border-mist-200/70 bg-white/85 p-1.5 shadow-soft backdrop-blur-xl dark:border-mist-800 dark:bg-mist-900/85">
        {items.map((it) => (
          <li key={it.to}>
            <NavLink
              to={it.to}
              end={it.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition ${
                  isActive ? 'bg-lavender-100 text-lavender-800 dark:bg-lavender-900/60 dark:text-lavender-200' : 'text-mist-500 dark:text-mist-400'
                }`
              }
            >
              <Icon d={it.icon} className="h-5 w-5" />
              {it.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function BottomNav() {
  return (
    <>
      <Sidebar />
      <MobileBar />
    </>
  );
}
