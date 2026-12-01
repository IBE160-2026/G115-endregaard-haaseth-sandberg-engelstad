// R30's closeness in stage 1 (FR-14, S42): whether two plans are so alike that the adviser says
// both work instead of recommending one firmly. Pure; returns data, never text (AD-10).

import { params } from '../data/params';
import { type Targets, targets, weekBand } from '../targets';

/** The figures closeness compares: a plan's cost in NOK and its week. */
export interface Compared {
  readonly cost: number;
  readonly week: number;
}

/** R30: whether two plans are close, and how far apart their costs are. */
export interface Closeness {
  readonly close: boolean;
  /** |cost a − cost b| in NOK. */
  readonly difference: number;
}

/**
 * R30: two plans are close when their costs differ by less than S42 % of the target cost and their
 * weeks fall in the same week band (R29). The limit is compared exactly (difference × 100 against
 * S42 × target cost), never against the rounded 3.420 MNOK.
 */
export function closeness(a: Compared, b: Compared, target: Targets = targets()): Closeness {
  const difference = Math.abs(a.cost - b.cost);
  const underLimit = difference * 100 < params.S42.value * target.cost;
  return { close: underLimit && weekBand(a.week, target) === weekBand(b.week, target), difference };
}
