import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore, statsFor } from '../lib/store.jsx';
import { TEMPLATES } from '../lib/storage.js';
import { PageHeader, Flame } from '../components/ui.jsx';

const TOPIC_MODES = {
  auto: 'Auto (from the web, via the server)',
  bank: 'Offline topic bank',
  custom: 'My own topic list',
};

function ChallengeForm({ initial, onSubmit, onCancel, submitLabel }) {
  const [form, setForm] = useState(initial);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const applyTemplate = (key) => setForm((f) => ({ ...f, ...TEMPLATES[key], template: key }));

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (form.name.trim()) onSubmit({ ...form, name: form.name.trim(), field: (form.field || form.name).trim() });
      }}
    >
      {!initial.id && (
        <div>
          <span className="label">Template</span>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(TEMPLATES).map(([k, t]) => (
              <button type="button" key={k} onClick={() => applyTemplate(k)} className={`rounded-xl border px-3 py-2 text-left text-sm ${form.template === k ? 'border-brand-500 bg-brand-50 dark:bg-brand-700/20' : 'border-stone-300 dark:border-stone-700'}`}>
                {k === 'custom' ? 'Custom' : t.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <label className="label" htmlFor="cname">Name</label>
        <input id="cname" className="input" value={form.name} onChange={set('name')} required maxLength={60} />
      </div>
      <div>
        <label className="label" htmlFor="cfield">Field / keywords (used to find topics)</label>
        <input id="cfield" className="input" value={form.field} onChange={set('field')} placeholder="e.g. Cloud computing, AWS" maxLength={80} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="clevel">Level</label>
          <select id="clevel" className="input" value={form.level} onChange={set('level')}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="cmode">Topics</label>
          <select id="cmode" className="input" value={form.topicMode} onChange={set('topicMode')}>
            {Object.entries(TOPIC_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <div className="flex gap-2">
        <button className="btn-primary flex-1" type="submit">{submitLabel}</button>
        {onCancel && <button className="btn-ghost" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

function CustomTopics({ challenge }) {
  const { updateChallenge } = useStore();
  const [title, setTitle] = useState('');
  const topics = challenge.customTopics;
  const save = (list) => updateChallenge(challenge.id, { customTopics: list });

  return (
    <div className="mt-3 space-y-2 border-t border-stone-200 pt-3 dark:border-stone-800">
      <h3 className="text-sm font-semibold">My topics ({topics.filter((t) => !t.done).length} left)</h3>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = title.trim();
          if (t && !topics.some((x) => x.title === t)) save([...topics, { title: t, done: false }]);
          setTitle('');
        }}
      >
        <input className="input" placeholder="Add a topic…" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        <button className="btn-secondary shrink-0" type="submit">Add</button>
      </form>
      <ul className="space-y-1">
        {topics.map((t) => (
          <li key={t.title} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={t.done} onChange={() => save(topics.map((x) => (x === t ? { ...x, done: !x.done } : x)))} aria-label={`Mark ${t.title} done`} />
            <span className={`flex-1 ${t.done ? 'muted line-through' : ''}`}>{t.title}</span>
            <button className="text-xs text-red-600" onClick={() => save(topics.filter((x) => x !== t))}>remove</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Challenges() {
  const nav = useNavigate();
  const { state, today, createChallenge, updateChallenge, deleteChallenge, setActiveChallenge } = useStore();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showArchived, setShowArchived] = useState(false);

  const list = state.challenges.filter((c) => (showArchived ? true : c.status !== 'archived'));

  return (
    <div>
      <PageHeader title="Challenges" subtitle="Each one has its own streak. No end date." right={!creating && <button className="btn-primary" onClick={() => setCreating(true)}>+ New</button>} />
      <div className="space-y-3 px-4">
        {creating && (
          <section className="card">
            <h2 className="mb-3 font-semibold">New challenge</h2>
            <ChallengeForm
              initial={{ ...TEMPLATES.software, template: 'software', topicMode: 'auto' }}
              submitLabel="Create challenge"
              onCancel={() => setCreating(false)}
              onSubmit={(f) => {
                createChallenge(f);
                setCreating(false);
                nav('/');
              }}
            />
          </section>
        )}

        {list.map((c) => {
          const s = statsFor(state, c.id, today);
          const isActive = c.id === state.activeChallengeId;
          return (
            <section key={c.id} className={`card ${isActive ? 'ring-2 ring-brand-500' : ''} ${c.status !== 'active' ? 'opacity-70' : ''}`}>
              {editing === c.id ? (
                <ChallengeForm
                  initial={c}
                  submitLabel="Save"
                  onCancel={() => setEditing(null)}
                  onSubmit={(f) => {
                    updateChallenge(c.id, { name: f.name, field: f.field, level: f.level, topicMode: f.topicMode });
                    setEditing(null);
                  }}
                />
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <Flame className="h-10 w-10 shrink-0" lit={s.currentStreak > 0} />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-semibold">
                        {c.name} {c.status !== 'active' && <span className="muted text-xs font-normal">({c.status})</span>}
                      </h2>
                      <p className="muted truncate text-xs">
                        {s.currentStreak} streak · best {s.bestStreak} · {s.totalDays} days · {c.level} · {TOPIC_MODES[c.topicMode]}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!isActive && c.status === 'active' && (
                      <button className="btn-primary min-h-9 px-3 py-1.5" onClick={() => { setActiveChallenge(c.id); nav('/'); }}>Open</button>
                    )}
                    <button className="btn-secondary min-h-9 px-3 py-1.5" onClick={() => setEditing(c.id)}>Edit</button>
                    {c.status === 'active' && <button className="btn-ghost min-h-9 px-3 py-1.5" onClick={() => updateChallenge(c.id, { status: 'paused' })}>Pause</button>}
                    {c.status !== 'active' && <button className="btn-ghost min-h-9 px-3 py-1.5" onClick={() => updateChallenge(c.id, { status: 'active' })}>Resume</button>}
                    {c.status !== 'archived' && <button className="btn-ghost min-h-9 px-3 py-1.5" onClick={() => updateChallenge(c.id, { status: 'archived' })}>Archive</button>}
                    <button
                      className="btn-ghost min-h-9 px-3 py-1.5 text-red-600"
                      onClick={() => confirm(`Delete "${c.name}" with all its days and saved videos? This cannot be undone.`) && deleteChallenge(c.id)}
                    >
                      Delete
                    </button>
                  </div>
                  {c.topicMode === 'custom' && <CustomTopics challenge={c} />}
                </>
              )}
            </section>
          );
        })}
        {state.challenges.some((c) => c.status === 'archived') && (
          <button className="btn-ghost w-full" onClick={() => setShowArchived((s) => !s)}>{showArchived ? 'Hide archived' : 'Show archived'}</button>
        )}
        <p className="muted pb-4 text-center text-xs">Pausing does not protect a streak — it just hides the challenge from Today.</p>
      </div>
    </div>
  );
}
