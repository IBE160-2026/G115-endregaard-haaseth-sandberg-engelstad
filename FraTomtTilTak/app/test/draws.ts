// A draw table built from what a worked example states (deviations, risk draws, slots 15–16) instead of
// a seed. Used by src/engine/events.test.ts and worked-examples.test.ts, because examples (c), (d) and
// (g) give the seed's results, not its numbers. Outside src/, so it is not app code.
import { params } from '../src/engine/data/params';
import { DRAW_COUNT, type Draws, SLOTS } from '../src/engine/draws';

type Deviation = (typeof params.S24.value)[number];

export interface DrawSpec {
  /** R16: the deviation in % for parts 2 to 6, each one of S24's values. */
  deviations: readonly Deviation[];
  /** R17: the four risk draws in R10 order (default: none occurs by `u < p`). */
  risk?: readonly number[];
  /** R33: slot 15 (whether) and slot 16 (which). Default 0.5 and 0.5: none at n = 3, and O2. */
  opportunity?: readonly [number, number];
}

/** A frozen table of DRAW_COUNT slots; each deviation's u is the middle of its S24 interval. */
export function drawTable({ deviations, risk = [0.99, 0.99, 0.99, 0.99], opportunity = [0.5, 0.5] }: DrawSpec): Draws {
  const list: readonly number[] = params.S24.value;
  const u = Array.from({ length: DRAW_COUNT }, () => 0.5);
  deviations.forEach((d, i) => {
    const index = list.indexOf(d);
    if (index < 0) throw new Error(`Not an S24 deviation: ${d}`);
    u[SLOTS.deviation.start + i] = (index + 0.5) / list.length;
  });
  risk.forEach((r, i) => {
    u[SLOTS.risk.start + i] = r;
  });
  u[SLOTS.opportunity.start] = opportunity[0];
  u[SLOTS.opportunity.start + 1] = opportunity[1];
  return Object.freeze(u);
}
