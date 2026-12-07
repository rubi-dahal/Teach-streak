// Daily reminder with the browser Notification API.
// Browsers only run timers while the app is open (or installed as a PWA tab),
// so the reminder fires while TeachStreak is open in a tab.

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function askPermission() {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export function notify(title, body) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  try {
    const n = new Notification(title, { body, icon: '/icon.svg', tag: 'teachstreak-reminder' });
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

/** ms until the next HH:MM (today if still ahead, else tomorrow). */
export function msUntil(time, now = new Date()) {
  const [h, m] = time.split(':').map(Number);
  const next = new Date(now);
  next.setHours(h, m, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next - now;
}
