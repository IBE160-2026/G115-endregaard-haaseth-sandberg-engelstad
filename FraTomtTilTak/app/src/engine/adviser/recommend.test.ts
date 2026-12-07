import { describe, expect, it } from 'vitest';
import { drawTable } from '../../../test/draws';
import { baseCost, type Concept, constructionWeeks, type Durations } from '../concept';
import type { Response, System } from '../data/params';
import { type Draws, drawAll } from '../draws';
import { selectEvents } from '../events';
import {
  type ForecastOption,
  eventOptions,
  type Option,
  opportunityOptions,
  overrunOptions,
  riskOptions,
} from '../options';
import type { Difficulty } from '../playthrough';
import { type Effect, modeAt, type ReplayPlan, replay } from '../replay';
import { knownRisks } from '../risks';
import { suggestedPlan } from '../targets';
import { rankOptions, recommend } from './recommend';

const steel7: Concept = { floors: 7, system: 'steel' };
const estimatesC: Durations = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };
const planC: ReplayPlan = {
  concept: steel7,
  durations: estimatesC,
  choices: { E4: 'accept', E5: 'accept', E2: 'accept', E3: 'accept' },
  reserve: { weeks: 4, cost: 3_000_000 },
  upfront: 0,
  costExclReserve: baseCost(steel7, constructionWeeks(estimatesC)),
};
/** Examples (c), (d): E1 and E5 at groundworks, then E8; (g) adds O1 with slots 15–16 at 0.20. */
const drawsD = drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9] });
const delay: Effect = { cost: 0, idle: 0 };
const impactE5: Effect = { cost: 2_000_000, idle: 4 };

/** Options of every event in turn, each decided as its first option, with the AI's pick at each. */
function walk(plan: ReplayPlan, draws: Draws, difficulty: Difficulty) {
  const { actual, events } = selectEvents(plan, draws);
  const decisions: Effect[] = [];
  return events.map((event, index) => {
    const run = replay(plan, draws, (_e, i) => decisions[i] ?? null);
    const options = eventOptions(event, {
      concept: plan.concept,
      choices: plan.choices,
      W: actual[event.part],
      mode: modeAt(run, event.part),
    });
    const result = recommend(plan, draws, difficulty, decisions, index, options, run.events[index].week);
    decisions.push(options[0].effect);
    return result;
  });
}

describe('R25 the AI recommendation', () => {
  it('R25 example (c) on easy: the AI recommends overtime (168.100)', () => {
    const { record } = recommend(planC, drawsD, 'easy', [], 0, overrunOptions('ground', 16, null), 12);
    expect(record.values).toMatchObject({ option: 'overtime', rank: 'best', cost: 168_100_000, week: 63 });
    expect(record.subject).toBe('E1');
  });

  it('R25 example (i): medium is best each time; hard is second-best, best, second-best', () => {
    const plan = suggestedPlan(steel7);
    expect(walk(plan, drawAll(115), 'medium').map(r => [r.record.subject, r.record.values.rank])).toEqual([
      ['E5', 'best'],
      ['E1', 'best'],
      ['E8', 'best'],
    ]);
    expect(walk(plan, drawAll(115), 'hard').map(r => r.record.values.rank)).toEqual(['second', 'best', 'second']);
  });

  it('R25 example (g) on easy: the AI recommends taking O1 (170.454)', () => {
    const drawsG = drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9], opportunity: [0.2, 0.2] });
    const { record } = recommend(planC, drawsG, 'easy', [delay, impactE5], 2, opportunityOptions('O1'), 12);
    expect(record.values).toMatchObject({ option: 'take', cost: 170_454_000, week: 70 });
  });

  it('R25 a tie on cost goes to the earlier week, then to the option listed first', () => {
    const f = (cost: number, week: number) => ({ full: { cost, week }, visible: { cost, week } }) as ForecastOption;
    expect(rankOptions([f(10, 5), f(10, 4), f(9, 9)])).toEqual([2, 1, 0]);
    expect(rankOptions([f(10, 5), f(10, 5), f(10, 5)])).toEqual([0, 1, 2]);
  });

  it('R25 example (d): the AI path at E5 is the alternative, 171.254 in week 67, from the same state as the student', () => {
    const options = riskOptions(steel7, planC.choices, 'E5', 'ground', 16, null);
    const { record, forecasts } = recommend(planC, drawsD, 'easy', [delay], 1, options, 12);
    expect(record.values).toMatchObject({ option: 'alternative', cost: 171_254_000, week: 67 });
    const alternative = forecasts.find(x => x.option.id === 'alternative');
    expect([record.values.visibleCost, record.values.visibleWeek]).toEqual([
      alternative?.visible.cost,
      alternative?.visible.week,
    ]);
  });

  it('R25 fewer than 2 options, or an event with no reliability draw, is refused', () => {
    const one = overrunOptions('ground', 16, null).slice(0, 1) as Option[];
    expect(() => recommend(planC, drawsD, 'easy', [], 0, one, 12)).toThrow(RangeError);
    expect(() => recommend(planC, drawsD, 'easy', [], 6, overrunOptions('ground', 16, null), 12)).toThrow(RangeError);
    expect(() => recommend(planC, drawsD, 'easy', [], 5, overrunOptions('ground', 16, null), 12)).toThrow(RangeError);
  });
});

describe('R34 the ranking is the same in both views', () => {
  const systems: System[] = ['cast', 'precast', 'steel', 'clt'];
  const responses: Response[] = ['accept', 'reduce', 'transfer', 'avoid'];
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
  it('R34 over 300 seeds: R24 and R34 rank every event’s options in the same order, with the same differences', () => {
    for (let seed = 0; seed < 300; seed++) {
      const concept: Concept = { floors: 3 + (seed % 5), system: systems[seed % 4] };
      const choices = Object.fromEntries(knownRisks(concept).map((r, i) => [r.risk.id, responses[(seed >> i) % 4]]));
      const plan: ReplayPlan = { ...planC, concept, choices };
      const difficulty = difficulties[seed % 3];
      for (const { record, forecasts } of walk(plan, drawAll(seed), difficulty)) {
        const full = rankOptions(forecasts, 'full');
        expect(rankOptions(forecasts, 'visible'), `seed ${seed}`).toEqual(full);
        const gap = (f: ForecastOption) => [f.full.cost - f.visible.cost, f.full.week - f.visible.week];
        for (const f of forecasts) expect(gap(f)).toEqual(gap(forecasts[0]));
        if (difficulty === 'easy') expect(record.values.rank).toBe('best');
        expect(Object.isFrozen(record.values)).toBe(true);
      }
    }
  });
});
