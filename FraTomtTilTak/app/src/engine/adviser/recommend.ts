// Rådgiver's recommendation in stage 2 (simulation rules R25, R34, FR-1, FR-22); since revision 15 (F7) the
// path comparison's AI-veien is the opponent's own run (`ownPlan.ts`), not this record. The AI ranks
// the same options the student sees, by the full forecast (R24), and the difficulty decides how often it
// picks the best: one reliability draw per event (R15). Data only (AD-10): one record per event, no text.

import { params } from '../data/params';
import type { Draws } from '../draws';
import { slots } from '../draws';
import { selectEvents } from '../events';
import { type ForecastOption, forecastOptions, type Option } from '../options';
import type { Difficulty } from '../playthrough';
import type { Effect, ReplayPlan } from '../replay';
import { type AdviserRecord, deepFreeze } from './record';

/** R25: the AI's pick for one event, with the AI path's figures (full and visible forecast). */
export type Recommendation = AdviserRecord<'recommendation', 'R25'>;

/** R25's order: the lowest forecast cost, then the earliest week, then the option listed first. */
export function rankOptions(forecasts: readonly ForecastOption[], view: 'full' | 'visible' = 'full'): number[] {
  return forecasts
    .map((f, index) => ({ f: f[view], index }))
    .sort((a, b) => a.f.cost - b.f.cost || a.f.week - b.f.week || a.index - b.index)
    .map(x => x.index);
}

/**
 * R25: the AI's recommendation for event `index`, from the student's state (the decisions before it).
 * Options are ranked by the full forecast (R24). The AI picks the best when the event's reliability draw
 * is below S35 for the difficulty, otherwise the second-best. The record carries the full and the visible
 * (R34) forecast of the recommended option, from the same state.
 *
 * `options` must be built without the student's `h` (`eventOptions(event, ctx)` with no `h`), so hiring is
 * ranked at 12 (R21, revision 11). The card builds its own list with the stepper's `h`. `visibleAt` is
 * the week the event fires: the start of its part in the run so far.
 */
export function recommend(
  plan: ReplayPlan,
  draws: Draws,
  difficulty: Difficulty,
  decisions: readonly Effect[],
  index: number,
  options: readonly Option[],
  visibleAt: number,
): { readonly record: Recommendation; readonly forecasts: readonly ForecastOption[] } {
  if (options.length < 2) throw new RangeError(`An event needs at least 2 options, got ${options.length}`);
  const reliability = slots(draws, 'reliability');
  if (!Number.isInteger(index) || index < 0 || index >= reliability.length) {
    throw new RangeError(`No reliability draw for event ${index}`);
  }
  const event = selectEvents(plan, draws).events[index];
  if (!event) throw new RangeError(`There is no event ${index}`);
  const forecasts = forecastOptions(plan, draws, decisions, index, options, visibleAt);
  const order = rankOptions(forecasts);
  const best = reliability[index] < params.S35.value[difficulty] / 100;
  const pick = forecasts[best ? order[0] : order[1]];
  const record: Recommendation = {
    kind: 'recommendation',
    ruleId: 'R25',
    subject: event.id,
    values: {
      option: pick.option.id,
      index: best ? order[0] : order[1],
      rank: best ? 'best' : 'second',
      cost: pick.full.cost,
      week: pick.full.week,
      visibleCost: pick.visible.cost,
      visibleWeek: pick.visible.week,
    },
  };
  return deepFreeze({ record, forecasts });
}
