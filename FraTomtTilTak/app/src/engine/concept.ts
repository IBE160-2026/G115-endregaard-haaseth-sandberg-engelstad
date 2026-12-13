// The building-block model, stage 1 (simulation rules R1–R9, AD-4): from a concept (floors and
// structural system) to plot, building cost, durations and base cost. Pure, integer units (AD-3):
// money in whole NOK rounded to 1,000 NOK at the end of each rule, durations in whole weeks.
// Every number comes from params.ts (AD-5).

import { fixed, type Part, params, type System } from './data/params';
import { NOK_STEP, roundDiv, TENTHS_PER_WEEK, toThousandNok, toWholeWeeks } from './units';

/** What the student chooses on the concept step: floors (3–8 offered) and the structural system. */
export interface Concept {
  readonly floors: number;
  readonly system: System;
}

/** The six main parts, always in this order (R6). */
export const PARTS: readonly Part[] = ['permit', 'ground', 'frame', 'envelope', 'interior', 'handover'];

/** Whole weeks per main part. */
export type Durations = Readonly<Record<Part, number>>;

/** A zoning limit the concept breaks (R4), as data for the adviser to name. */
export interface Breach {
  readonly limit: 'height' | 'footprint';
  /** The concept's value: metres for height, m² of plot for footprint. */
  readonly value: number;
  readonly max: number;
}

/** Throws on a concept no rule can price: floors not a whole number ≥ 1, or an unknown system. */
export function checkConcept({ floors, system }: Concept): void {
  if (!Number.isSafeInteger(floors) || floors < 1) throw new Error(`Floors must be a whole number ≥ 1, got ${floors}`);
  // Own keys only: `in` would also accept inherited names such as 'toString'.
  if (!Object.hasOwn(params.S13.value, system)) throw new Error(`Unknown structural system: ${system}`);
}

/** Weeks and NOK amounts passed into a rule must be whole and not negative (AD-3); anything else is a programmer error. */
function checkWhole(name: string, value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${name} must be a whole number ≥ 0, got ${value}`);
}

function checkDurations(durations: Durations): void {
  for (const part of PARTS) checkWhole(`weeks for ${part}`, durations[part]);
}

/** R1: gross area BTA in m², area per workplace × workplaces (S1). */
export function grossArea(): number {
  return params.S1.value * fixed.workplaces.value;
}

/** R1: net area BRA in m², the S3 share of BTA. Used only to derive the plot price (R3, S7). */
export function netArea(): number {
  return roundDiv(grossArea() * params.S3.value, 100);
}

/** R2: footprint in m², BTA ÷ floors, rounded to whole m². */
export function footprint(concept: Concept): number {
  checkConcept(concept);
  return roundDiv(grossArea(), concept.floors);
}

/** R2: plot area bought in m², BTA ÷ (floors × S8), rounded to whole m². */
export function plotArea(concept: Concept): number {
  checkConcept(concept);
  return roundDiv(grossArea() * 100, concept.floors * params.S8.value);
}

/** R3: plot cost in NOK, plot area × the price per m² plot (S7). */
export function plotCost(concept: Concept): number {
  return toThousandNok(plotArea(concept) * params.S7.value);
}

/**
 * R4: the zoning limits the concept breaks; empty when it is allowed. A breach is data, not an error.
 * The footprint check cannot fire with the floor set 3–8: the plot bought is at most 1,278 m² (3 floors), and S10
 * is 2,000 m², "more than any option needs" (simulation-rules.md, a group decision). It is kept on purpose as a
 * guard: the plot is the trade-off the student weighs against floors, so the limit stays shown and checked, and
 * a wider floor set (1 floor needs 3,833 m²) would be stopped by the same rule. Tested in derive.test.ts.
 */
export function zoningBreaches(concept: Concept): Breach[] {
  checkConcept(concept);
  const breaches: Breach[] = [];
  const height = concept.floors * params.S4.value;
  if (height > params.S9.value) breaches.push({ limit: 'height', value: height, max: params.S9.value });
  const plot = plotArea(concept);
  if (plot > params.S10.value) breaches.push({ limit: 'footprint', value: plot, max: params.S10.value });
  return breaches;
}

export interface BuildingCost {
  readonly work: number;
  readonly lifts: number;
  readonly liftCost: number;
  readonly fire: number;
  readonly total: number;
}

/**
 * R5 (S44): the height weight of n floors, 200n + X(n − 1)(n − 2). Floor k ≥ 3 costs X·(k − 2) % more per m²,
 * so the average premium over n floors is X(n − 1)(n − 2) ÷ 2n %, and weight ÷ 2n = 100 + that premium.
 */
function heightWeight(floors: number): number {
  return 200 * floors + params.S44.value * (floors - 1) * (floors - 2);
}

/**
 * R5 (S44): the work-cost factor for the height premium, as an exact fraction. It is calibrated to the
 * reference plan's floors (R14), whose cost S12 stays: (1 + P(n)) ÷ (1 + P(ref)) = weight(n)·ref ÷ (weight(ref)·n).
 */
export function heightFactor(floors: number): { readonly num: number; readonly den: number } {
  const ref = fixed.referenceConcept.value.floors;
  return { num: heightWeight(floors) * ref, den: heightWeight(ref) * floors };
}

/**
 * R5: building cost in NOK: work cost (S12 × BTA × S13 × the S44 height factor), lifts (S16, S17) and
 * fire class (S18, S19).
 */
export function buildingCost(concept: Concept): BuildingCost {
  checkConcept(concept);
  const { floors, system } = concept;
  // Work cost × 100 × den, exact: S13 is a percentage and the height factor a fraction, so nothing is
  // rounded until the end of the rule.
  const { num, den } = heightFactor(floors);
  const workScaled = params.S12.value * grossArea() * params.S13.value[system] * num;
  const lifts = floors <= params.S16.value.fewFloorsUpTo ? params.S16.value.few : params.S16.value.many;
  const liftCost = lifts * params.S17.value * floors;
  const fire = floors >= params.S18.value.bkl3From ? params.S19.value[system] : 0;
  const toThousandScaled = (nokScaled: number) => roundDiv(nokScaled, 100 * den * NOK_STEP) * NOK_STEP;
  return {
    work: toThousandScaled(workScaled),
    lifts,
    liftCost: toThousandNok(liftCost),
    fire: toThousandNok(fire),
    total: toThousandScaled(workScaled + 100 * den * (liftCost + fire)),
  };
}

/** R6: reference duration of each main part in whole weeks (S20–S23). */
export function referenceDurations(concept: Concept): Durations {
  checkConcept(concept);
  const share = (percent: number) => roundDiv(params.S21.value * percent, 100 * TENTHS_PER_WEEK);
  return {
    permit: toWholeWeeks(params.S20.value),
    ground: share(params.S22.value.ground),
    frame: toWholeWeeks(concept.floors * params.S23.value[concept.system]),
    envelope: share(params.S22.value.envelope),
    interior: share(params.S22.value.interior),
    handover: share(params.S22.value.handover),
  };
}

/**
 * The shortest estimate a part accepts (simulation rules §1.1, Oskar 2026-12-11): the permit phase cannot be shorter
 * than the statutory processing time (S20, pbl § 21-7); every other part takes whole weeks from 1.
 */
export function minEstimate(part: Part): number {
  return part === 'permit' ? toWholeWeeks(params.S20.value) : 1;
}

/** R6: construction weeks, parts 2 to 6 (the permit phase is not construction). */
export function constructionWeeks(durations: Durations): number {
  checkDurations(durations);
  return PARTS.filter(part => part !== 'permit').reduce((sum, part) => sum + durations[part], 0);
}

/** R6: total weeks, all six parts in sequence. */
export function totalWeeks(durations: Durations): number {
  checkDurations(durations);
  return PARTS.reduce((sum, part) => sum + durations[part], 0);
}

/**
 * R7: site overhead in NOK, S14 per construction week (parts 2–6, never the permit), idle weeks
 * included: the caller passes construction weeks, so idle weeks added to a part count too.
 */
export function siteOverhead(weeks: number): number {
  checkWhole('construction weeks', weeks);
  return toThousandNok(params.S14.value * weeks);
}

/**
 * R8: base cost in NOK, plot + building + site overhead. Construction weeks come from the reference
 * durations on the concept step, or from the student's estimates in the plan.
 */
export function baseCost(concept: Concept, weeks = constructionWeeks(referenceDurations(concept))): number {
  return toThousandNok(plotCost(concept) + buildingCost(concept).total + siteOverhead(weeks));
}

/** R8: plan cost in NOK, base cost + upfront cost of the responses (R11) + reserve cost (R12). */
export function planCost(base: number, upfront: number, reserveCost: number): number {
  checkWhole('base cost', base);
  checkWhole('upfront cost', upfront);
  checkWhole('reserve cost', reserveCost);
  return toThousandNok(base + upfront + reserveCost);
}

/** R8: plan week, the sum of the student's estimates plus the reserve weeks. */
export function planWeek(estimates: Durations, reserveWeeks: number): number {
  checkWhole('reserve weeks', reserveWeeks);
  return totalWeeks(estimates) + reserveWeeks;
}

/** R8: whether a plan meets the targets (R14). A plan that misses can still be approved, with a warning. */
export function meetsTargets(
  plan: { readonly week: number; readonly cost: number },
  target: { readonly week: number; readonly cost: number },
): boolean {
  return plan.week <= target.week && plan.cost <= target.cost;
}

/** R9: whether an estimate warns, |estimate − reference| strictly more than S25 % of the reference. */
export function estimateWarning(estimate: number, reference: number): boolean {
  checkWhole('estimate', estimate);
  checkWhole('reference', reference);
  if (reference === 0) throw new Error('A reference duration is at least 1 week');
  return Math.abs(estimate - reference) * 100 > params.S25.value * reference;
}
