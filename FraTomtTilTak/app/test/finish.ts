// Plays an approved playthrough to stage 3 in the engine alone: starts the run, decides every event with the
// option `pick` names (by default the event's first option), and finishes the run. Used by the debrief chips'
// tests (content/prepared.test.ts, ai/facts.test.ts). Outside src/, so it is not app code.
import { eventOptions, type Option } from '../src/engine/options';
import { type Playthrough, pendingEvent, reduce } from '../src/engine/playthrough';

export function finished(approved: Playthrough, pick: (options: readonly Option[]) => Option = o => o[0]): Playthrough {
  let state = reduce(approved, { type: 'startRun', at: 0 });
  for (let p = pendingEvent(state); p; p = pendingEvent(state)) {
    const plan = state.approved!;
    const options = eventOptions(p.event, { concept: plan.concept, choices: plan.choices, W: p.W, mode: p.mode });
    state = reduce(state, { type: 'decideEvent', at: 0, index: p.index, option: pick(options).id });
  }
  const done = reduce(state, { type: 'finishRun', at: 0 });
  if (done.stage !== 'debrief') throw new Error('The run did not finish');
  return done;
}
