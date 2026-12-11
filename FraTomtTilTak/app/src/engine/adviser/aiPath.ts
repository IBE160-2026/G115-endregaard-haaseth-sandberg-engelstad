// A plan replayed with every event handled as R25 recommends it in that run (simulation rules R25, R26 run 3).
// On the student's plan it is bridge run 3, Rådgiver's run (story 5.1); on the reference plan it is AI-veien,
// the opponent's own run (`ownPlan.ts`, revision 16, stories 4.8 and 5.6). Data only (AD-10).

import type { Draws } from '../draws';
import { selectEvents } from '../events';
import { eventOptions } from '../options';
import type { Difficulty } from '../playthrough';
import { type Effect, modeAt, type ReplayPlan, type Run, replay } from '../replay';
import { deepFreeze } from './record';
import { type Recommendation, recommend } from './recommend';

export interface AiPath {
  /** The final run with the AI's choices (R26 run 3), full forecast (R24). */
  readonly run: Run;
  /** The AI's effect at each event, in firing order. */
  readonly effects: readonly Effect[];
  /** The AI's recommendation at each event, in firing order. */
  readonly records: readonly Recommendation[];
}

/**
 * R26 run 3: event by event, the options are built from the AI path so far (hiring ranked at h = 12, no
 * `h`), the AI recommends one by R25 (its reliability draw for the difficulty applies), and its effect is
 * taken before the next event.
 */
export function aiPath(plan: ReplayPlan, draws: Draws, difficulty: Difficulty): AiPath {
  const { actual, events } = selectEvents(plan, draws);
  const effects: Effect[] = [];
  const records: Recommendation[] = [];
  events.forEach((event, index) => {
    const run = replay(plan, draws, (_e, i) => effects[i] ?? null);
    const options = eventOptions(event, {
      concept: plan.concept,
      choices: plan.choices,
      W: actual[event.part],
      mode: modeAt(run, event.part),
    });
    const { record } = recommend(plan, draws, difficulty, effects, index, options, run.events[index].week);
    effects.push(options[record.values.index as number].effect);
    records.push(record);
  });
  const run = replay(plan, draws, (_e, i) => effects[i]);
  return deepFreeze({ run, effects: effects.map(e => ({ ...e })), records });
}
