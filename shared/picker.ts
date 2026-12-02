// Greeting copy rules from design-handoff/content/greetings.json.
import { GREETINGS, LAST_DAY } from './content';

export type TimeOfDay = 'morning' | 'day' | 'dusk' | 'night';

/** Sky and salutation by London hour: before 11 morning, 15 day, 17 dusk, then night. */
export function timeOfDay(londonHour: number): TimeOfDay {
  return londonHour < 11 ? 'morning' : londonHour < 15 ? 'day' : londonHour < 17 ? 'dusk' : 'night';
}

const SAL_KEY: Record<TimeOfDay, keyof typeof GREETINGS.salutations> = {
  morning: 'morning (before 11:00)',
  day: 'day (11:00-15:00)',
  dusk: 'dusk (15:00-17:00)',
  night: 'night (after 17:00)',
};

export function salutation(name: string, tod: TimeOfDay): string {
  return GREETINGS.salutations[SAL_KEY[tod]].replace('{name}', name);
}

/** h = fold over chars: h = (h*31 + charCode) % 997 */
export function nameHash(name: string): number {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 997;
  return h;
}

/** line index = (hash(name) + day) % 24. Consecutive days give consecutive indexes, so no repeats over 23 days. */
export function greetingIndex(name: string, day: number): number {
  return (nameHash(name) + day) % GREETINGS.lines.length;
}

export function greetingLine(name: string, day: number): string {
  return GREETINGS.lines[greetingIndex(name, day)].replace('{n}', String(day));
}

export function countdown(day: number): string {
  const left = LAST_DAY - day;
  if (day >= LAST_DAY) return GREETINGS.countdown.day25;
  if (left === 1) return GREETINGS.countdown.one;
  return GREETINGS.countdown.default.replace('{left}', String(left));
}
