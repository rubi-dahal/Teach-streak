// Saved videos live in IndexedDB on this device (never uploaded).
// Each record: { id, challengeId, date, topic, mime, size, durationSec, createdAt, blob }
// localStorage is far too small for video, IndexedDB can hold gigabytes.

const DB_NAME = 'teachstreak-videos';
const STORE = 'videos';
let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('challengeId', 'challengeId');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const store = t.objectStore(STORE);
        let result;
        Promise.resolve(fn(store)).then((r) => (result = r));
        t.oncomplete = () => resolve(result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error || new Error('Transaction aborted'));
      }),
  );
}

const reqToPromise = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

/** Ask the browser not to evict our storage when the disk gets full. */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      return await navigator.storage.persist();
    }
    return true;
  } catch {
    return false;
  }
}

export async function storageEstimate() {
  try {
    return (await navigator.storage?.estimate?.()) || null;
  } catch {
    return null;
  }
}

export async function saveVideo(record) {
  await tx('readwrite', (s) => s.put({ createdAt: new Date().toISOString(), ...record, size: record.blob.size }));
  requestPersistentStorage();
  return record.id;
}

export async function getVideo(id) {
  return tx('readonly', (s) => reqToPromise(s.get(id)));
}

export async function deleteVideo(id) {
  return tx('readwrite', (s) => s.delete(id));
}

/** All videos (optionally for one challenge), newest first. */
export async function listVideos(challengeId) {
  const all = await tx('readonly', (s) =>
    reqToPromise(challengeId ? s.index('challengeId').getAll(challengeId) : s.getAll()),
  );
  return (all || []).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt)));
}

export async function deleteVideosForChallenge(challengeId) {
  const vids = await listVideos(challengeId);
  await Promise.all(vids.map((v) => deleteVideo(v.id)));
}

export async function clearVideos() {
  return tx('readwrite', (s) => s.clear());
}

export function extensionFor(mime = '') {
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('ogg')) return 'ogv';
  return 'webm';
}

export function videoFileName(rec) {
  const slug = String(rec.topic || 'video')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
  return `teachstreak-${rec.date}-${slug || 'video'}.${extensionFor(rec.mime)}`;
}

/**
 * Save a video file to the user's disk. Uses the "Save as" picker where the
 * browser supports it (Chrome/Edge), otherwise a normal download.
 */
export async function downloadVideo(rec) {
  const name = videoFileName(rec);
  if (window.showSaveFilePicker) {
    try {
      const ext = extensionFor(rec.mime);
      const handle = await window.showSaveFilePicker({
        suggestedName: name,
        types: [{ description: 'Video', accept: { [rec.mime.split(';')[0] || 'video/webm']: [`.${ext}`] } }],
      });
      const w = await handle.createWritable();
      await w.write(rec.blob);
      await w.close();
      return 'saved';
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled';
      // fall through to a normal download
    }
  }
  const url = URL.createObjectURL(rec.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'downloaded';
}

// --- export / import helpers (videos as base64 inside the backup JSON) ---

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export function base64ToBlob(b64, mime) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function formatBytes(n = 0) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
