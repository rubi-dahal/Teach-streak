// "My videos": every recording saved on this device, with play, save-to-disk
// and delete.
import { useCallback, useEffect, useState } from 'react';
import { listVideos, deleteVideo, downloadVideo, formatBytes, storageEstimate } from '../lib/videoStore.js';
import { useStore } from '../lib/store.jsx';
import { formatDate } from '../lib/dates.js';
import VideoPlayer from './VideoPlayer.jsx';

export default function VideoLibrary({ challengeId }) {
  const { state, updateEntry } = useStore();
  const [videos, setVideos] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [usage, setUsage] = useState(null);
  const [allChallenges, setAllChallenges] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setVideos(await listVideos(allChallenges ? undefined : challengeId));
      setUsage(await storageEstimate());
    } catch (e) {
      setError(`Could not open the video library: ${e.message}`);
      setVideos([]);
    }
  }, [challengeId, allChallenges]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const remove = async (v) => {
    if (!confirm(`Delete the video for "${v.topic}" (${v.date})? This cannot be undone. Save the file first if you want to keep it.`)) return;
    await deleteVideo(v.id);
    const entry = state.entries.find((e) => e.challengeId === v.challengeId && e.date === v.date);
    if (entry?.videoId === v.id) updateEntry(v.challengeId, v.date, { videoId: null });
    if (openId === v.id) setOpenId(null);
    refresh();
  };

  const totalSize = (videos || []).reduce((n, v) => n + (v.size || 0), 0);
  const challengeName = (id) => state.challenges.find((c) => c.id === id)?.name || 'Deleted challenge';

  return (
    <section className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold">My videos</h2>
          <p className="muted text-xs">
            {videos ? `${videos.length} saved · ${formatBytes(totalSize)}` : 'Loading…'}
            {usage?.quota ? ` · ${formatBytes(usage.quota - usage.usage)} free for this site` : ''}
          </p>
        </div>
        {state.challenges.length > 1 && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={allChallenges} onChange={(e) => setAllChallenges(e.target.checked)} />
            All challenges
          </label>
        )}
      </div>
      {error && <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>}
      {videos?.length === 0 && <p className="muted text-sm">No videos yet. Record one on the Speak step — it will be saved here.</p>}
      <ul className="divide-y divide-mist-200 dark:divide-mist-800">
        {(videos || []).map((v) => (
          <li key={v.id} className="py-3">
            <div className="flex items-center gap-3">
              <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-200 text-brand-900 transition hover:bg-brand-300 dark:bg-brand-300/20 dark:text-brand-200" onClick={() => setOpenId(openId === v.id ? null : v.id)} aria-label={openId === v.id ? 'Close video' : 'Play video'}>
                {openId === v.id ? '■' : '▶'}
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{v.topic}</div>
                <div className="muted truncate text-xs">
                  {formatDate(v.date)} · {Math.floor((v.durationSec || 0) / 60)}:{String((v.durationSec || 0) % 60).padStart(2, '0')} · {formatBytes(v.size)}
                  {allChallenges ? ` · ${challengeName(v.challengeId)}` : ''}
                  {v.partial ? ' · recovered' : ''}
                </div>
              </div>
              <button className="btn-ghost min-h-0 px-2 py-1.5" onClick={() => downloadVideo(v)} title="Save video file" aria-label="Save video file">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>
              </button>
              <button className="btn-ghost min-h-0 px-2 py-1.5 text-rose-700 dark:text-rose-300" onClick={() => remove(v)} title="Delete" aria-label="Delete video">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
              </button>
            </div>
            {openId === v.id && (
              <div className="mt-3">
                <VideoPlayer blob={v.blob} />
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="muted mt-2 text-xs">Videos live in this browser's storage. Use “Save video file” to keep a copy on disk, or include videos in a backup from Settings.</p>
    </section>
  );
}
