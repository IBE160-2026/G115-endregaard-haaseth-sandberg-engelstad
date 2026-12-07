import { describe, expect, it } from 'vitest';
import { isLit } from './building';

describe('lit rooms (story 2.12)', () => {
  const windows = Array.from({ length: 4 }, (_, side) =>
    Array.from({ length: 8 }, (_, floor) => Array.from({ length: 12 }, (_, bay) => isLit(side, floor, bay))),
  ).flat(2);

  it('lights about a third of the windows', () => {
    const share = windows.filter(Boolean).length / windows.length;
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.45);
  });

  it('keeps the same pattern every time, so rooms do not flicker when the concept changes', () => {
    expect(isLit(2, 3, 5)).toBe(isLit(2, 3, 5));
    const again = Array.from({ length: 4 }, (_, side) =>
      Array.from({ length: 8 }, (_, floor) => Array.from({ length: 12 }, (_, bay) => isLit(side, floor, bay))),
    ).flat(2);
    expect(again).toEqual(windows);
  });
});
