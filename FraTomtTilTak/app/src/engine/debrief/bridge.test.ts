import { describe, expect, it } from 'vitest';
import { drawTable } from '../../../test/draws';
import { aiPath } from '../adviser/aiPath';
import { baseCost, type Concept, constructionWeeks, type Durations, planCost, referenceDurations } from '../concept';
import type { System } from '../data/params';
import { drawAll } from '../draws';
import { selectEvents } from '../events';
import { eventOptions, opportunityOptions } from '../options';
import type { Difficulty } from '../playthrough';
import { type Effect, modeAt, type ReplayPlan, replay, reserveUse } from '../replay';
import { type Choices, exposure, knownRisks, responseOutcomes, suggestedReserve } from '../risks';
import { targets } from '../targets';
import { bridge } from './bridge';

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
/** A plan consistent with its concept and choices: reference durations, upfront, reserve and costs (R8, R12). */
const planFor = (concept: Concept, choices: Choices): ReplayPlan => {
  const durations = referenceDurations(concept);
  const upfront = exposure(concept, choices).upfront;
  return {
    concept,
    durations,
    choices,
    reserve: suggestedReserve(concept, choices),
    upfront,
    costExclReserve: planCost(baseCost(concept, constructionWeeks(durations)), upfront, 0),
  };
};
const tableCD = (opportunity?: [number, number]) =>
  drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9], opportunity });
/** Example (d): E1 the delay, E5 the impact, E8 later. */
const delay: Effect = { cost: 0, idle: 0 };
const impactE5: Effect = { cost: 2_000_000, idle: 4 };
const laterE8: Effect = { cost: 3_000_000, idle: 0 };
const takeO1 = opportunityOptions('O1')[0].effect;

const costs = (b: ReturnType<typeof bridge>) => b.causes.map(c => c.cost);
const sum = (xs: number[]) => xs.reduce((a, x) => a + x, 0);
const pick = ({ cost, week }: { cost: number; week: number }) => ({ cost, week });

describe('R26 the budget bridge', () => {
  // Examples (d) and (g) also give run 3 (173.800 and 172.900) and causes 3 and 4 (+5.646 / +4.746 and
  // +0.554). In the AI's own run E5 offers heavy overtime, which R25 ranks best, so run 3 is 0.110 lower
  // here and the split between causes 3 and 4 differs; their sum does not. Open for the group (spec 5.1).
  it.todo('R26 examples (d), (g): run 3 173.800 and 172.900, causes 3 and 4 +5.646 / +4.746 and +0.554');

  it('R26 example (d): plan 163.354/49, run 2 168.154/65, final 174.354/69; causes −7.646, +4.800, then +6.200 together; sum +3.354', () => {
    const b = bridge(planC, tableCD(), 'easy', [delay, impactE5, laterE8]);
    expect(b.runs.plan).toEqual({ cost: 163_354_000, week: 49 });
    expect(b.runs.estimate).toEqual({ cost: 168_154_000, week: 65 });
    expect(b.runs.final).toEqual({ cost: 174_354_000, week: 69 });
    expect(b.causes.map(c => c.id)).toEqual(['plan', 'estimate', 'events', 'decisions']);
    expect(costs(b).slice(0, 2)).toEqual([-7_646_000, 4_800_000]);
    expect(costs(b)[2] + costs(b)[3]).toBe(6_200_000);
    expect(b.runs.ai).toEqual(pick(aiPath(planC, tableCD(), 'easy').run));
    expect(sum(costs(b))).toBe(3_354_000);
    expect(b.target).toEqual(targets());
  });

  it('R26 example (d), R13: the reserve line is 3.000 of 3.000 and 4 of 4 weeks, ran out, and not a cause', () => {
    const b = bridge(planC, tableCD(), 'easy', [delay, impactE5, laterE8]);
    expect(b.reserve).toEqual({ cost: 3_000_000, weeks: 4, ranOut: true });
    expect(b.causes).toHaveLength(4);
    expect(sum(costs(b))).toBe(b.runs.final.cost - b.target.cost);
  });

  it('R26 example (g): final 173.454/70; causes −7.646, +4.800, then +5.300 together; sum +2.454', () => {
    const b = bridge(planC, tableCD([0.2, 0.2]), 'easy', [delay, impactE5, takeO1, laterE8]);
    expect(b.runs.final).toEqual({ cost: 173_454_000, week: 70 });
    expect(costs(b).slice(0, 2)).toEqual([-7_646_000, 4_800_000]);
    expect(costs(b)[2] + costs(b)[3]).toBe(5_300_000);
    expect(b.runs.ai).toEqual(pick(aiPath(planC, tableCD([0.2, 0.2]), 'easy').run));
    expect(sum(costs(b))).toBe(2_454_000);
  });

  it('R26 per the story 5.1 Decision: run 3 173.690 (67) in (d), causes −7.646, +4.800, +5.536, +0.664; 172.790 (68) in (g)', () => {
    const d = bridge(planC, tableCD(), 'easy', [delay, impactE5, laterE8]);
    expect(d.runs.ai).toEqual({ cost: 173_690_000, week: 67 });
    expect(costs(d)).toEqual([-7_646_000, 4_800_000, 5_536_000, 664_000]);
    const g = bridge(planC, tableCD([0.2, 0.2]), 'easy', [delay, impactE5, takeO1, laterE8]);
    expect(g.runs.ai).toEqual({ cost: 172_790_000, week: 68 });
  });

  it('R26 a student who follows the AI has no decisions cause', () => {
    for (const difficulty of ['easy', 'hard'] as const) {
      const b = bridge(planC, tableCD([0.2, 0.2]), difficulty, aiPath(planC, tableCD([0.2, 0.2]), difficulty).effects);
      expect(b.causes[3].cost).toBe(0);
      expect(b.runs.final).toEqual(b.runs.ai);
    }
  });

  it('R26 one decision per event, or it throws', () => {
    expect(() => bridge(planC, tableCD(), 'easy', [delay, impactE5])).toThrow(RangeError);
    expect(() => bridge(planC, tableCD(), 'easy', [delay, impactE5, laterE8, delay])).toThrow(RangeError);
  });

  it('R26 is deterministic and deeply frozen', () => {
    const b = bridge(planC, tableCD(), 'easy', [delay, impactE5, laterE8]);
    expect(bridge(planC, tableCD(), 'easy', [delay, impactE5, laterE8])).toEqual(b);
    expect(Object.isFrozen(b)).toBe(true);
    expect(Object.isFrozen(b.causes[0])).toBe(true);
    expect(Object.isFrozen(b.runs.plan)).toBe(true);
    expect(Object.isFrozen(b.reserve)).toBe(true);
    expect(Object.isFrozen(b.target)).toBe(true);
  });

  const systems: System[] = ['cast', 'precast', 'steel', 'clt'];
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
  it('R26 over 300 seeds: the causes sum exactly to final − target, and run 3 is the AI path', () => {
    for (let seed = 0; seed < 300; seed++) {
      const concept: Concept = { floors: 3 + (seed % 5), system: systems[seed % 4] };
      // Only responses the risk offers (R11), so the plan's upfront and reserve can be derived.
      const choices = Object.fromEntries(
        knownRisks(concept).map((r, i) => {
          const offered = responseOutcomes(r).filter(o => o.offered);
          return [r.risk.id, offered[(seed >> i) % offered.length].response];
        }),
      );
      const plan = planFor(concept, choices);
      const draws = drawAll(seed);
      const difficulty = difficulties[seed % 3];
      // The student picks some valid option at each event, from the student's own state.
      const { actual, events } = selectEvents(plan, draws);
      const decisions: Effect[] = [];
      events.forEach((event, index) => {
        const run = replay(plan, draws, (_e, i) => decisions[i] ?? null);
        const options = eventOptions(event, { concept, choices, W: actual[event.part], mode: modeAt(run, event.part) });
        decisions.push(options[(seed + index) % options.length].effect);
      });
      const b = bridge(plan, draws, difficulty, decisions);
      const at = `seed ${seed}`;
      expect(sum(costs(b)), at).toBe(b.runs.final.cost - b.target.cost);
      for (const c of costs(b)) expect(Number.isSafeInteger(c), at).toBe(true);
      const ai = aiPath(plan, draws, difficulty).run;
      expect(b.runs.ai, at).toEqual(pick(ai));
      expect(b.reserve, at).toEqual(reserveUse(plan, b.runs.final));
    }
  });
});
