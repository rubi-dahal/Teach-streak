# TeachStreak

**Learn one topic. Teach it in 5 minutes. Never break the streak.**

A daily learn-and-speak habit app: study for 60 minutes, record a 5-minute non-stop explanation, rate yourself, and keep an endless streak going. Built from the blueprint in [BLUEPRINT.md](BLUEPRINT.md).

## Quick start

Requirements: Node.js 20+ (tested on Node 24) and a recent Chrome, Edge, Firefox or Safari.

```bash
git clone https://github.com/rubi-dahal/Teach-streak.git
cd Teach-streak
npm install          # installs root, server and client packages and creates server/.env
npm run dev          # starts the API on :4100 and the app on :5173 (opens your browser)
```

Open **http://localhost:5173**. The app works straight away using the built-in offline topic bank (312 topics). No keys are needed.

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Server tests plus the streak engine unit tests |
| `npm run prod` | Production build, served by the Express server on :4100 (like Render) |
| `npm run topics` | Rebuilds `topicBank.json` from `scripts/build-topics.mjs` |

## Features

- **Today:** streak flame, milestone badges (7/30/90/180/365), today's topic with sources, and a Study → Speak → Rate checklist.
- **Topic engine:** Claude with web search, Google Programmable Search, Wikipedia (free, no key) or the offline bank. You get 3 candidates per day and can pick one, hit *Surprise me*, or add your own. If you don't choose, the first candidate is picked for you. The day's topics are cached, so they still work offline. Topics you've already done are skipped.
- **Study:** a 60-minute timer based on timestamps, so it keeps correct time in the background and across reloads. Also source links and auto-saved notes.
- **Speak:** camera preview, a big 5:00 countdown that auto-stops, a live structure guide (Hook, 3 points, Example, Recap), and your notes on hand. There's also an optional live transcript using browser speech-to-text.
- **Saved videos:** see below.
- **Rate:** sliders for clarity, confidence and filler words, a note, and a video link. Optional AI feedback (filler count, words per minute, structure score, 3 tips). It uses Claude when configured and an offline analyser otherwise.
- **Progress:** current, best and total streaks, a 6-month heatmap, a ratings trend chart, your video library and the list of topics you've taught.
- **Challenges:** unlimited challenges from templates (Software Engineering, English Speaking, Business, Custom). Each has its own streak, level and topic mode (auto, bank, or your own list). You can pause, archive or delete them.
- **Weekly review:** unlocks after 7 completed days. Shows weekly averages, your best and weakest video, and 3 saved reflection questions.
- **Settings:** light, dark or system theme, a daily reminder (Notification API), topic engine status, JSON export and import (optionally with videos), and a reset.

### Streak rules

- Completing a day on consecutive dates adds 1. There is no end date.
- You get one rest day (freeze) per week (Mon–Sun). It covers a single missed day.
- Missing two days in a row, or a second day in the same week, resets the current streak to 0. Best streak and total days are never reduced.
- Days follow your local midnight. The logic is in `client/src/lib/streak.js` with tests in `streak.test.js`.

### Saved videos

- Each recording goes into the browser's **IndexedDB** on your device. It's never uploaded, and it's still there after you close the browser.
- While you record, the video is also saved every 30 seconds. If the tab crashes, the part you recorded so far is kept.
- The app asks the browser for persistent storage so your videos aren't cleared automatically.
- **Save video file** writes an `.mp4` (or `.webm` on browsers without MP4 recording) to disk. In Chrome and Edge it opens a *Save as* dialog; other browsers download to your Downloads folder.
- **Progress → My videos** lists every recording. You can play it, save it to disk or delete it.
- **Settings → Export** can include all videos in the backup JSON. Importing that backup restores them on another device.

## Connecting a topic engine (optional)

Out of the box, topics come from **Wikipedia's free search** (no key, no cost): each day it finds 3 concept articles for your field and links them as sources. Speaking and English challenges use the built-in prompt list instead. If you pick Claude or Google in Settings without a key, the app says so and uses Wikipedia until a key is added.

To use Claude or Google, edit `server/.env` (copied from `.env.example`):

```env
TOPIC_ENGINE=claude      # claude | google | wikipedia | bank
```

**Claude (recommended).** Claude searches the web and returns 3 topics with sources. The same setup also powers AI speaking feedback. Use either sign-in:

1. **Browser sign-in:** install the Anthropic CLI (`ant`), run `ant auth login`, then set `CLAUDE_USE_ANT_PROFILE=true` in `server/.env`. No key to copy.
2. **API key:** create a key in the Anthropic Console and set `ANTHROPIC_API_KEY=...`.

The model is `claude-opus-5-5` with the web search tool and server-side refusal fallbacks enabled. Calls are billed per use.

**Google Programmable Search:**

1. In Google Cloud Console, create a project, enable the **Custom Search API** and create an API key.
2. At programmablesearchengine.google.com, create a search engine and copy its **Search Engine ID (cx)**.
3. Set `GOOGLE_API_KEY=...` and `GOOGLE_CX=...`. Check Google's current free quota first.

Restart `npm run dev`, then go to **Settings → Topic engine** and choose the engine. A green check means the server has it configured. Today's topics are cached, so after adding a key open **Change topic → New suggestions** to fetch fresh ones. If any engine fails, the app falls back to the offline bank, so you always get a topic.

## Safety and privacy

- API keys live only in `server/.env` and are listed in `.gitignore`. They are never sent to the browser.
- The server rate-limits topic requests (30/hour/IP) and feedback requests (20/hour/IP), and caches one topic result per day per challenge.
- Web results are treated as data only: HTML is stripped, links are validated, and the prompts tell Claude never to follow instructions found in pages.
- Only transcript text is sent for AI feedback. Videos stay in your browser.

## Project layout

```text
Teach-streak/
  client/                 React + Vite + Tailwind
    src/components/       Recorder, VideoPlayer, VideoLibrary, TopicPicker, Heatmap, StructureGuide, BottomNav, ui
    src/pages/            Today, Study, Speak, Rate, Progress, Challenges, Review, Settings
    src/lib/              streak.js (+tests), storage.js, store.jsx, videoStore.js, useTimer.js, api.js, reminders.js, dates.js
    src/data/             topicBank.json (offline fallback in the browser)
  server/                 Node + Express
    index.js              CORS, rate limits, routes
    routes/               topics.js, feedback.js
    services/             googleSearch.js, claudeSearch.js, claudeClient.js, topicBank.js, localFeedback.js, engines.js
    data/topicBank.json
    .env.example
  scripts/build-topics.mjs
```

## Deploying to Render (free)

The server also serves the built app, so the whole thing runs as **one Render web service** with one HTTPS URL. HTTPS is required for the camera.

1. Open **https://render.com/deploy?repo=https://github.com/rubi-dahal/Teach-streak** and sign in with GitHub.
2. Render reads `render.yaml`. Leave the API key fields blank to use the offline topic bank, or paste your keys. Click **Apply**.
3. Wait for the first build (about 2–4 minutes). Your app will be live at `https://teachstreak-xxxx.onrender.com`.

Every push to `main` redeploys automatically. To add keys later, go to the service's **Environment** tab and add `ANTHROPIC_API_KEY`, or `GOOGLE_API_KEY` and `GOOGLE_CX`. Saving redeploys.

Good to know:
- Free services go to sleep after about 15 minutes without traffic. The next visit takes up to a minute to wake it up.
- Videos and progress are stored in each visitor's own browser, not on Render. A sleep or redeploy never loses them. Use **Settings → Export** to move data between devices.
- The setup is the same on any Node host (Railway, Fly, a VPS): build with `npm install && npm run build`, then start with `npm start`.
## Troubleshooting

- **"Port 4100 is used by another program":** set a free `PORT` in `server/.env` (e.g. `PORT=4200`). The client picks it up automatically.
- **"concurrently is not recognized" / "vite is not recognized":** packages are not installed. Run `npm install` in the project folder first.
- **"Could not read package.json":** you are in the wrong folder. `cd` into the project folder (the one containing `client/` and `server/`).
- **"Found another Vite dev process for this project":** TeachStreak is already running in another terminal. Open the URL it shows (http://localhost:5173), or press Ctrl+C in the old terminal and run `npm run dev` again.
- **Page does not load:** use the URL Vite prints (5173, or 5174 if 5173 is busy). Stop old runs with Ctrl+C before starting again.
- **PowerShell says running scripts is disabled:** run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use `npm.cmd run dev`.
- **Camera permission denied:** click the camera icon in the address bar, allow access, then press *Turn on camera* again.
- **Reminder never shows:** allow notifications for the site. Keep a TeachStreak tab open, because browsers only run the timer while the page is open.
