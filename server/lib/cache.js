// Tiny file-backed cache: one topic result per day per challenge.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '..', '.cache');
const file = path.join(dir, 'topics.json');

let store = {};
try {
  store = JSON.parse(readFileSync(file, 'utf8'));
} catch {
  store = {};
}

function persist() {
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(store));
  } catch (e) {
    console.warn('[cache] could not write cache:', e.message);
  }
}

export function getCached(key) {
  return store[key];
}

export function setCached(key, value, date) {
  store[key] = value;
  // Drop entries from previous days so the file stays small.
  for (const k of Object.keys(store)) if (!k.startsWith(date)) delete store[k];
  persist();
}
