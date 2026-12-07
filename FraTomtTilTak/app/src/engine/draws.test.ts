import { describe, expect, it } from 'vitest';
import { DRAW_COUNT, drawAll, SLOTS, slots } from './draws';

// Example (i) in simulation-rules.md §4: seed 115 (the group number), compared to 4 decimals.
const example115 = [
  0.2682, 0.9728, 0.9265, 0.2672, 0.587, 0.6846, 0.047, 0.4766, 0.7998, 0.7585, 0.5543, 0.6627, 0.6074, 0.7396, 0.6515,
  0.5104, 0.4384,
];

describe('R15 drawAll: one fixed table', () => {
  it('R15 seed 115 gives the 17 slots of example (i), to 4 decimals, in order', () => {
    const draws = drawAll(115);
    expect(draws).toHaveLength(17);
    draws.forEach((u, i) => {
      expect(u, `slot ${i}`).toBeCloseTo(example115[i], 4);
    });
  });

  it('R15 two calls with the same seed give identical tables (FR-30)', () => {
    expect(drawAll(115)).toEqual(drawAll(115));
  });

  it('R15 a different seed gives a different table', () => {
    expect(drawAll(116)).not.toEqual(drawAll(115));
  });

  it('R15 every value is in [0, 1)', () => {
    for (const seed of [0, 1, 115, 2 ** 32 - 1]) {
      for (const u of drawAll(seed)) {
        expect(u).toBeGreaterThanOrEqual(0);
        expect(u).toBeLessThan(1);
      }
    }
  });

  it('R15 a seed outside the integers 0 to 2^32 − 1 throws instead of colliding with another seed', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, -1, 1.5, 2 ** 32]) {
      expect(() => drawAll(bad), String(bad)).toThrow(RangeError);
    }
    expect(() => drawAll(0)).not.toThrow();
    expect(() => drawAll(2 ** 32 - 1)).not.toThrow();
  });

  it('AD-2 the table is frozen, so no rule can overwrite a slot', () => {
    const draws = drawAll(115) as number[];
    expect(Object.isFrozen(draws)).toBe(true);
    expect(() => {
      draws[0] = 0.5;
    }).toThrow();
  });
});

describe('R15 slot groups', () => {
  it('R15 the groups are deviation 0–4, risk 5–8, reliability 9–14, opportunity 15–16, with no gaps', () => {
    expect(SLOTS).toEqual({
      deviation: { start: 0, count: 5 },
      risk: { start: 5, count: 4 },
      reliability: { start: 9, count: 6 },
      opportunity: { start: 15, count: 2 },
    });
    let next = 0;
    for (const { start, count } of Object.values(SLOTS)) {
      expect(start).toBe(next);
      next = start + count;
    }
    expect(DRAW_COUNT).toBe(next);
  });

  it('R15 slots() reads a group, e.g. the risks of example (i)', () => {
    const risk = slots(drawAll(115), 'risk');
    expect(risk).toHaveLength(4);
    expect(risk[1]).toBeCloseTo(0.047, 4); // E5 occurs: 0.0470 < 0.40
  });

  it('AD-2 slots() is frozen too', () => {
    expect(Object.isFrozen(slots(drawAll(115), 'deviation'))).toBe(true);
  });
});
