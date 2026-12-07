import { describe, expect, it } from 'vitest';
import { drawTable } from '../../../test/draws';
import { baseCost, type Concept, constructionWeeks, type Durations, planCost, referenceDurations } from '../concept';
import type { System } from '../data/params';
import { drawAll } from '../draws';
import { selectEvents } from '../events';
import { eventOptions } from '../options';
import type { Difficulty } from '../playthrough';
import { type Effect, modeAt, type ReplayPlan, replay } from '../replay';
import { type Choices, exposure, knownRisks, responseOutcomes, suggestedReserve } from '../risks';
import { aiPath } from './aiPath';
import { recommend } from './recommend';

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

describe('R26 run 3: the AI path', () => {
  // Examples (d) and (g) give run 3 as 173.800 (week 67) and 172.900 (week 68), with the AI taking the E5
  // alternative. In the AI's own run E1 is on overtime, so E5 also offers heavy overtime (R20, R22), and
  // R25 ranks it best (171.090 against 171.200), giving 173.690 and 172.790. The document's tables rank E5
  // from the student's state. Left open for the group; see the story 5.1 spec.
  it.todo('R26 examples (d), (g): run 3 173.800 (week 67) and 172.900 (week 68)');

  it('R26 example (d): the AI path takes overtime at E1 and approves E8 now, all three ranked best on easy', () => {
    const path = aiPath(planC, tableCD(), 'easy');
    expect(path.records.map(r => [r.subject, r.values.rank])).toEqual([
      ['E1', 'best'],
      ['E5', 'best'],
      ['E8', 'best'],
    ]);
    expect(path.records[0].values.option).toBe('overtime');
    expect(path.records[2].values.option).toBe('now');
    expect(path.run.events.map(e => e.effect)).toEqual(path.effects);
  });

  it('R26 per the story 5.1 Decision: in its own run the AI takes heavy overtime at E5, 173.690 in week 67', () => {
    const path = aiPath(planC, tableCD(), 'easy');
    expect(path.records[1].values.option).toBe('heavyOvertime');
    expect([path.run.cost, path.run.week]).toEqual([173_690_000, 67]);
  });

  it('R26 example (g): the AI path also takes O1, and it saves 0.900 net and costs one week against (d)', () => {
    const path = aiPath(planC, tableCD([0.2, 0.2]), 'easy');
    expect(path.records.map(r => r.subject)).toEqual(['E1', 'E5', 'O1', 'E8']);
    expect(path.records[2].values.option).toBe('take');
    const d = aiPath(planC, tableCD(), 'easy').run;
    expect([path.run.cost - d.cost, path.run.week - d.week]).toEqual([-900_000, 1]);
  });

  it('R26 is deterministic and deeply frozen', () => {
    const a = aiPath(planC, tableCD(), 'hard');
    expect(aiPath(planC, tableCD(), 'hard')).toEqual(a);
    expect(Object.isFrozen(a)).toBe(true);
    expect(Object.isFrozen(a.effects[0])).toBe(true);
    expect(Object.isFrozen(a.records[0].values)).toBe(true);
    expect(Object.isFrozen(a.run.parts.ground)).toBe(true);
  });

  const systems: System[] = ['cast', 'precast', 'steel', 'clt'];
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
  it('R26 over 300 seeds: each step is the option R25 recommends from the AI path so far', () => {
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
      const path = aiPath(plan, draws, difficulty);
      const { actual, events } = selectEvents(plan, draws);
      expect(path.effects.length, `seed ${seed}`).toBe(events.length);
      const decisions: Effect[] = [];
      events.forEach((event, index) => {
        const run = replay(plan, draws, (_e, i) => decisions[i] ?? null);
        const ctx = { concept, choices, W: actual[event.part], mode: modeAt(run, event.part) };
        const options = eventOptions(event, ctx);
        const { record } = recommend(plan, draws, difficulty, decisions, index, options, run.events[index].week);
        expect(record, `seed ${seed} event ${index}`).toEqual(path.records[index]);
        decisions.push(options[record.values.index as number].effect);
      });
      expect(path.effects, `seed ${seed}`).toEqual(decisions);
      const final = replay(plan, draws, (_e, i) => decisions[i]);
      expect([path.run.cost, path.run.week], `seed ${seed}`).toEqual([final.cost, final.week]);
    }
  });
});
