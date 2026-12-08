// The debrief's data shape (story 5.4, FR-24, FR-26, FR-38): what stage 3 shows, as codes and whole NOK.
// This is the contract stories 5.1 (bridge, R26) and 5.3 (impact, R30) fill; until then the view feeds the
// page a fixture. Types only: nothing here calculates. Text for every code lives in content/debrief.ts.

import type { Part, Response, Risk, System } from '../data/params';
import type { Band, Targets } from '../targets';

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

/** Stage 2 events that ask for a decision: the estimate overrun (E1), the known risks, the change request (E8). */
export type EventId = 'E1' | Risk['id'] | 'E8';

/**
 * The options a stage 2 decision can take (R20–R23). Epic 4 builds the option sets; these codes are what
 * the debrief needs to name the alternative.
 */
export type EventOption = 'delay' | 'overtime' | 'hire' | 'impact' | 'alternative' | 'now' | 'later';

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

/** Everything the debrief shows: the result with its bands, the bridge and the ranked impacts. */
export interface DebriefView {
  readonly targets: Targets;
  readonly final: { readonly cost: number; readonly week: number };
  /** R29, from `costBand` and `weekBand`. */
  readonly bands: { readonly cost: Band; readonly week: Band };
  readonly bridge: Bridge;
  /** R30: every decision, largest absolute cost impact first; ties go to the earlier part, then the earlier decision. */
  readonly impact: readonly ImpactRow[];
}
