import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useActive, useStore } from '../lib/store.jsx';
import { getVideo, deleteVideo, downloadVideo, formatBytes } from '../lib/videoStore.js';
import Recorder from '../components/Recorder.jsx';
import VideoPlayer from '../components/VideoPlayer.jsx';
import { PageHeader, Notice } from '../components/ui.jsx';

const LINK_RE = /^https?:\/\/(www\.)?(youtube\.com|youtu\.be|linkedin\.com|m\.youtube\.com|vimeo\.com|drive\.google\.com|loom\.com|tiktok\.com|instagram\.com)\//i;

export default function Speak() {
  const nav = useNavigate();
  const { updateEntry } = useStore();
  const { challenge, entry, today } = useActive();
  const videoId = `${challenge.id}_${today}`;
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rerecord, setRerecord] = useState(false);
  const [link, setLink] = useState(entry?.videoLink || '');
  const [linkMsg, setLinkMsg] = useState('');
  const [dlMsg, setDlMsg] = useState('');

  const meta = useMemo(
    () => ({ challengeId: challenge.id, date: today, topic: entry?.topic || 'Untitled topic', challengeName: challenge.name }),
    [challenge.id, challenge.name, today, entry?.topic],
  );

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getVideo(videoId)
      .then((v) => alive && setSaved(v || null))
      .catch(() => alive && setSaved(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [videoId]);

  const onSaved = ({ blob, durationSec, mime, transcript }) => {
    setSaved({ id: videoId, ...meta, blob, durationSec, mime, size: blob.size });
    setRerecord(false);
    updateEntry(challenge.id, today, {
      speakDone: true,
      speakSeconds: durationSec,
      videoId,
      videoMime: mime,
      videoSize: blob.size,
      ...(transcript ? { transcript: [entry?.transcript, transcript].filter(Boolean).join('\n') } : {}),
    });
  };

  const saveLink = (e) => {
    e.preventDefault();
    const v = link.trim();
    if (v && !/^https?:\/\//i.test(v)) {
      setLinkMsg('Please paste a full link starting with https://');
      return;
    }
    updateEntry(challenge.id, today, { videoLink: v, speakDone: !!v || !!saved });
    setLinkMsg(v ? (LINK_RE.test(v) ? 'Link saved.' : 'Link saved (not a YouTube/LinkedIn link, but that is fine).') : 'Link removed.');
  };

  const download = async () => {
    const r = await downloadVideo(saved);
    setDlMsg(r === 'saved' ? 'Saved to your chosen folder.' : r === 'downloaded' ? 'Downloaded to your Downloads folder.' : '');
  };

  const discard = async () => {
    if (!confirm('Delete this video and record again? (The rule is no retakes — but life happens.)')) return;
    await deleteVideo(videoId);
    setSaved(null);
    setRerecord(true);
    updateEntry(challenge.id, today, { videoId: null, speakSeconds: 0, speakDone: !!entry?.videoLink });
  };

  return (
    <div>
      <PageHeader title="Speak" subtitle={entry?.topic || 'Explain today\'s topic in 5 minutes'} back="/" />
      <div className="space-y-4 px-4 lg:space-y-6 lg:px-0">
        {!entry?.topic && <Notice tone="warn">No topic chosen yet — pick one on the Today screen first.</Notice>}

        {loading ? (
          <p className="muted">Loading…</p>
        ) : saved && !rerecord ? (
          <section className="card space-y-3 lg:mx-auto lg:max-w-4xl">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Today's video</h2>
              <span className="rounded-full bg-lavender-100 px-2.5 py-0.5 text-xs font-semibold text-lavender-800 dark:bg-lavender-400/15 dark:text-lavender-200">
                {Math.floor((saved.durationSec || 0) / 60)}:{String((saved.durationSec || 0) % 60).padStart(2, '0')} · {formatBytes(saved.size)}
              </span>
            </div>
            {saved.partial && <Notice tone="warn">This video was recovered from an interrupted recording.</Notice>}
            <VideoPlayer blob={saved.blob} />
            <Notice tone="success">Saved on this device. Find all your videos under Progress → My videos.</Notice>
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary flex-1" onClick={download}>⬇ Save video file</button>
              <button className="btn-ghost" onClick={discard}>Record again</button>
            </div>
            {dlMsg && <p className="muted text-sm">{dlMsg}</p>}
          </section>
        ) : (
          <>
            <Notice tone="info">One take, no stopping. Talk for the full 5 minutes — it stops by itself at 5:00.</Notice>
            <Recorder videoId={videoId} meta={meta} onSaved={onSaved} notes={entry?.notes} />
          </>
        )}

        <div className={`space-y-4 lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-center lg:gap-6 lg:space-y-0 ${saved && !rerecord ? 'lg:mx-auto lg:max-w-4xl' : ''}`}>
          <section className="card">
            <form onSubmit={saveLink} className="space-y-2">
              <label className="label" htmlFor="link">Or paste a YouTube / LinkedIn link</label>
              <div className="flex gap-2">
                <input id="link" className="input" type="url" placeholder="https://youtu.be/…" value={link} onChange={(e) => setLink(e.target.value)} />
                <button className="btn-secondary shrink-0" type="submit">Save</button>
              </div>
              {linkMsg && <p className="muted text-sm">{linkMsg}</p>}
            </form>
          </section>
          <div className="space-y-2">
            <button className="btn-primary w-full py-4 text-base" onClick={() => nav('/rate')} disabled={!entry?.speakDone}>
              Continue to rating →
            </button>
            <p className="muted pb-4 text-center text-xs lg:pb-0">Videos are stored only in this browser. Nothing is uploaded.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
