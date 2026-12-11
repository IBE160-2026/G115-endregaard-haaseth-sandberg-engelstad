// R1 follow-up F9 (Trond, 2026-12-11): the result against the student's own approved plan, beside the targets.
// Presentation of figures the engine already has (the approved plan's week and cost, the final run); no rule
// changes. The plan band reuses R29's limits with the plan in place of the targets, and the outcome sums up
// the four bands for the debrief's verdict and the closing meeting in the hut (F12). Data only (AD-10).

import { type Band, costBand, type Targets, weekBand } from '../targets';

/** Cost and week bands of one result. */
export interface Bands {
  readonly cost: Band;
  readonly week: Band;
}

/** The approved plan's week and cost (incl. the reserve, as Legg frem showed them), and the gap to the result. */
export interface PlanResult {
  readonly plan: Targets;
  /** The reserve inside the plan's week and cost (R12), so the debrief can say the plan includes it. */
  readonly reserve: { readonly weeks: number; readonly cost: number };
  /** Final − plan: positive when the result came later or cost more than planned. Whole weeks and NOK. */
  readonly gap: { readonly weeks: number; readonly nok: number };
  /** R29's bands with the plan as the reference. */
  readonly bands: Bands;
}

/** F9: the final result measured against the student's approved plan. */
export function planResult(
  plan: Targets,
  final: { readonly week: number; readonly cost: number },
  reserve: { readonly weeks: number; readonly cost: number } = { weeks: 0, cost: 0 },
): PlanResult {
  const reference = { week: plan.week, cost: plan.cost };
  return {
    plan: reference,
    reserve: { weeks: reserve.weeks, cost: reserve.cost },
    gap: { weeks: final.week - plan.week, nok: final.cost - plan.cost },
    bands: { cost: costBand(final.cost, reference), week: weekBand(final.week, reference) },
  };
}

/** How it went, all told: `bad` when any band is clearly over, `good` when all are on, `mixed` otherwise. */
export type Outcome = 'good' | 'mixed' | 'bad';

export function outcomeOf(...bands: readonly Bands[]): Outcome {
  const all = bands.flatMap(b => [b.cost, b.week]);
  if (all.includes('clearly')) return 'bad';
  return all.every(b => b === 'on') ? 'good' : 'mixed';
}
