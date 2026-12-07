// Camera recorder: preview, Record/Stop, auto-stop at 5:00, live structure
// guide, optional live transcript. The video is saved to IndexedDB on this
// device (and saved progressively while recording so a crash does not lose it).
import { useCallback, useEffect, useRef, useState } from 'react';
import { saveVideo } from '../lib/videoStore.js';
import { formatClock } from '../lib/dates.js';
import StructureGuide from './StructureGuide.jsx';
import { Notice } from './ui.jsx';

const LIMIT_MS = 5 * 60 * 1000;
const PARTIAL_SAVE_MS = 30 * 1000;

function pickMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  const options = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  return options.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
}

const SpeechRecognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export default function Recorder({ videoId, meta, onSaved, notes }) {
  const previewRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const startRef = useRef(0);
  const lastPartialRef = useRef(0);
  const recogRef = useRef(null);
  const transcriptRef = useRef('');

  const [camOn, setCamOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [liveText, setLiveText] = useState('');
  const [useSpeech, setUseSpeech] = useState(!!SpeechRecognition);
  const [showNotes, setShowNotes] = useState(false);
  const mime = useRef(pickMime());

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamOn(false);
  }, []);

  const startCamera = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser cannot access the camera. Try Chrome, Edge, Firefox or Safari over https or localhost.');
      return;
    }
    if (mime.current === null) {
      setError('This browser does not support video recording (MediaRecorder). You can paste a video link below instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;
      setCamOn(true);
      requestAnimationFrame(() => {
        if (previewRef.current) {
          previewRef.current.srcObject = stream;
          previewRef.current.play().catch(() => {});
        }
      });
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') {
        setError('Camera or microphone permission was denied. Allow access in your browser\'s address bar (camera icon), then try again.');
      } else if (e.name === 'NotFoundError' || e.name === 'OverconstrainedError') {
        setError('No camera or microphone was found. Connect one, or paste a video link below instead.');
      } else if (e.name === 'NotReadableError') {
        setError('The camera is being used by another app. Close it and try again.');
      } else {
        setError(`Could not start the camera: ${e.message}`);
      }
    }
  };

  const persist = useCallback(
    async (partial) => {
      const type = recorderRef.current?.mimeType || mime.current || 'video/webm';
      const blob = new Blob(chunksRef.current, { type });
      if (!blob.size) return null;
      const durationSec = Math.round(Math.min(LIMIT_MS, Date.now() - startRef.current) / 1000);
      await saveVideo({ id: videoId, ...meta, mime: type, durationSec, blob, partial, transcript: transcriptRef.current.trim() });
      return { blob, durationSec, mime: type };
    },
    [videoId, meta],
  );

  const startSpeech = () => {
    if (!useSpeech || !SpeechRecognition) return;
    try {
      const r = new SpeechRecognition();
      r.continuous = true;
      r.interimResults = true;
      r.lang = navigator.language || 'en-US';
      r.onresult = (ev) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) transcriptRef.current += `${res[0].transcript.trim()} `;
          else interim += res[0].transcript;
        }
        setLiveText(`${transcriptRef.current}${interim}`);
      };
      // Chrome stops recognition after silence; restart while still recording.
      r.onend = () => {
        if (recorderRef.current?.state === 'recording' && recogRef.current === r) {
          try { r.start(); } catch { /* already started */ }
        }
      };
      r.onerror = () => {};
      r.start();
      recogRef.current = r;
    } catch {
      recogRef.current = null;
    }
  };

  const stopSpeech = () => {
    const r = recogRef.current;
    recogRef.current = null;
    try { r?.stop(); } catch { /* ignore */ }
  };

  const startRecording = () => {
    if (!streamRef.current) return;
    setError('');
    chunksRef.current = [];
    transcriptRef.current = '';
    setLiveText('');
    let rec;
    try {
      rec = new MediaRecorder(streamRef.current, {
        ...(mime.current ? { mimeType: mime.current } : {}),
        videoBitsPerSecond: 2_500_000,
      });
    } catch {
      rec = new MediaRecorder(streamRef.current);
    }
    rec.ondataavailable = (ev) => {
      if (ev.data?.size) chunksRef.current.push(ev.data);
      // Progressive save so a crash or closed tab keeps what was recorded.
      if (rec.state === 'recording' && Date.now() - lastPartialRef.current > PARTIAL_SAVE_MS) {
        lastPartialRef.current = Date.now();
        persist(true).catch(() => {});
      }
    };
    rec.onstop = async () => {
      stopSpeech();
      setRecording(false);
      setSaving(true);
      try {
        const saved = await persist(false);
        stopStream();
        if (saved) onSaved?.({ ...saved, transcript: transcriptRef.current.trim() });
      } catch (e) {
        setError(`Could not save the video on this device: ${e.message}. Free up disk space and try again.`);
      } finally {
        setSaving(false);
      }
    };
    recorderRef.current = rec;
    startRef.current = Date.now();
    lastPartialRef.current = Date.now();
    rec.start(1000);
    setRecording(true);
    setElapsed(0);
    startSpeech();
  };

  const stopRecording = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }, []);

  // Timestamp-based clock + auto-stop at 5:00.
  useEffect(() => {
    if (!recording) return undefined;
    const t = setInterval(() => {
      const ms = Date.now() - startRef.current;
      setElapsed(ms);
      if (ms >= LIMIT_MS) stopRecording();
    }, 250);
    return () => clearInterval(t);
  }, [recording, stopRecording]);

  // Leaving the page: stop recording (it still saves) and release the camera.
  useEffect(
    () => () => {
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      else streamRef.current?.getTracks().forEach((t) => t.stop());
      stopSpeech();
    },
    [],
  );

  // Warn before closing the tab mid-recording.
  useEffect(() => {
    if (!recording) return undefined;
    const h = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [recording]);

  const remaining = LIMIT_MS - elapsed;

  return (
    <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl bg-mist-900 shadow-soft dark:bg-mist-950">
        <video ref={previewRef} muted playsInline className={`aspect-video w-full -scale-x-100 object-cover ${camOn ? '' : 'hidden'}`} />
        {!camOn && (
          <div className="flex aspect-video flex-col items-center justify-center gap-3 p-6 text-center text-mist-300">
            <svg viewBox="0 0 24 24" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M15 10l5-3v10l-5-3M3 6h12v12H3z" /></svg>
            <button className="btn-primary" onClick={startCamera} disabled={saving}>{saving ? 'Saving video…' : 'Turn on camera'}</button>
          </div>
        )}
        {camOn && (
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
            <span className={`rounded-full px-3 py-1 text-sm font-bold ${recording ? 'animate-pulse bg-rose-300 text-rose-950' : 'bg-white/80 text-mist-800'}`}>
              {recording ? '● REC' : 'Preview'}
            </span>
            <span className={`rounded-2xl bg-white/80 px-3 py-1 font-mono text-3xl font-bold tabular-nums ${remaining < 30000 && recording ? 'text-rose-600' : 'text-mist-900'}`}>
              {formatClock(recording ? remaining : LIMIT_MS)}
            </span>
          </div>
        )}
        {recording && (
          <div className="absolute inset-x-0 bottom-0 h-2 bg-white/30">
            <div className="h-full rounded-r-full bg-linear-to-r from-brand-300 to-rose-300" style={{ width: `${(elapsed / LIMIT_MS) * 100}%` }} />
          </div>
        )}
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      {camOn && (
        <div className="flex flex-wrap items-center gap-2">
          {!recording ? (
            <>
              <button className="btn-danger flex-1 py-4 text-base" onClick={startRecording} disabled={saving}>● Start recording</button>
              <button className="btn-ghost" onClick={stopStream}>Camera off</button>
            </>
          ) : (
            <button className="btn-secondary flex-1 py-4 text-base" onClick={stopRecording}>■ Stop &amp; save</button>
          )}
        </div>
      )}

      {SpeechRecognition && !recording && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={useSpeech} onChange={(e) => setUseSpeech(e.target.checked)} />
          Live transcript (browser speech-to-text, used for AI feedback)
        </label>
      )}
      {recording && useSpeech && liveText && (
        <p className="muted max-h-24 overflow-y-auto rounded-2xl bg-lavender-50 p-3 text-sm dark:bg-lavender-400/10">{liveText}</p>
      )}
      </div>

      <div className="card lg:sticky lg:top-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-bold">{showNotes ? 'Your notes' : 'Structure guide'}</h2>
          {notes && (
            <button className="btn-ghost min-h-0 px-2 py-1 text-xs" onClick={() => setShowNotes((s) => !s)}>
              {showNotes ? 'Show guide' : 'Show my notes'}
            </button>
          )}
        </div>
        {showNotes ? (
          <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap font-sans text-sm">{notes}</pre>
        ) : (
          <StructureGuide elapsedSec={Math.floor(elapsed / 1000)} active={recording} />
        )}
      </div>
    </div>
  );
}
