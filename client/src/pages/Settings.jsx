import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { getHealth } from '../lib/api.js';
import { askPermission, notificationsSupported, notify } from '../lib/reminders.js';
import { listVideos, saveVideo, blobToBase64, base64ToBlob, formatBytes, storageEstimate, requestPersistentStorage } from '../lib/videoStore.js';
import { todayKey } from '../lib/dates.js';
import { PageHeader, Notice } from '../components/ui.jsx';

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export default function Settings() {
  const { state, setSettings, replaceAll, resetAll } = useStore();
  const s = state.settings;
  const [health, setHealth] = useState(null);
  const [healthErr, setHealthErr] = useState('');
  const [msg, setMsg] = useState(null);
  const [withVideos, setWithVideos] = useState(false);
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState(null);
  const [persisted, setPersisted] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    setHealth(null);
    setHealthErr('');
    getHealth(s.serverUrl).then(setHealth).catch((e) => setHealthErr(e.message));
  }, [s.serverUrl]);

  useEffect(() => {
    storageEstimate().then(setUsage);
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {});
  }, []);

  const toggleReminders = async (on) => {
    if (on) {
      const p = await askPermission();
      if (p !== 'granted') {
        setMsg({ tone: 'error', text: p === 'unsupported' ? 'This browser does not support notifications.' : 'Notifications are blocked. Allow them in your browser settings for this site.' });
        return;
      }
    }
    setSettings({ remindersEnabled: on });
    setMsg({ tone: 'success', text: on ? `Daily reminder set for ${s.reminderTime} (fires while TeachStreak is open in a tab).` : 'Reminder turned off.' });
  };

  const exportData = async () => {
    setBusy(true);
    try {
      const backup = { app: 'teachstreak', exportedAt: new Date().toISOString(), data: state };
      if (withVideos) {
        const vids = await listVideos();
        backup.videos = await Promise.all(vids.map(async ({ blob, ...meta }) => ({ ...meta, data: await blobToBase64(blob) })));
      }
      download(`teachstreak-backup-${todayKey()}${withVideos ? '-with-videos' : ''}.json`, JSON.stringify(backup));
      setMsg({ tone: 'success', text: `Backup downloaded${withVideos ? ` with ${backup.videos.length} videos` : ''}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: `Export failed: ${e.message}` });
    } finally {
      setBusy(false);
    }
  };

  const importData = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const json = JSON.parse(await file.text());
      const data = json.app === 'teachstreak' ? json.data : json;
      if (!data || !Array.isArray(data.challenges)) throw new Error('This does not look like a TeachStreak backup.');
      if (!confirm('Replace all current data with this backup?')) return;
      let restored = 0;
      for (const v of json.videos || []) {
        const { data: b64, ...meta } = v;
        await saveVideo({ ...meta, blob: base64ToBlob(b64, meta.mime || 'video/webm') });
        restored++;
      }
      replaceAll(data);
      setMsg({ tone: 'success', text: `Backup restored${restored ? ` with ${restored} videos` : ''}.` });
    } catch (e) {
      setMsg({ tone: 'error', text: `Import failed: ${e.message}` });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const engineOk = (k) => health?.engines?.[k];

  return (
    <div>
      <PageHeader title="Settings" />
      <div className="px-4 lg:columns-2 lg:gap-6 lg:px-0 [&>*]:mb-4 lg:[&>*]:mb-6">
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

        <section className="card space-y-3">
          <h2 className="font-bold">Appearance</h2>
          <div className="grid grid-cols-3 gap-2">
            {['light', 'dark', 'system'].map((t) => (
              <button key={t} onClick={() => setSettings({ theme: t })} className={`rounded-2xl border-2 px-3 py-2.5 transition text-sm capitalize ${s.theme === t ? 'border-lavender-300 bg-lavender-100 font-semibold text-lavender-900 dark:border-lavender-500/60 dark:bg-lavender-400/15 dark:text-lavender-100' : 'border-mist-200 bg-white/60 hover:border-lavender-200 dark:border-mist-700 dark:bg-mist-900/40'}`}>
                {t}
              </button>
            ))}
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">Daily reminder</h2>
          <div className="flex items-center gap-3">
            <input type="time" className="input w-36" value={s.reminderTime} onChange={(e) => setSettings({ reminderTime: e.target.value })} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={s.remindersEnabled} onChange={(e) => toggleReminders(e.target.checked)} disabled={!notificationsSupported()} />
              Enabled
            </label>
            {s.remindersEnabled && (
              <button className="btn-ghost min-h-9 px-2 text-xs" onClick={() => notify('TeachStreak', 'This is how your reminder will look.')}>Test</button>
            )}
          </div>
          <p className="muted text-xs">Browsers only deliver it while TeachStreak is open (a pinned tab works well).</p>
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">Topic engine</h2>
          <select className="input" value={s.apiMode} onChange={(e) => setSettings({ apiMode: e.target.value })}>
            <option value="claude">Claude with web search {health && !engineOk('claude') ? '(needs API key, uses Wikipedia until then)' : ''}</option>
            <option value="google">Google Programmable Search {health && !engineOk('google') ? '(needs API key, uses Wikipedia until then)' : ''}</option>
            <option value="wikipedia">Wikipedia (free, no key)</option>
            <option value="bank">Offline topic bank</option>
          </select>
          <div className="text-xs">
            {healthErr ? (
              <span className="text-butter-700 dark:text-butter-300">Server not reachable ({healthErr}). Topics come from the built-in offline bank.</span>
            ) : health ? (
              <span className="muted">
                Server online · Claude: {engineOk('claude') ? '✓' : '✗'} · Google: {engineOk('google') ? '✓' : '✗'} · Wikipedia: ✓ · Offline bank: ✓
              </span>
            ) : (
              <span className="muted">Checking server…</span>
            )}
          </div>
          <div>
            <label className="label" htmlFor="srv">Server URL</label>
            <input id="srv" className="input" placeholder="(same origin — leave empty in development)" value={s.serverUrl} onChange={(e) => setSettings({ serverUrl: e.target.value.trim() })} />
          </div>
          <p className="muted text-xs">API keys live only in the server's .env file, never in the browser. Engines without keys fall back to the offline bank automatically.</p>
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">Video storage</h2>
          <p className="muted text-sm">
            {usage?.quota ? `Using ${formatBytes(usage.usage)} of ${formatBytes(usage.quota)} available to this site.` : 'Storage usage unavailable in this browser.'}
            {persisted === true && ' Storage is persistent (the browser will not clear it automatically).'}
          </p>
          {persisted === false && (
            <button className="btn-secondary" onClick={async () => setPersisted(await requestPersistentStorage())}>Protect my videos from automatic cleanup</button>
          )}
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">Backup</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={withVideos} onChange={(e) => setWithVideos(e.target.checked)} />
            Include videos (much larger file)
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={exportData} disabled={busy}>{busy ? 'Working…' : 'Export JSON'}</button>
            <button className="btn-secondary" onClick={() => fileRef.current?.click()} disabled={busy}>Import JSON</button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => importData(e.target.files?.[0])} />
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold text-rose-700 dark:text-rose-300">Danger zone</h2>
          <button
            className="btn-danger"
            onClick={async () => {
              if (confirm('Delete ALL challenges, days and saved videos on this device?') && confirm('Really? Export a backup first if unsure.')) {
                await resetAll();
                setMsg({ tone: 'success', text: 'Everything was reset.' });
              }
            }}
          >
            Reset everything
          </button>
        </section>
        <p className="muted pb-4 text-center text-xs">TeachStreak · Learn one topic. Teach it in 5 minutes. Never break the streak.</p>
      </div>
    </div>
  );
}
