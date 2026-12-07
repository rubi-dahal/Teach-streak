// Offline speaking feedback: counts filler words, pace and structure cues.
// Used when no Anthropic key is configured, and as a cross-check for Claude.

const FILLERS = ['um', 'uh', 'erm', 'er', 'ah', 'like', 'you know', 'basically', 'actually', 'literally', 'so yeah', 'kind of', 'sort of', 'i mean', 'right'];

export function countFillers(transcript) {
  const text = ` ${String(transcript).toLowerCase().replace(/[^a-z' ]+/g, ' ')} `;
  const breakdown = {};
  let total = 0;
  for (const f of FILLERS) {
    const re = new RegExp(`(?<=\\s)${f.replace(/ /g, '\\s+')}(?=\\s)`, 'g');
    const n = (text.match(re) || []).length;
    if (n) {
      breakdown[f] = n;
      total += n;
    }
  }
  return { total, breakdown };
}

export function wordCount(transcript) {
  return (String(transcript).match(/[A-Za-z0-9']+/g) || []).length;
}

export function analyzeLocally({ transcript, durationSeconds }) {
  const words = wordCount(transcript);
  const minutes = Math.max(durationSeconds || 300, 1) / 60;
  const wpm = Math.round(words / minutes);
  const fillers = countFillers(transcript);
  const t = transcript.toLowerCase();

  const structure = {
    hook: /\b(why|imagine|have you ever|question|matters|today i)\b/.test(t.slice(0, 600)),
    points: /\b(first|second|third|next|another|finally)\b/.test(t),
    example: /\b(for example|for instance|example|let's say|imagine)\b/.test(t),
    recap: /\b(to sum up|in summary|to recap|recap|in short|takeaway|to conclude)\b/.test(t),
  };
  const structureScore = Object.values(structure).filter(Boolean).length;

  const tips = [];
  if (fillers.total > 10) tips.push(`Cut filler words: you used ${fillers.total}. Pause silently instead of saying "${Object.keys(fillers.breakdown)[0]}".`);
  if (wpm > 170) tips.push(`Slow down: ${wpm} words per minute is fast. Aim for 130-160.`);
  if (wpm < 110 && words > 0) tips.push(`Pick up the pace a little: ${wpm} words per minute. Aim for 130-160.`);
  if (!structure.hook) tips.push('Open with a hook: a question or why the topic matters.');
  if (!structure.example) tips.push('Add a concrete example ("For example...").');
  if (!structure.recap) tips.push('Finish with a recap and one takeaway.');
  if (!structure.points) tips.push('Signpost your points: "First... Second... Third...".');
  while (tips.length < 3) tips.push(['Keep eye contact with the camera lens.', 'Smile in the first 10 seconds; it relaxes your voice.', 'Record at the same time every day to build the habit.'][tips.length]);

  return {
    engine: 'local',
    fillerWordCount: fillers.total,
    fillerBreakdown: fillers.breakdown,
    wordsPerMinute: wpm,
    wordCount: words,
    structure,
    structureScore,
    tips: tips.slice(0, 3),
  };
}
