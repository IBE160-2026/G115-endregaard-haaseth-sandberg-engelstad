// Rådgivers egen plan (manual test round 1, F7; spec-r1-ai-own-plan.md): the adviser's stage 1 plan for
// the student's concept (R12), run through the same seed with the AI's choices (R25). A third reference
// beside the FR-22 comparison and FR-26: it changes none of them. Events depend on the plan (R17, R18,
// R33), so the adviser's plan gets its own events from the same draws by the same rules. Data only (AD-10).

import { type Concept, PARTS } from '../concept';
import type { Draws } from '../draws';
import type { Difficulty } from '../playthrough';
import { replay } from '../replay';
import { suggestedPlan } from '../targets';
import { type AiPath, aiPath } from './aiPath';

/** The adviser plan's result: cost in whole NOK and the finish week. */
export interface AdviserResult {
  readonly cost: number;
  readonly week: number;
}

/** The adviser's plan for `concept` (R12 via `suggestedPlan`) through its own events, each decided by R25 (as R26 run 3). */
export function adviserRun(concept: Concept, draws: Draws, difficulty: Difficulty): AiPath {
  return aiPath(suggestedPlan(concept), draws, difficulty);
}

/** The adviser plan's final result (R24): the debrief's figure. */
export function adviserFinal(concept: Concept, draws: Draws, difficulty: Difficulty): AdviserResult {
  const { run } = adviserRun(concept, draws, difficulty);
  return { cost: run.cost, week: run.week };
}

/**
 * The adviser plan's visible forecast (R34) at playback week `week`, when the student has started the first
 * `studentStarted` parts (1–6). An adviser part counts as started when it has started by `week` in the
 * adviser's run and the student has started that part too, so the line never shows an actual duration the
 * student has not seen. Started parts count at their actual duration with their events decided as the AI
 * decided them; later parts count at the adviser's estimates with no events.
 *
 * Why the cut is a week: every event fires at its part's start (R19), parts run in order, and `replay` and
 * `aiPath` list the events in the same firing order, so "events in started parts" is exactly the events
 * whose week is at or before the cut.
 */
export function adviserAt(
  concept: Concept,
  draws: Draws,
  difficulty: Difficulty,
  week: number,
  studentStarted: number = PARTS.length,
): AdviserResult {
  const plan = suggestedPlan(concept);
  const { run, effects } = aiPath(plan, draws, difficulty);
  const next = PARTS[studentStarted];
  const cut = next === undefined ? week : Math.min(week, run.parts[next].start - 1);
  const shown = replay(plan, draws, (_e, i) => (run.events[i].week <= cut ? effects[i] : null), { visibleAt: cut });
  return { cost: shown.cost, week: shown.week };
}
