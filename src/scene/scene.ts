// Sky, sun and weather values from Main.dc.html.
import type { TimeOfDay } from '../../shared/picker';

export type Weather = 'Snow' | 'Clear' | 'Fog';

export const SKY: Record<TimeOfDay, string> = { morning: '#FAF5ED', day: '#E9EFF2', dusk: '#D9BE91', night: '#53665A' };

export const SUN: Record<TimeOfDay, { x: string; y: string; z: number; c: string }> = {
  morning: { x: '12%', y: '9%', z: 64, c: '#D9BE91' },
  day: { x: '70%', y: '7%', z: 56, c: '#D9BE91' },
  dusk: { x: '62%', y: '13%', z: 92, c: '#D9A5A0' },
  night: { x: '74%', y: '8%', z: 44, c: '#FAF5ED' },
};

/** Weather cycles by day: day % 4 -> Snow, Clear, Snow, Fog. */
export const weatherFor = (day: number): Weather => (['Snow', 'Clear', 'Snow', 'Fog'] as const)[day % 4];

export const barInk = (tod: TimeOfDay) => (tod === 'night' ? '#FAF5ED' : '#53665A');

export const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  x: ((i * 53) % 100) + '%', s: 3 + ((i * 7) % 5), d: 7 + ((i * 13) % 6) + 's', dl: -((i * 17) % 9) + 's',
}));

export const STARS = Array.from({ length: 18 }, (_, i) => ({
  x: ((i * 37 + 11) % 94) + '%', y: 5 + ((i * 23) % 22) + '%', r: 2 + (i % 3), dl: -(i % 5) * 0.5 + 's',
}));
