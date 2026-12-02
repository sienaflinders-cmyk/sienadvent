// "What day is it in London, and how long until the next 07:00 unlock?"
// Shared by the app and the Worker so they can never disagree.
import { FIRST_DAY, LAST_DAY } from './content';

export const YEAR = 2026;
export const UNLOCK_HOUR = 7;
const TZ = 'Europe/London';

const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric',
  hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
});

export type LondonParts = { year: number; month: number; day: number; hour: number; minute: number; second: number };

/** The wall-clock time in London at a given moment. */
export function londonParts(at: Date): LondonParts {
  const p: Record<string, number> = {};
  for (const { type, value } of fmt.formatToParts(at)) if (type !== 'literal') p[type] = Number(value);
  return { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute, second: p.second };
}

/** The exact moment window n unlocks: n December 07:00 London time. */
export function unlockTime(n: number): Date {
  // Start from 07:00 UTC, then correct by London's offset from UTC at that moment
  // (0 in December, but this keeps it right whatever the date).
  const guess = Date.UTC(YEAR, 11, n, UNLOCK_HOUR);
  const p = londonParts(new Date(guess));
  const offsetMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - guess;
  return new Date(guess - offsetMs);
}

/** Seconds from `now` until window n opens (0 if it is already open). */
export function secondsUntilOpen(n: number, now: Date): number {
  return Math.max(0, Math.ceil((unlockTime(n).getTime() - now.getTime()) / 1000));
}

export function isOpen(n: number, now: Date): boolean {
  return now.getTime() >= unlockTime(n).getTime();
}

/**
 * The newest window that is open right now, or FIRST_DAY - 1 (= 2) before
 * 3 December 07:00 when nothing is open yet. Never more than 25.
 */
export function currentDay(now: Date): number {
  let day = FIRST_DAY - 1;
  for (let n = FIRST_DAY; n <= LAST_DAY; n++) if (isOpen(n, now)) day = n;
  return day;
}

/** Seconds until the next 07:00 unlock, or null once window 25 is open. */
export function secondsUntilNextUnlock(now: Date): number | null {
  const next = currentDay(now) + 1;
  return next > LAST_DAY ? null : secondsUntilOpen(next, now);
}
