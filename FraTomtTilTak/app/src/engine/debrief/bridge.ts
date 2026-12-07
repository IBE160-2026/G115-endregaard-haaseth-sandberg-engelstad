// The budget bridge (simulation rules R26, R13, R24, FR-24): the difference between the final cost and the
// target cost, split into four causes by four runs. Every run is a `replay` with the full forecast (R24),
// so the causes are differences of whole-NOK costs and sum exactly to final − target. The reserve is a
// separate line (R13), never a cause. Data only (AD-10): the debrief (story 5.4) words it.

import { aiPath } from '../adviser/aiPath';
import { deepFreeze } from '../adviser/record';
import { PARTS } from '../concept';
import type { Draws } from '../draws';
import { selectEvents } from '../events';
import type { Difficulty } from '../playthrough';
import { type Effect, type ReplayPlan, type ReserveUse, replay, reserveUse } from '../replay';
import { type Targets, targets } from '../targets';

/** A run's result: cost in NOK, the week the handover finishes. */
export interface RunResult {
  readonly cost: number;
  readonly week: number;
}

/** R26's causes, in FR-24 order. */
export type CauseId = 'plan' | 'estimate' | 'events' | 'decisions';

export interface Cause {
  readonly id: CauseId;
  /** NOK, positive when the cause raised the cost. */
  readonly cost: number;
}

export interface Bridge {
  readonly target: Targets;
  /** The plan (excl. reserve), run 2 (actual durations, no events), run 3 (the AI path), run 4 (the student). */
  readonly runs: {
    readonly plan: RunResult;
    readonly estimate: RunResult;
    readonly ai: RunResult;
    readonly final: RunResult;
  };
  /** The four causes; they sum to `runs.final.cost − target.cost`. */
  readonly causes: readonly Cause[];
  /** R13: how much of the reserve the final result used. Not a cause. */
  readonly reserve: ReserveUse;
}

/**
 * R26: the bridge of a playthrough. `decisions` are the student's stage 2 effects, one per event in firing
 * order (the playthrough log does not hold them yet, story 4.7).
 */
export function bridge(
  plan: ReplayPlan,
  draws: Draws,
  difficulty: Difficulty,
  decisions: readonly Effect[],
  target: Targets = targets(),
): Bridge {
  const count = selectEvents(plan, draws).events.length;
  if (decisions.length !== count) {
    throw new RangeError(`The bridge needs one decision per event (${count}), got ${decisions.length}`);
  }
  const result = ({ cost, week }: RunResult): RunResult => ({ cost, week });
  const planRun = { cost: plan.costExclReserve, week: PARTS.reduce((sum, p) => sum + plan.durations[p], 0) };
  const estimate = result(replay(plan, draws, () => null));
  const ai = result(aiPath(plan, draws, difficulty).run);
  const final = result(replay(plan, draws, (_e, i) => decisions[i]));
  const causes: Cause[] = [
    { id: 'plan', cost: planRun.cost - target.cost },
    { id: 'estimate', cost: estimate.cost - planRun.cost },
    { id: 'events', cost: ai.cost - estimate.cost },
    { id: 'decisions', cost: final.cost - ai.cost },
  ];
  return deepFreeze({
    target: { ...target },
    runs: { plan: planRun, estimate, ai, final },
    causes,
    reserve: { ...reserveUse(plan, final) },
  });
}
