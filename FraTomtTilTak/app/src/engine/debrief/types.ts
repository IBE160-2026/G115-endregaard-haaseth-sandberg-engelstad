// The debrief's data shape (story 5.4, FR-24, FR-26, FR-38): what stage 3 shows, as codes and whole NOK.
// `deriveDebrief` (engine/derive.ts) fills it from stories 5.1 (bridge, R26) and 5.3 (impact, R30); the
// fixture stays as test data. Types only: nothing here calculates. Text for every code lives in content/debrief.ts.

import type { Part, Response, Risk, System } from '../data/params';
import type { GameEvent } from '../events';
import type { OptionId } from '../options';
import type { Band, Targets } from '../targets';
import type { Goal } from './goals';
import type { Outcome, PlanResult } from './outcome';
import type { Trust } from './trust';

/** The four bridge causes (R26), in the fixed order the debrief shows them. */
export type BridgeCause = 'plan' | 'estimate' | 'events' | 'decisions';

/** One bridge step: a signed change in whole NOK. */
export interface BridgeStep<C extends BridgeCause = BridgeCause> {
  readonly cause: C;
  readonly nok: number;
}

/**
 * R26: target cost to final cost in four causes, always in this order; they sum to final − target.
 * The reserve (R13) is a separate line, never a cause.
 */
export interface Bridge {
  readonly causes: readonly [BridgeStep<'plan'>, BridgeStep<'estimate'>, BridgeStep<'events'>, BridgeStep<'decisions'>];
  /** R13: the cost reserve in the plan and how much of it was used, whole NOK. */
  readonly reserve: { readonly budget: number; readonly used: number };
}

/** A stage 2 event that asked for a decision (Epic 4): E1, the known risks, E8 and the opportunities. */
export type EventId = GameEvent['id'];

/** The options a stage 2 decision can take (R20–R23, Epic 4's option ids). */
export type EventOption = OptionId;

/** The decision an impact row is about, with the choice it was compared with (R30). */
export type Decision =
  /** A duration estimate, measured against the plan (what it hid). */
  | { readonly kind: 'estimate'; readonly part: Part }
  /** Stage 1 choices, compared with the reference plan's choice. */
  | { readonly kind: 'floors'; readonly alternative: number }
  | { readonly kind: 'system'; readonly alternative: System }
  | { readonly kind: 'response'; readonly risk: Risk['id']; readonly alternative: Response }
  | { readonly kind: 'reserve' }
  /** A stage 2 event, compared with the adviser's recommendation. */
  | { readonly kind: 'event'; readonly event: EventId; readonly alternative: EventOption };

/**
 * One row of the decision-impact ranking (R30). `basis` says what it was measured against: `estimate`
 * rows say what the plan hid (+ means the estimate was too low), `result` rows say how the final result
 * would change with the alternative (− means the alternative is cheaper or faster). Rows are ranked by
 * absolute cost impact; ties go to the earlier part, then to the earlier decision.
 */
export interface ImpactRow {
  readonly decision: Decision;
  readonly basis: 'estimate' | 'result';
  /** Signed cost impact, whole NOK. */
  readonly nok: number;
  /** Signed week impact, whole weeks. */
  readonly weeks: number;
  /** R30 with S43: under 0.900 MNOK and under 3 weeks. */
  readonly small: boolean;
}

/** FR-25: a known risk (R10 order) with the response chosen in stage 1 and whether it occurred in the run. */
export interface RiskRow {
  readonly id: Risk['id'];
  /** The stage 1 response; a risk without one counts as accepted. */
  readonly response: Response;
  readonly occurred: boolean;
}

/** FR-25: a decided stage 2 event, in firing order, with the option chosen (and the workers for hiring). */
export interface EventRow {
  readonly id: EventId;
  readonly option: EventOption;
  readonly h?: number;
}

/**
 * Everything the debrief shows: the result with its bands, the bridge and the ranked impacts, then story
 * 5.6's risks, the AI path, the trust count and the learning goals.
 */
export interface DebriefView {
  readonly targets: Targets;
  readonly final: { readonly cost: number; readonly week: number };
  /** R29, from `costBand` and `weekBand`. */
  readonly bands: { readonly cost: Band; readonly week: Band };
  /** R1 follow-up F9: the result against the student's approved plan, with the gap and its bands. */
  readonly planResult: PlanResult;
  /**
   * Round 3 (exp): at least one approved estimate is well below its reference, by R9's test (S25) on the low side,
   * the same test as the "too low" warnings. Konklusjon gives the estimating advice only then.
   */
  readonly estimateBelowReference: boolean;
  /** F9, F12: the four bands summed up (targets and plan). */
  readonly outcome: Outcome;
  readonly bridge: Bridge;
  /** R30: every decision, largest absolute cost impact first; ties go to the earlier part, then the earlier decision. */
  readonly impact: readonly ImpactRow[];
  /**
   * FR-26: AI-veien's final result (R24) and its bands (R29): the AI opponent's own plan through its own events
   * on the same draws (F7, revision 16). Not the bridge's run 3, which is Rådgiver's run on the student's plan.
   */
  readonly ai: { readonly cost: number; readonly week: number };
  readonly aiBands: { readonly cost: Band; readonly week: Band };
  /** Round 2 (exp): AI-veien's own plan (week and cost incl. reserve) and its choice at each of its events. */
  readonly aiPlan: { readonly cost: number; readonly week: number };
  readonly aiEvents: readonly EventRow[];
  /** R27, FR-28. */
  readonly trust: Trust;
  /** R28, FR-27: the four goals in PRD §4.10 order. */
  readonly goals: readonly Goal[];
  /** FR-25: every known risk in R10 order. */
  readonly risks: readonly RiskRow[];
  /** FR-25: every decided event in firing order. */
  readonly events: readonly EventRow[];
}
