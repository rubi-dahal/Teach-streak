// Countdown timer that keeps correct time when the tab is in the background or
// the page is reloaded: it stores timestamps, not tick counts.
import { useCallback, useEffect, useRef, useState } from 'react';

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || null;
  } catch {
    return null;
  }
}

/**
 * @param {string} key       localStorage key (unique per challenge + day)
 * @param {number} duration  total time in ms
 * @param {() => void} onDone called once when the countdown reaches zero
 */
export function useTimer(key, duration, onDone) {
  const [state, setState] = useState(() => read(key) || { startedAt: null, elapsedBefore: 0, finished: false });
  const [now, setNow] = useState(Date.now());
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    setState(read(key) || { startedAt: null, elapsedBefore: 0, finished: false });
  }, [key]);

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);

  const running = state.startedAt !== null;
  const elapsed = Math.min(duration, state.elapsedBefore + (running ? now - state.startedAt : 0));
  const remaining = duration - elapsed;

  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => setNow(Date.now()), 250);
    const onVis = () => setNow(Date.now());
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [running]);

  useEffect(() => {
    if (running && remaining <= 0 && !state.finished) {
      setState({ startedAt: null, elapsedBefore: duration, finished: true });
      doneRef.current?.();
    }
  }, [running, remaining, state.finished, duration]);

  const start = useCallback(() => {
    setNow(Date.now());
    setState((s) => (s.startedAt !== null || s.finished ? s : { ...s, startedAt: Date.now() }));
  }, []);

  const pause = useCallback(() => {
    setState((s) => (s.startedAt === null ? s : { ...s, startedAt: null, elapsedBefore: s.elapsedBefore + (Date.now() - s.startedAt) }));
  }, []);

  const reset = useCallback(() => setState({ startedAt: null, elapsedBefore: 0, finished: false }), []);

  return { running, elapsed, remaining, finished: state.finished, start, pause, reset };
}
