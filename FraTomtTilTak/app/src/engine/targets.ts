// Targets and result bands (simulation rules R14, R29, FR-1, FR-26, FR-38). The targets are derived
// from the reference plan every time, never stored, so they follow any change in the parameters.

import { baseCost, type Concept, type Durations, planCost, planWeek, referenceDurations } from './concept';
import { fixed, params } from './data/params';
import { type Choices, exposure, type Reserve, suggestedReserve, suggestedResponses } from './risks';
import { ceilDiv, NOK_PER_MNOK } from './units';

/** A plan in stage 1: durations, responses and reserve, with its week and costs (R8). */
export interface Plan {
  readonly concept: Concept;
  readonly durations: Durations;
  readonly choices: Choices;
  readonly reserve: Reserve;
  /** Σ upfront cost of the responses, NOK. */
  readonly upfront: number;
  /** Plan cost excl. reserve, NOK: base + upfront (R8). R13 measures reserve use from it. */
  readonly costExclReserve: number;
  /** Plan cost, NOK: costExclReserve + reserve cost (R8). */
  readonly cost: number;
  readonly week: number;
}

/** R8 with R12: the plan a concept gets with reference durations, suggested responses and suggested reserve. */
export function suggestedPlan(concept: Concept): Plan {
  const durations = referenceDurations(concept);
  const choices = suggestedResponses(concept);
  const reserve = suggestedReserve(concept, choices);
  const upfront = exposure(concept, choices).upfront;
  const base = baseCost(concept);
  return {
    concept,
    durations,
    choices,
    reserve,
    upfront,
    costExclReserve: planCost(base, upfront, 0),
    cost: planCost(base, upfront, reserve.cost),
    week: planWeek(durations, reserve.weeks),
  };
}

/**
 * The AI opponent's own plan (F7, revision 15): the R14 reference plan (7 floors, steel, reference durations,
 * suggested responses and reserve). AI-veien runs it on the same plot and the same draws as the student.
 */
export function aiOwnPlan(): Plan {
  return suggestedPlan(fixed.referenceConcept.value);
}

/** The targets: a week and a cost in NOK. */
export interface Targets {
  readonly week: number;
  readonly cost: number;
}

/**
 * R14: the targets, from the reference plan (7 floors, steel, with suggested responses and reserve;
 * a test may pass another plan to show the targets follow it):
 * target week = its plan week; target cost = its plan cost rounded up to whole MNOK.
 */
export function targets(reference: Plan = aiOwnPlan()): Targets {
  return { week: reference.week, cost: ceilDiv(reference.cost, NOK_PER_MNOK) * NOK_PER_MNOK };
}

function checkWholeNonNegative(name: string, value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`A ${name} must be a whole number ≥ 0, got ${value}`);
}

/** R29: the band of a result. The UI names them På mål, Litt over and Klart over. */
export type Band = 'on' | 'slightly' | 'clearly';

/** R29: the slightly-over limits, S41 % over each target; the week limit is rounded up to a whole week. */
export function bandLimits(target: Targets): Targets {
  const share = 100 + params.S41.value;
  return { week: ceilDiv(target.week * share, 100), cost: ceilDiv(target.cost * share, 100) };
}

/** R29: the band of a final cost (NOK) against the target cost. */
export function costBand(cost: number, target: Targets): Band {
  checkWholeNonNegative('cost', cost);
  if (cost <= target.cost) return 'on';
  return cost <= bandLimits(target).cost ? 'slightly' : 'clearly';
}

/** R29: the band of a final week against the target week. */
export function weekBand(week: number, target: Targets): Band {
  checkWholeNonNegative('week', week);
  if (week <= target.week) return 'on';
  return week <= bandLimits(target).week ? 'slightly' : 'clearly';
}
