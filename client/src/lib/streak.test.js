import { describe, it, expect } from 'vitest';
import { computeStreak, milestones, milestoneHit } from './streak.js';
import { toDateKey, daysBetween, addDays, weekStart } from './dates.js';

// 2026-12-07 is a Monday.
const MON = '2026-12-07';

describe('dates', () => {
  it('counts days across month and year boundaries', () => {
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2); // leap year
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('is not affected by DST changes', () => {
    // US DST starts 2027-03-14, EU 2027-03-28
    expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2);
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  });

  it('uses the local calendar day, so 23:59 and 00:01 are different days', () => {
    const late = new Date(2026, 11, 7, 23, 59, 59);
    const early = new Date(2026, 11, 8, 0, 0, 1);
    expect(toDateKey(late)).toBe('2026-12-07');
    expect(toDateKey(early)).toBe('2026-12-08');
    expect(daysBetween(toDateKey(late), toDateKey(early))).toBe(1);
  });

  it('weeks start on Monday', () => {
    expect(weekStart('2026-12-07')).toBe('2026-12-07');
    expect(weekStart('2026-12-13')).toBe('2026-12-07'); // Sunday
    expect(weekStart('2026-12-14')).toBe('2026-12-14');
  });
});

describe('computeStreak', () => {
  it('starts at zero with no history', () => {
    const s = computeStreak([], MON);
    expect(s).toMatchObject({ currentStreak: 0, bestStreak: 0, totalDays: 0, doneToday: false });
  });

  it('first completed day gives a streak of 1', () => {
    expect(computeStreak([MON], MON)).toMatchObject({ currentStreak: 1, bestStreak: 1, totalDays: 1, doneToday: true });
  });

  it('consecutive days add 1 each', () => {
    const days = [0, 1, 2, 3, 4].map((n) => addDays(MON, n));
    expect(computeStreak(days, addDays(MON, 4)).currentStreak).toBe(5);
  });

  it('completing the same day twice does not double count', () => {
    expect(computeStreak([MON, MON], MON)).toMatchObject({ currentStreak: 1, totalDays: 1 });
  });

  it('streak stays alive the day after the last completion (not done yet today)', () => {
    const s = computeStreak([MON, addDays(MON, 1)], addDays(MON, 2));
    expect(s.currentStreak).toBe(2);
    expect(s.doneToday).toBe(false);
  });

  it('one missed day uses the weekly freeze and keeps the streak', () => {
    // Mon, Tue, (Wed missed), Thu
    const s = computeStreak([MON, addDays(MON, 1), addDays(MON, 3)], addDays(MON, 3));
    expect(s.currentStreak).toBe(3);
    expect(s.freezeAvailableThisWeek).toBe(false);
    expect(s.freezesUsedThisWeek).toBe(1);
  });

  it('a second missed day in the same week resets the streak', () => {
    // Mon, (Tue missed, freeze), Wed, (Thu missed, no freeze left), Fri
    const s = computeStreak([MON, addDays(MON, 2), addDays(MON, 4)], addDays(MON, 4));
    expect(s.currentStreak).toBe(1);
    expect(s.bestStreak).toBe(2);
    expect(s.totalDays).toBe(3);
  });

  it('the freeze refills in a new week', () => {
    // miss Tue of week 1 and Tue of week 2
    const days = [MON, addDays(MON, 2), addDays(MON, 3), addDays(MON, 4), addDays(MON, 5), addDays(MON, 6), addDays(MON, 7), addDays(MON, 9)];
    expect(computeStreak(days, addDays(MON, 9)).currentStreak).toBe(8);
  });

  it('two missed days in a row reset current streak to 0 but keep best and total', () => {
    const days = [0, 1, 2, 3].map((n) => addDays(MON, n)); // Mon-Thu
    const s = computeStreak(days, addDays(MON, 6)); // Sun: Fri + Sat missed
    expect(s.currentStreak).toBe(0);
    expect(s.bestStreak).toBe(4);
    expect(s.totalDays).toBe(4);
  });

  it('after a reset, completing a day starts again at 1', () => {
    const days = [0, 1, 2, 3, 6].map((n) => addDays(MON, n));
    const s = computeStreak(days, addDays(MON, 6));
    expect(s.currentStreak).toBe(1);
    expect(s.bestStreak).toBe(4);
    expect(s.totalDays).toBe(5);
  });

  it('a missed yesterday shows as alive-on-freeze until today is done', () => {
    const s = computeStreak([MON, addDays(MON, 1)], addDays(MON, 3)); // Wed missed, today Thu
    expect(s.currentStreak).toBe(2);
    expect(s.usingFreeze).toBe(true);
  });

  it('a missed yesterday with the freeze already used shows 0', () => {
    // Mon, (Tue missed -> freeze), Wed, (Thu missed), today Fri
    const s = computeStreak([MON, addDays(MON, 2)], addDays(MON, 4));
    expect(s.currentStreak).toBe(0);
    expect(s.bestStreak).toBe(2);
  });

  it('the freeze week is the week of the missed day (Sunday miss across weeks)', () => {
    // Sat 12th done, Sun 13th missed (week of Dec 7), Mon 14th done
    const s = computeStreak(['2026-12-12', '2026-12-14'], '2026-12-14');
    expect(s.currentStreak).toBe(2);
    expect(s.freezeAvailableThisWeek).toBe(true); // the new week's freeze is untouched
  });

  it('ignores dates in the future (clock changes)', () => {
    expect(computeStreak([MON, addDays(MON, 5)], MON)).toMatchObject({ currentStreak: 1, totalDays: 1 });
  });

  it('has no end date: long streaks keep growing', () => {
    const days = Array.from({ length: 400 }, (_, n) => addDays('2025-11-01', n));
    expect(computeStreak(days, days.at(-1)).currentStreak).toBe(400);
  });
});

describe('milestones', () => {
  it('lists earned milestones and the next target', () => {
    expect(milestones(31, 31)).toEqual({ earned: [7, 30], next: 90 });
    expect(milestones(400, 2)).toEqual({ earned: [7, 30, 90, 180, 365], next: 7 });
    expect(milestones(400, 400).next).toBe(null);
  });

  it('detects exact milestone hits', () => {
    expect(milestoneHit(30)).toBe(30);
    expect(milestoneHit(31)).toBe(null);
  });
});
