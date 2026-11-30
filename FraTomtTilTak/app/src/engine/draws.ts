// R15 / AD-2: one seeded stream, drawn once into a fixed table before play starts.
// Rules read slots by name and never draw themselves, so no choice can shift a later number.
// An avoided risk keeps its slot. New draws are appended after the last slot; slots never move.

/** The slot groups of R15, in stream order. */
export const SLOTS = {
  /** R16: deviation for main parts 2 to 6. */
  deviation: { start: 0, count: 5 },
  /** R17: occurrence of the concept's four known risks, in R10 table order. */
  risk: { start: 5, count: 4 },
  /** R25: the AI's reliability, one per event in event order. */
  reliability: { start: 9, count: 6 },
  /** R33: whether an opportunity occurs (first), and which one (second). */
  opportunity: { start: 15, count: 2 },
} as const;

export type SlotGroup = keyof typeof SLOTS;

/** Total number of slots: the end of the last group, whichever group that is. */
export const DRAW_COUNT = Math.max(...Object.values(SLOTS).map(g => g.start + g.count));

/** The fixed table: DRAW_COUNT numbers u in [0, 1), frozen. */
export type Draws = readonly number[];

/**
 * AD-2: the mulberry32 generator from v0.5 (`ByggAPP/src/engine/game.ts` `rand` at tag `v0.5`),
 * seeded with `seed >>> 0`. Returns a function that gives the next u in [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * R15: draws every slot once, in order. The same seed always gives the same table (FR-30).
 * The seed is an integer in [0, 2^32): anything else would wrap or truncate into another seed's
 * table (NaN and 2^32 both act as 0), so it throws instead (programmer error; the shell picks it).
 */
export function drawAll(seed: number): Draws {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError(`The seed must be an integer from 0 to 4294967295, got ${seed}`);
  }
  const next = mulberry32(seed);
  return Object.freeze(Array.from({ length: DRAW_COUNT }, () => next()));
}

/** The slots of one group, e.g. `slots(draws, 'risk')` for slots 5–8. */
export function slots(draws: Draws, group: SlotGroup): readonly number[] {
  const { start, count } = SLOTS[group];
  return Object.freeze(draws.slice(start, start + count));
}
