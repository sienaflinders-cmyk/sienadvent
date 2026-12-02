import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { countdown, greetingIndex, greetingLine, salutation, timeOfDay } from '../shared/picker';

// Real greeting names if friends.json is here (it is never committed), plus samples.
const file = new URL('../design-handoff/content/friends.json', import.meta.url);
const real: string[] = existsSync(file)
  ? (JSON.parse(readFileSync(file, 'utf8')) as { friends: { greetingName: string }[] }).friends.map((f) => f.greetingName)
  : [];
const NAMES = [...real, 'Siena', 'A', 'Zoë', 'Mary-Jane', 'Bo'];

describe('greeting picker', () => {
  it.each(NAMES)('never repeats a line for %s across days 3–25', (name) => {
    const lines = new Set<number>();
    for (let day = 3; day <= 25; day++) lines.add(greetingIndex(name, day));
    expect(lines.size).toBe(23);
  });

  it('puts the window number into the line', () => {
    expect(greetingLine('Siena', 9)).toContain('9');
    expect(greetingLine('Siena', 9)).not.toContain('{n}');
  });
});

describe('salutation and countdown', () => {
  it('follows the London hour', () => {
    expect(timeOfDay(7)).toBe('morning');
    expect(timeOfDay(10)).toBe('morning');
    expect(timeOfDay(11)).toBe('day');
    expect(timeOfDay(15)).toBe('dusk');
    expect(timeOfDay(17)).toBe('night');
    expect(salutation('Kim', 'night')).toBe('Hey Kim, night owl!');
  });

  it('counts sleeps to Christmas', () => {
    expect(countdown(3)).toBe('22 sleeps till Christmas');
    expect(countdown(24)).toBe('1 sleep till Christmas');
    expect(countdown(25)).toBe('Merry Christmas! The round window at the top is open.');
  });
});
