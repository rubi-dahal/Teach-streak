// Endless streak engine.
// Rules:
//  - Completing on consecutive days adds 1.
//  - One rest day ("freeze") per week (Mon-Sun, the week of the missed day)
//    bridges a single missed day without breaking the streak.
//  - Missing two days in a row (or one day with no freeze left) resets the
//    current streak to 0. Best streak and total days are never reduced.
//  - There is no end date.
import { addDays, daysBetween, weekStart } from './dates.js';

export const MILESTONES = [7, 30, 90, 180, 365];

/**
 * Compute streak stats from the list of completed day keys.
 * Derived from history (not incremented), so it is always correct after
 * import, edits or the app being closed for days.
 */
export function computeStreak(completedDates, today) {
  const days = [...new Set(completedDates)].filter((d) => daysBetween(d, today) >= 0).sort();
  const freezeWeeks = new Set(); // weekStart keys where the freeze was used
  let streak = 0;
  let best = 0;
  let last = null;

  for (const d of days) {
    if (last === null) {
      streak = 1;
    } else {
      const gap = daysBetween(last, d);
      const missedWeek = weekStart(addDays(last, 1));
      if (gap === 1) {
        streak += 1;
      } else if (gap === 2 && !freezeWeeks.has(missedWeek)) {
        freezeWeeks.add(missedWeek);
        streak += 1;
      } else {
        streak = 1;
      }
    }
    best = Math.max(best, streak);
    last = d;
  }

  let current = 0;
  let usingFreeze = false;
  let gapToToday = null;
  if (last) {
    gapToToday = daysBetween(last, today);
    if (gapToToday <= 1) {
      current = streak;
    } else if (gapToToday === 2 && !freezeWeeks.has(weekStart(addDays(last, 1)))) {
      // Yesterday was missed but this week's freeze covers it, if today gets done.
      current = streak;
      usingFreeze = true;
    }
  }

  const thisWeek = weekStart(today);
  return {
    currentStreak: current,
    bestStreak: best,
    totalDays: days.length,
    lastCompletedDate: last,
    doneToday: gapToToday === 0,
    usingFreeze, // streak is alive only thanks to an unused freeze; do today to keep it
    freezeAvailableThisWeek: !freezeWeeks.has(thisWeek) && !usingFreeze,
    freezesUsedThisWeek: freezeWeeks.has(thisWeek) || usingFreeze ? 1 : 0,
    freezeWeeks: [...freezeWeeks],
  };
}

/** Milestones reached (by best streak) and the next one to aim for. */
export function milestones(bestStreak, currentStreak = bestStreak) {
  return {
    earned: MILESTONES.filter((m) => bestStreak >= m),
    next: MILESTONES.find((m) => currentStreak < m) ?? null,
  };
}

/** The milestone hit exactly by this streak value, if any (for a celebration). */
export function milestoneHit(streak) {
  return MILESTONES.includes(streak) ? streak : null;
}
