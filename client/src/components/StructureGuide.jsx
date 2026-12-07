// The 5-minute speaking structure, highlighting the current part.
export const STRUCTURE = [
  { from: 0, to: 30, part: 'Hook', say: 'Why this topic matters, or a question the viewer has.' },
  { from: 30, to: 90, part: 'Point 1', say: 'The core idea in plain words.' },
  { from: 90, to: 150, part: 'Point 2', say: 'How it works or the key parts.' },
  { from: 150, to: 210, part: 'Point 3', say: 'Common mistakes or when to use it.' },
  { from: 210, to: 270, part: 'Example', say: 'A real or simple example.' },
  { from: 270, to: 300, part: 'Recap', say: 'Summarise in three sentences. One takeaway.' },
];

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function StructureGuide({ elapsedSec = 0, active = false }) {
  return (
    <ol className="space-y-1.5">
      {STRUCTURE.map((s) => {
        const now = active && elapsedSec >= s.from && elapsedSec < s.to;
        const past = active && elapsedSec >= s.to;
        return (
          <li
            key={s.part}
            className={`flex gap-3 rounded-xl px-3 py-2 text-sm transition ${
              now ? 'bg-lavender-200 text-lavender-950 shadow-soft dark:bg-lavender-400/25 dark:text-lavender-50' : past ? 'text-mist-400 line-through dark:text-mist-600' : ''
            }`}
          >
            <span className="w-20 shrink-0 font-mono text-xs leading-5 opacity-80">{fmt(s.from)}-{fmt(s.to)}</span>
            <span>
              <strong>{s.part}</strong> <span className={now ? '' : 'muted'}>{s.say}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
