// TeachStreak backend: a small proxy that keeps API keys off the client and
// turns Google / Claude search results into topic suggestions.
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import rateLimit from 'express-rate-limit';
import topicsRouter from './routes/topics.js';
import feedbackRouter from './routes/feedback.js';
import { engineStatus } from './services/engines.js';

// Ignore placeholder values copied from .env.example (a placeholder API key
// would otherwise shadow an `ant auth login` profile).
for (const k of ['ANTHROPIC_API_KEY', 'GOOGLE_API_KEY', 'GOOGLE_CX']) {
  if (process.env[k]?.startsWith('your_')) delete process.env[k];
}

const app = express();
const PORT = Number(process.env.PORT) || 4100;

// Behind Render's (or any) proxy: use the real client IP for rate limiting.
app.set('trust proxy', 1);

// CORS: allow configured origins plus this service's own public URL,
// otherwise any localhost origin (dev). Same-origin requests always work.
const allowed = [process.env.CORS_ORIGINS, process.env.RENDER_EXTERNAL_URL]
  .join(',')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // curl, same-origin
      if (allowed.length) return cb(null, allowed.includes(origin));
      return cb(null, /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));
    },
  }),
);
app.use(express.json({ limit: '200kb' }));

// Rate limits: topic searches cost money, so keep them modest per IP.
const topicLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many topic requests. Try again later.' },
});
const feedbackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many feedback requests. Try again later.' },
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, engines: engineStatus(), defaultEngine: process.env.TOPIC_ENGINE || 'wikipedia' });
});
app.use('/api/topics', topicLimiter, topicsRouter);
app.use('/api/feedback', feedbackLimiter, feedbackRouter);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// Production: serve the built React app from client/dist (one service, one URL).
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'client', 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  // Any other GET is a client-side route (/progress, /speak, ...): send the app.
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (path.extname(req.path)) return res.status(404).end(); // missing file, not a page
    res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('[server] unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, async (err) => {
  if (err) {
    if (err.code !== 'EADDRINUSE') {
      console.error(`Could not start the server: ${err.message}`);
      process.exit(1);
    }
    // Port taken. If it is another TeachStreak server (e.g. a second `npm run dev`), just use that one.
    try {
      const res = await fetch(`http://localhost:${PORT}/api/health`, { signal: AbortSignal.timeout(2000) });
      const body = await res.json();
      if (body?.engines?.bank) {
        console.log(`A TeachStreak server is already running on http://localhost:${PORT} — using that one.`);
        return; // the client proxy talks to the running server
      }
    } catch {
      /* not ours */
    }
    console.error(`Port ${PORT} is used by another program. Set a free PORT in server/.env (for example PORT=4200) and run again.`);
    process.exit(1);
  }
  const s = engineStatus();
  console.log(`TeachStreak server on http://localhost:${PORT}`);
  console.log(`Engines: claude=${s.claude} google=${s.google} wikipedia=${s.wikipedia} bank=${s.bank}`);
});
