// AI-veien, the AI opponent's own run (manual test round 1, F7; rules revision 15; spec-f7-ai-own-plan.md).
// The opponent plays its own plan, the R14 reference plan (`aiOwnPlan`), on the same plot and the same draws
// as the student, and takes the best option at every event (R25 with reliability 1.0, i.e. 'easy'). It does
// not follow the student: Rådgiver does (R25's recommendation and bridge run 3, R26, stay on the student's
// plan). Events depend on the plan (R17, R18, R33), so the opponent gets its own events from the same draws
// by the same rules. Data only (AD-10).

import { PARTS } from '../concept';
import type { Draws } from '../draws';
import type { Difficulty } from '../playthrough';
import { replay } from '../replay';
import { aiOwnPlan } from '../targets';
import { type AiPath, aiPath } from './aiPath';

/** The opponent always takes the best option: S35's reliability for 'easy' is 100 %, so R25 never falls back. */
export const AI_OWN_DIFFICULTY: Difficulty = 'easy';

/** AI-veien's result: cost in whole NOK and the finish week. */
export interface AiOwnResult {
  readonly cost: number;
  readonly week: number;
}

/** The opponent's own plan through its own events, each decided by R25 in its own run (as R26 run 3 does). */
export function aiOwnRun(draws: Draws): AiPath {
  return aiPath(aiOwnPlan(), draws, AI_OWN_DIFFICULTY);
}

/** AI-veien's final result (R24): the debrief's figure. */
export function aiOwnFinal(draws: Draws): AiOwnResult {
  const { run } = aiOwnRun(draws);
  return { cost: run.cost, week: run.week };
}

/**
 * AI-veien's visible forecast (R34) at playback week `week`, when the student has started the first
 * `studentStarted` parts (1–6) and has decided `decidedAtWeek` events at `week` itself. An opponent part
 * counts as started when it has started by `week` in the opponent's run and the student has started that
 * part too, so the card never shows an actual duration the student has not seen. Started parts count at
 * their actual duration with their events decided as the opponent decided them; later parts count at the
 * reference estimates with no events. Of the opponent's events at `week` itself, only the first
 * `decidedAtWeek` count as decided, so a second event at the same week is not shown before the student has
 * met theirs, and a student on the reference plan who follows Rådgiver on easy sees the same figures.
 *
 * Why the cut is a week: every event fires at its part's start (R19), parts run in order, and `replay` and
 * `aiPath` list the events in the same firing order, so "events in started parts" is exactly the events
 * whose week is at or before the cut.
 */
export function aiOwnAt(
  draws: Draws,
  week: number,
  studentStarted: number = PARTS.length,
  decidedAtWeek: number = Number.POSITIVE_INFINITY,
): AiOwnResult {
  const plan = aiOwnPlan();
  const { run, effects } = aiPath(plan, draws, AI_OWN_DIFFICULTY);
  const next = PARTS[studentStarted];
  const cut = next === undefined ? week : Math.min(week, run.parts[next].start - 1);
  let atWeek = 0;
  const decided = run.events.map(e => {
    if (e.week > cut) return false;
    if (e.week < week) return true;
    atWeek += 1;
    return atWeek <= decidedAtWeek;
  });
  const shown = replay(plan, draws, (_e, i) => (decided[i] ? effects[i] : null), { visibleAt: cut });
  return { cost: shown.cost, week: shown.week };
}
