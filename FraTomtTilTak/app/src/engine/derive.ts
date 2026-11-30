// Everything shown about a playthrough is computed here from its state, never stored (AD-7/AD-8):
// plan figures by R8, risk exposure by R11, targets by R14, bands by R29, and the blocking and
// target warnings. Pure: the same state always gives the same result.

import { type Breach, baseCost, constructionWeeks, PARTS, planCost, planWeek, zoningBreaches } from './concept';
import type { Part, Risk } from './data/params';
import type { Playthrough } from './playthrough';
import { type Exposure, exposure, knownRisks } from './risks';
import { type Band, costBand, type Plan, type Targets, targets, weekBand } from './targets';

/** A warning the engine raises; the UI names it. Zoning breaches block approval, missed targets only warn. */
export type WarningCode = 'heightLimit' | 'footprintLimit' | 'costTarget' | 'weekTarget';

export interface Derived {
  readonly targets: Targets;
  readonly breaches: readonly Breach[];
  /** Main parts without an estimate, in R6 order. */
  readonly missingParts: readonly Part[];
  /** Known risks of the concept without a chosen response, in R10 order. */
  readonly missingResponses: readonly Risk['id'][];
  /** Both reserve fields filled (0 counts as filled). */
  readonly reserveComplete: boolean;
  /** R11 exposure under the chosen responses; a missing response counts as accept here, for display. */
  readonly exposure: Exposure;
  /** The plan by R8, or null until every estimate, response and the reserve are filled. */
  readonly plan: Plan | null;
  readonly bands: { readonly cost: Band; readonly week: Band } | null;
  /** Open warnings: zoning breaches first, then missed targets (only when there is a plan). */
  readonly warnings: readonly WarningCode[];
  /** A complete plan with no zoning breach. */
  readonly canApprove: boolean;
}

const BREACH_WARNING: Record<Breach['limit'], WarningCode> = { height: 'heightLimit', footprint: 'footprintLimit' };

/** Computes the figures, bands and warnings of a playthrough's draft plan. */
export function derive(state: Playthrough): Derived {
  const { concept, estimates, choices, reserve } = state.draft;
  const target = targets();
  const breaches = zoningBreaches(concept);
  const missingParts = PARTS.filter(part => estimates[part] === null);
  const missingResponses = knownRisks(concept)
    .map(cr => cr.risk.id)
    .filter(id => choices[id] === undefined);
  const reserveComplete = reserve.weeks !== null && reserve.cost !== null;
  const risk = exposure(concept, choices);

  let plan: Plan | null = null;
  if (missingParts.length === 0 && missingResponses.length === 0 && reserve.weeks !== null && reserve.cost !== null) {
    const durations = Object.fromEntries(PARTS.map(part => [part, estimates[part] as number])) as Record<Part, number>;
    const base = baseCost(concept, constructionWeeks(durations));
    plan = {
      concept,
      durations,
      choices,
      reserve: { weeks: reserve.weeks, cost: reserve.cost },
      upfront: risk.upfront,
      costExclReserve: planCost(base, risk.upfront, 0),
      cost: planCost(base, risk.upfront, reserve.cost),
      week: planWeek(durations, reserve.weeks),
    };
  }

  const warnings: WarningCode[] = breaches.map(b => BREACH_WARNING[b.limit]);
  if (plan && plan.cost > target.cost) warnings.push('costTarget');
  if (plan && plan.week > target.week) warnings.push('weekTarget');

  return {
    targets: target,
    breaches,
    missingParts,
    missingResponses,
    reserveComplete,
    exposure: risk,
    plan,
    bands: plan ? { cost: costBand(plan.cost, target), week: weekBand(plan.week, target) } : null,
    warnings,
    canApprove: plan !== null && breaches.length === 0,
  };
}
