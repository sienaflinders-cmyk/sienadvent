import { describe, expect, it } from 'vitest';
import { SLOTS } from '../shared/content';

const days = Array.from({ length: 23 }, (_, i) => i + 3);

describe('slots.json', () => {
  it('has 23 windows', () => expect(SLOTS).toHaveLength(23));

  it('sketch order covers days 3–25 exactly once', () => {
    expect(SLOTS.map((s) => s.sketchDay).sort((a, b) => a - b)).toEqual(days);
  });

  it('in-order numbering also covers days 3–25 exactly once', () => {
    expect(SLOTS.map((s) => s.inOrderDay).sort((a, b) => a - b)).toEqual(days);
  });

  it('the round gable window is always 25', () => {
    const round = SLOTS.filter((s) => s.shape === 'round');
    expect(round).toHaveLength(1);
    expect(round[0].sketchDay).toBe(25);
    expect(round[0].inOrderDay).toBe(25);
  });
});
