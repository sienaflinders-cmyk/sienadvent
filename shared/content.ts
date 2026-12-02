// Everything friends read comes from design-handoff/content/*.json, unchanged.
// friends.json is deliberately NOT imported here: it never reaches the browser.
import slotsJson from '../design-handoff/content/slots.json';
import greetingsJson from '../design-handoff/content/greetings.json';
import introJson from '../design-handoff/content/intro.json';

export type Slot = {
  slot: string;
  sketchDay: number;
  inOrderDay: number;
  cx: number;
  top: number;
  shape: 'rect' | 'round';
};

export const SLOTS = slotsJson as Slot[];
export const GREETINGS = greetingsJson;
export const INTRO = introJson;

export const FIRST_DAY = 3;
export const LAST_DAY = 25;

/** Centre of a window on the 600x860 house, as used by the camera (Main.dc.html). */
export function slotCentre(day: number): { x: number; y: number } | null {
  const sl = SLOTS.find((s) => s.sketchDay === day);
  if (!sl) return null;
  return { x: sl.cx, y: sl.top + (sl.shape === 'round' ? 24 : 40) };
}
