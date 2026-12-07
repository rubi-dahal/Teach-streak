import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';

// Use the same PORT as the API server (server/.env), so it is set in one place.
function apiPort() {
  try {
    const env = readFileSync(new URL('../server/.env', import.meta.url), 'utf8');
    const m = env.match(/^\s*PORT\s*=\s*(\d+)/m);
    if (m) return m[1];
  } catch {
    /* no .env yet */
  }
  return '4100';
}
const API = `http://localhost:${apiPort()}`;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    open: true, // open the app in the browser when `npm run dev` starts
    // In dev, /api calls go to the Express server so no CORS or URLs are needed.
    proxy: { '/api': API },
  },
  preview: {
    port: 4173,
    open: true,
    proxy: { '/api': API },
  },
  build: { chunkSizeWarningLimit: 1000 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
});
