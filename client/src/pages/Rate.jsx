import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useActive, useStore, statsFor } from '../lib/store.jsx';
import { milestoneHit } from '../lib/streak.js';
import { fetchFeedback } from '../lib/api.js';
import { PageHeader, Notice } from '../components/ui.jsx';

const GUIDE = {
  clarity: { 1: 'Confusing', 2: 'Hard to follow', 3: 'Understandable', 4: 'Clear', 5: 'Clear and well ordered' },
  confidence: { 1: 'Very nervous, long pauses', 2: 'Nervous', 3: 'Steady with some stumbles', 4: 'Mostly calm', 5: 'Calm and natural' },
  fillerWords: { 1: 'More than 30', 2: '20-30', 3: '10-20', 4: '5-10', 5: 'Under 5' },
};

function Slider({ id, label, value, onChange }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="label">{label}</label>
        <span className="text-2xl font-bold tabular-nums text-brand-600 dark:text-brand-300">{value}</span>
      </div>
      <input id={id} type="range" min="1" max="5" step="1" value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />
      <div className="muted flex justify-between text-xs"><span>1</span><span>{GUIDE[id][value]}</span><span>5</span></div>
    </div>
  );
}

function Feedback({ fb }) {
  const parts = ['hook', 'points', 'example', 'recap'];
  return (
    <div className="space-y-3 rounded-2xl bg-lavender-50 p-4 dark:bg-lavender-400/10">
      <div className="grid grid-cols-3 gap-2 text-center">
        <div><div className="text-xl font-bold">{fb.fillerWordCount}</div><div className="muted text-xs">filler words</div></div>
        <div><div className="text-xl font-bold">{fb.wordsPerMinute}</div><div className="muted text-xs">words / min</div></div>
        <div><div className="text-xl font-bold">{fb.structureScore}/4</div><div className="muted text-xs">structure</div></div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {parts.map((p) => (
          <span key={p} className={`rounded-full px-2 py-0.5 text-xs font-medium ${fb.structure?.[p] ? 'bg-mint-200 text-mint-900 dark:bg-mint-900 dark:text-mint-100' : 'bg-mist-200 text-mist-500 dark:bg-mist-700 dark:text-mist-400'}`}>
            {fb.structure?.[p] ? '✓' : '✗'} {p}
          </span>
        ))}
      </div>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        {fb.tips?.map((t) => <li key={t}>{t}</li>)}
      </ol>
      <p className="muted text-xs">
        Analysed by {fb.engine === 'claude' ? 'Claude' : 'the built-in offline analyser'}
        {fb.fallbackReason ? ` (Claude unavailable: ${fb.fallbackReason})` : ''}.
      </p>
    </div>
  );
}

export default function Rate() {
  const nav = useNavigate();
  const { state, updateEntry, completeDay } = useStore();
  const { challenge, entry, today } = useActive();
  const [clarity, setClarity] = useState(entry?.clarity || 3);
  const [confidence, setConfidence] = useState(entry?.confidence || 3);
  const [fillerWords, setFillerWords] = useState(entry?.fillerWords || 3);
  const [note, setNote] = useState(entry?.note || '');
  const [videoLink, setVideoLink] = useState(entry?.videoLink || '');
  const [transcript, setTranscript] = useState(entry?.transcript || '');
  const [fb, setFb] = useState(entry?.feedback || null);
  const [fbLoading, setFbLoading] = useState(false);
  const [fbError, setFbError] = useState('');

  const getFeedback = async () => {
    setFbLoading(true);
    setFbError('');
    try {
      const r = await fetchFeedback(state.settings.serverUrl, {
        transcript,
        durationSeconds: entry?.speakSeconds || 300,
        topic: entry?.topic || '',
      });
      setFb(r);
      updateEntry(challenge.id, today, { feedback: r, transcript });
      if (r.fillerWordCount != null) {
        const n = r.fillerWordCount;
        setFillerWords(n > 30 ? 1 : n > 20 ? 2 : n > 10 ? 3 : n >= 5 ? 4 : 5);
      }
    } catch (e) {
      setFbError(`Could not get feedback: ${e.message}. Is the server running?`);
    } finally {
      setFbLoading(false);
    }
  };

  const save = (e) => {
    e.preventDefault();
    const before = statsFor(state, challenge.id, today);
    completeDay(challenge.id, today, {
      clarity, confidence, fillerWords, note: note.trim(), videoLink: videoLink.trim(), transcript, feedback: fb,
      speakDone: entry?.speakDone || !!videoLink.trim(),
    });
    const newStreak = before.doneToday ? before.currentStreak : before.currentStreak + 1;
    nav('/', { state: { celebrate: { streak: newStreak, milestone: before.doneToday ? null : milestoneHit(newStreak) } } });
  };

  return (
    <div>
      <PageHeader title="Rate" subtitle={entry?.topic || 'How did it go?'} back="/" />
      <form onSubmit={save} className="space-y-4 px-4 lg:space-y-6 lg:px-0">
        {entry?.completed && <Notice tone="success">Today is already complete. Saving again updates your ratings.</Notice>}
        {!entry?.speakDone && !videoLink && <Notice tone="warn">You haven't recorded today's video yet. You can still rate, but try to speak first.</Notice>}

        <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4">
        <section className="card space-y-6">
          <Slider id="clarity" label="Clarity" value={clarity} onChange={setClarity} />
          <Slider id="confidence" label="Confidence" value={confidence} onChange={setConfidence} />
          <Slider id="fillerWords" label="Filler words (um, like)" value={fillerWords} onChange={setFillerWords} />
        </section>

        <section className="card space-y-3">
          <div>
            <label className="label" htmlFor="note">One note for tomorrow</label>
            <input id="note" className="input" maxLength={280} placeholder="e.g. Slow down in the example part" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="vlink">Video link (optional)</label>
            <input id="vlink" className="input" type="url" placeholder="https://youtu.be/…" value={videoLink} onChange={(e) => setVideoLink(e.target.value)} />
          </div>
        </section>
        </div>

        <section className="card space-y-3">
          <div>
            <h2 className="font-bold">AI speaking feedback <span className="muted text-xs font-normal">(optional)</span></h2>
            <p className="muted text-sm">Only the transcript text is sent to the server — your video stays on this device.</p>
          </div>
          <textarea
            className="input min-h-32"
            placeholder="Paste a transcript, or record with live transcript on to fill this automatically."
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
          />
          <button type="button" className="btn-secondary w-full" onClick={getFeedback} disabled={!transcript.trim() || fbLoading}>
            {fbLoading ? 'Analysing…' : 'Get feedback'}
          </button>
          {fbError && <Notice tone="error">{fbError}</Notice>}
          {fb && <Feedback fb={fb} />}
        </section>
        </div>

        <button type="submit" className="btn-primary w-full py-4 text-base lg:mx-auto lg:flex lg:max-w-md">
          {entry?.completed ? 'Update ratings' : 'Save & complete today 🔥'}
        </button>
        <div className="pb-4" />
      </form>
    </div>
  );
}
