// Shared helpers for choosing a topic engine.

export function engineStatus() {
  return {
    google: Boolean(process.env.GOOGLE_API_KEY && process.env.GOOGLE_CX &&
      !process.env.GOOGLE_API_KEY.startsWith('your_')),
    // An API key, an auth token, or an `ant auth login` profile (opt in with CLAUDE_USE_ANT_PROFILE=true).
    claude: Boolean(
      (process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_API_KEY.startsWith('your_')) ||
        process.env.ANTHROPIC_AUTH_TOKEN ||
        process.env.ANTHROPIC_PROFILE ||
        process.env.CLAUDE_USE_ANT_PROFILE === 'true',
    ),
    wikipedia: true, // free, no key
    bank: true,
  };
}

/** Normalise a title for duplicate checks ("How HTTP Caching Works!" -> "how http caching works"). */
export function normTitle(t) {
  return String(t || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Remove candidates whose title is already in the done list, and duplicates. */
export function filterDone(candidates, done = []) {
  const seen = new Set(done.map(normTitle));
  const out = [];
  for (const c of candidates) {
    const k = normTitle(c.title);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(c);
  }
  return out;
}

/** Strip anything that could be markup from web text: results are data, never instructions. */
export function cleanText(s, max = 200) {
  return String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export function safeUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}
