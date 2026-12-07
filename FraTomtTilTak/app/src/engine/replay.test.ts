import { describe, expect, it } from 'vitest';
import { drawTable } from '../../test/draws';
import {
  baseCost,
  type Concept,
  constructionWeeks,
  type Durations,
  PARTS,
  referenceDurations,
  totalWeeks,
} from './concept';
import { params, type System } from './data/params';
import { drawAll } from './draws';
import { selectEvents } from './events';
import { type Effect, type Policy, type ReplayPlan, replay, reserveUse, timelineAt } from './replay';
import { suggestedResponses } from './risks';
import { suggestedPlan } from './targets';

const steel7: Concept = { floors: 7, system: 'steel' };
const estimatesC: Durations = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };
/** Example (c): all four risks accepted, upfront 0, reserve 4 weeks and 3.000. */
const planC: ReplayPlan = {
  concept: steel7,
  durations: estimatesC,
  choices: { E4: 'accept', E5: 'accept', E2: 'accept', E3: 'accept' },
  reserve: { weeks: 4, cost: 3_000_000 },
  upfront: 0,
  costExclReserve: baseCost(steel7, constructionWeeks(estimatesC)),
};
/** Examples (c), (d), (h): the deviations of (c), only E5 occurring, no opportunity. Events E1, E5, E8. */
const drawsD = drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9] });

const none: Effect = { cost: 0, idle: 0 };
/** A policy from effects by event id; ids not listed are undecided. */
const decide =
  (effects: Partial<Record<string, Effect>>): Policy =>
  event =>
    effects[event.id] ?? null;
/** Example (d), the student: take the delay, take E5's impact (R10: 4 weeks, 2.000), E8 later (S34). */
const studentD = decide({
  E1: none,
  E5: { cost: 2_000_000, idle: 4 },
  E8: { cost: params.S34.value.later.cost, idle: 0 },
});
const overtime: Effect = { cost: 546_000, idle: 0, work: 14 };

describe('R24 the full forecast', () => {
  it('R24 example (c): taking the delay gives 168.154 and week 65', () => {
    const run = replay(planC, drawsD, decide({ E1: none }));
    expect([run.cost, run.week]).toEqual([168_154_000, 65]);
  });

  it('R24 example (c): with overtime (14 weeks, 0.546) the forecast is 168.100 and week 63', () => {
    const run = replay(planC, drawsD, decide({ E1: overtime }));
    expect([run.cost, run.week]).toEqual([168_100_000, 63]);
  });

  it('R24 example (d): the student path ends at 174.354 in week 69', () => {
    const run = replay(planC, drawsD, studentD);
    expect([run.cost, run.week]).toEqual([174_354_000, 69]);
    expect(run.parts.ground).toEqual({ start: 12, work: 16, idle: 4, finish: 32 });
  });

  it('R24 upfront response costs are part of every run', () => {
    const withUpfront = { ...planC, upfront: 740_000, costExclReserve: planC.costExclReserve + 740_000 };
    for (const policy of [decide({}), studentD]) {
      expect(replay(withUpfront, drawsD, policy).cost - replay(planC, drawsD, policy).cost).toBe(740_000);
    }
  });

  it('R24 two effects at one part: idle weeks and costs add up, and the last work weeks count', () => {
    // E1 and E5 both fire at groundworks: E1 overtime (14 work weeks), E5 overtime on the part (12).
    const run = replay(planC, drawsD, decide({ E1: overtime, E5: { cost: 100_000, idle: 2, work: 12 }, E8: none }));
    expect(run.parts.ground).toEqual({ start: 12, work: 12, idle: 2, finish: 26 });
    expect(run.cost).toBe(baseCost(steel7, 14 + 37) + 546_000 + 100_000);
  });

  it('R24 the caller’s effect objects are not frozen by the run', () => {
    const mine: Effect = { cost: 0, idle: 0 };
    replay(planC, drawsD, () => mine);
    expect(Object.isFrozen(mine)).toBe(false);
  });
});

describe('R34 the visible forecast', () => {
  it('R34 example (h): week 0 shows 163.354 and week 49; the full forecast is 168.154 and week 65', () => {
    const visible = replay(planC, drawsD, decide({}), { visibleAt: 0 });
    const full = replay(planC, drawsD, decide({}));
    expect([visible.cost, visible.week, full.cost, full.week]).toEqual([163_354_000, 49, 168_154_000, 65]);
  });

  it('R34 example (h): at week 12 the overrun shows before the decision, and taking the delay leaves 165.154, week 55', () => {
    const before = replay(planC, drawsD, decide({}), { visibleAt: 12 });
    const after = replay(planC, drawsD, decide({ E1: none }), { visibleAt: 12 });
    expect([before.cost, before.week]).toEqual([165_154_000, 55]);
    expect([after.cost, after.week]).toEqual([165_154_000, 55]);
  });

  it('R34 example (h): at week 12 with overtime the forecast is 165.100 and week 53', () => {
    const run = replay(planC, drawsD, decide({ E1: overtime }), { visibleAt: 12 });
    expect([run.cost, run.week]).toEqual([165_100_000, 53]);
  });

  const systems: System[] = ['cast', 'precast', 'steel', 'clt'];
  it('R34 over 500 seeds: at week 0 it is the plan without reserve, and once every part has started it is the full forecast', () => {
    for (let seed = 0; seed < 500; seed++) {
      const concept: Concept = { floors: 3 + (seed % 5), system: systems[seed % 4] };
      const reference = referenceDurations(concept);
      const durations = Object.fromEntries(
        PARTS.map((p, i) => [p, p === 'permit' ? 12 : Math.max(1, reference[p] + ((seed >> i) % 5) - 2)]),
      ) as Durations;
      const choices = suggestedResponses(concept);
      const plan: ReplayPlan = {
        concept,
        durations,
        choices,
        reserve: { weeks: 4, cost: 3_000_000 },
        upfront: 0,
        costExclReserve: baseCost(concept, constructionWeeks(durations)),
      };
      const draws = drawAll(seed);
      const all: Policy = () => none;
      const start = replay(plan, draws, all, { visibleAt: 0 });
      expect([start.cost, start.week], `seed ${seed}`).toEqual([plan.costExclReserve, totalWeeks(durations)]);
      const full = replay(plan, draws, all);
      expect(replay(plan, draws, all, { visibleAt: full.parts.handover.start }), `seed ${seed}`).toEqual(full);
      expect(replay(plan, draws, all)).toEqual(full);
    }
  });
});

describe('R13 the reserve in stage 2', () => {
  it('R13 example (d): all 3.000 and all 4 weeks are used, and the reserve ran out', () => {
    const run = replay(planC, drawsD, studentD);
    expect(reserveUse(planC, run)).toEqual({ cost: 3_000_000, weeks: 4, ranOut: true });
  });

  it('R13 a result under the plan without reserve uses nothing, and unused reserve is not spent', () => {
    expect(reserveUse(planC, { cost: 160_000_000, week: 45 })).toEqual({ cost: 0, weeks: 0, ranOut: false });
  });

  it('R13 the reserve runs out only when an overrun is larger than it: exactly the reserve is not out', () => {
    expect(reserveUse(planC, { cost: 166_354_000, week: 53 })).toEqual({ cost: 3_000_000, weeks: 4, ranOut: false });
    expect(reserveUse(planC, { cost: 166_354_000, week: 54 }).ranOut).toBe(true);
    expect(reserveUse(planC, { cost: 166_355_000, week: 53 }).ranOut).toBe(true);
  });
});

describe('R19 playback over a run', () => {
  it('R19 the cursor stops at the start of the first undecided event, and waits for it', () => {
    const run = replay(planC, drawsD, decide({}));
    const t = timelineAt(run, 30);
    expect(t.week).toBe(12);
    expect(t.waitingFor).toBe(0);
    expect(t.parts.permit).toEqual({ done: 12, of: 12 });
    expect(t.parts.ground).toEqual({ done: 0, of: 16 });
  });

  it('R19 with every event decided the cursor stops at the end, and every part is done', () => {
    const run = replay(planC, drawsD, studentD);
    const t = timelineAt(run, 500);
    expect(t.week).toBe(69);
    expect(t.waitingFor).toBeNull();
    for (const p of PARTS) expect(t.parts[p].done).toBe(t.parts[p].of);
  });

  it('R19 progress never goes back and never passes a part’s duration', () => {
    const run = replay(planC, drawsD, studentD);
    let last = timelineAt(run, 0);
    for (let w = 1; w <= run.week + 2; w++) {
      const t = timelineAt(run, w);
      for (const p of PARTS) {
        expect(t.parts[p].done).toBeGreaterThanOrEqual(last.parts[p].done);
        expect(t.parts[p].done).toBeLessThanOrEqual(t.parts[p].of);
      }
      last = t;
    }
  });
});

describe('replay is pure and checks its input', () => {
  it('the run is deeply frozen, and the events are those of selectEvents in firing order', () => {
    const run = replay(suggestedPlanAsReplay(), drawAll(115), () => none);
    expect(Object.isFrozen(run.parts.ground) && Object.isFrozen(run.events[0])).toBe(true);
    expect(run.events.map(e => e.event)).toEqual(selectEvents(suggestedPlanAsReplay(), drawAll(115)).events);
  });

  it('negative or fractional weeks, a fractional cost, or a negative cursor are refused', () => {
    expect(() => replay(planC, drawsD, () => ({ cost: 0, idle: -1 }))).toThrow(RangeError);
    expect(() => replay(planC, drawsD, () => ({ cost: 0, idle: 0, work: 1.5 }))).toThrow(RangeError);
    expect(() => replay(planC, drawsD, () => ({ cost: 0.5, idle: 0 }))).toThrow(RangeError);
    expect(() => replay(planC, drawsD, decide({}), { visibleAt: -1 })).toThrow(RangeError);
    expect(() => timelineAt(replay(planC, drawsD, decide({})), -1)).toThrow(RangeError);
  });
});

function suggestedPlanAsReplay(): ReplayPlan {
  return suggestedPlan(steel7);
}
