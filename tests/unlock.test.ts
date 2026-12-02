import { describe, expect, it } from 'vitest';
import { currentDay, isOpen, secondsUntilNextUnlock, secondsUntilOpen, unlockTime } from '../shared/london';

// December is GMT, so 07:00 London = 07:00 UTC.
const at = (iso: string) => new Date(iso);

describe('unlock at 07:00 London', () => {
  it('window n unlocks at exactly n December 07:00 London', () => {
    expect(unlockTime(3).toISOString()).toBe('2026-12-03T07:00:00.000Z');
    expect(unlockTime(25).toISOString()).toBe('2026-12-25T07:00:00.000Z');
  });

  it('window 3 is shut one second before 07:00 and open at 07:00', () => {
    expect(isOpen(3, at('2026-12-03T06:59:59Z'))).toBe(false);
    expect(isOpen(3, at('2026-12-03T07:00:00Z'))).toBe(true);
  });

  it('counts down the seconds to opening', () => {
    expect(secondsUntilOpen(3, at('2026-12-03T06:59:59Z'))).toBe(1);
    expect(secondsUntilOpen(3, at('2026-12-02T19:00:00Z'))).toBe(12 * 3600);
    expect(secondsUntilOpen(3, at('2026-12-03T07:00:01Z'))).toBe(0);
  });

  it('the current day is 2 before launch, then follows 07:00 each morning', () => {
    expect(currentDay(at('2026-12-02T21:00:00Z'))).toBe(2);
    expect(currentDay(at('2026-12-03T06:59:59Z'))).toBe(2);
    expect(currentDay(at('2026-12-03T07:00:00Z'))).toBe(3);
    // Just after midnight on the 4th it is still day 3 until 07:00.
    expect(currentDay(at('2026-12-04T00:30:00Z'))).toBe(3);
    expect(currentDay(at('2026-12-04T07:00:00Z'))).toBe(4);
  });

  it('stays at 25 after Christmas and has no next unlock', () => {
    expect(currentDay(at('2026-12-25T07:00:00Z'))).toBe(25);
    expect(currentDay(at('2027-01-02T12:00:00Z'))).toBe(25);
    expect(secondsUntilNextUnlock(at('2026-12-26T09:00:00Z'))).toBeNull();
  });

  it('seconds until the next unlock point at tomorrow 07:00', () => {
    expect(secondsUntilNextUnlock(at('2026-12-03T07:00:00Z'))).toBe(24 * 3600);
    expect(secondsUntilNextUnlock(at('2026-12-24T07:00:00Z'))).toBe(24 * 3600);
  });

  it('does not depend on the phone/computer time zone', () => {
    // Midnight in Sydney on the 3rd is still 2 December in London.
    expect(currentDay(at('2026-12-02T13:00:00Z'))).toBe(2);
  });
});
