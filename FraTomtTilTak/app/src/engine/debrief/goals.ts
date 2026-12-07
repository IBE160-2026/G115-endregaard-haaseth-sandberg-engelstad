// Missed learning goals in the debrief (simulation rules R28, R11, R13, R27, PRD §4.10, FR-27). Each of the
// four goals is missed or not, with the decisions that missed it as ids (event or risk ids, or the parts
// and events of R27's records). Forecasts are R24's, from the student's state at each event. Data only
// (AD-10): the conclusion (story 5.6) words it.

import { deepFreeze } from '../adviser/record';
import { params } from '../data/params';
import type { Draws } from '../draws';
import { forecastOptions } from '../options';
import type { Difficulty } from '../playthrough';
import { type ReplayPlan, replay, reserveUse } from '../replay';
import { knownRisks, responseOutcomes } from '../risks';
import { type StudentChoice, type StudentStep, studentSteps, trust } from './trust';

/** R28's goals in PRD §4.10 order. */
export type GoalId = 'time' | 'resources' | 'risk' | 'ai';

export interface Goal {
  readonly id: GoalId;
  readonly missed: boolean;
  /** The ids of the decisions that missed it, in order. */
  readonly evidence: readonly string[];
  /** Risk is managed only: the cost or time reserve ran out on the final result (R13). */
  readonly ranOut?: boolean;
}

/** The forecast (R24) of every option the student saw at a step, from the student's state. */
const forecastsAt = (plan: ReplayPlan, draws: Draws, s: StudentStep) =>
  forecastOptions(plan, draws, s.before, s.index, s.options, s.visibleAt);

/**
 * Time costs money: the student took the option with the latest completion while a faster option's extra
 * cost was under S14 per week it saves. An opportunity never misses it (R33).
 */
function timeEvidence(plan: ReplayPlan, draws: Draws, steps: readonly StudentStep[]): string[] {
  return steps
    .filter(s => s.event.id !== 'O1' && s.event.id !== 'O2')
    .filter(s => {
      const forecasts = forecastsAt(plan, draws, s);
      const chosen = forecasts[s.options.indexOf(s.chosen)];
      if (forecasts.some(f => f.full.week > chosen.full.week)) return false;
      return forecasts.some(f => {
        const saved = chosen.full.week - f.full.week;
        return saved > 0 && f.option.effect.cost - s.chosen.effect.cost < params.S14.value * saved;
      });
    })
    .map(s => s.event.id);
}

/**
 * Resources have limits: the student hired (at their `h`) where overtime saved at least as many weeks for
 * a lower extra cost, or chose heavy overtime, keeping it after the cap warning (R20).
 */
function resourceEvidence(plan: ReplayPlan, draws: Draws, steps: readonly StudentStep[]): string[] {
  return steps
    .filter(s => {
      if (s.chosen.id === 'heavyOvertime') return true;
      if (s.chosen.id !== 'hire') return false;
      const forecasts = forecastsAt(plan, draws, s);
      const hire = forecasts[s.options.indexOf(s.chosen)];
      const overtime = forecasts.find(f => f.option.id === 'overtime' || f.option.id === 'heavyOvertime');
      return (
        overtime !== undefined &&
        overtime.full.week <= hire.full.week &&
        overtime.option.effect.cost < hire.option.effect.cost
      );
    })
    .map(s => s.event.id);
}

/** Risk is managed: known risks accepted in stage 1 while reduce or avoid had a strictly lower expected total. */
function riskEvidence(plan: ReplayPlan): string[] {
  return knownRisks(plan.concept)
    .filter(cr => (plan.choices[cr.risk.id] ?? 'accept') === 'accept')
    .filter(cr => {
      const outcomes = responseOutcomes(cr).filter(o => o.offered);
      const accept = outcomes.find(o => o.response === 'accept');
      return outcomes.some(
        o => (o.response === 'reduce' || o.response === 'avoid') && accept && o.expectedExact < accept.expectedExact,
      );
    })
    .map(cr => cr.risk.id);
}

/** R28: the four learning goals of a playthrough. `choices` are the student's stage 2 choices in event order. */
export function goals(
  plan: ReplayPlan,
  draws: Draws,
  difficulty: Difficulty,
  choices: readonly StudentChoice[],
): readonly Goal[] {
  const { steps, effects } = studentSteps(plan, draws, choices);
  const final = replay(plan, draws, (_e, i) => effects[i]);
  const time = timeEvidence(plan, draws, steps);
  const resources = resourceEvidence(plan, draws, steps);
  const risk = riskEvidence(plan);
  const { ranOut } = reserveUse(plan, final);
  const { records } = trust(plan, draws, difficulty, choices);
  const weighed = records.filter(r => r.followed !== r.right);
  return deepFreeze([
    { id: 'time', missed: time.length > 0, evidence: time },
    { id: 'resources', missed: resources.length > 0, evidence: resources },
    { id: 'risk', missed: risk.length > 0 || ranOut, evidence: risk, ranOut },
    // At least half: 2 × count ≥ all recommendations, in integers.
    { id: 'ai', missed: 2 * weighed.length >= records.length, evidence: weighed.map(r => r.subject) },
  ]);
}
