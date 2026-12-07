import { describe, expect, it } from 'vitest';
import { drawTable } from '../../test/draws';
import { type Concept, type Durations, PARTS, referenceDurations } from './concept';
import type { Response, System } from './data/params';
import { drawAll } from './draws';
import { actualDurations, type EventPlan, selectEvents } from './events';
import { knownRisks } from './risks';
import { suggestedPlan } from './targets';

const steel7: Concept = { floors: 7, system: 'steel' };
const estimatesC: Durations = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };
const accepted = { E4: 'accept', E5: 'accept', E2: 'accept', E3: 'accept' } as const;
const planC: EventPlan = { concept: steel7, durations: estimatesC, choices: accepted };
/** Example (c): +20, +10, 0, +30, −10 % on parts 2 to 6. */
const deviationsC = [20, 10, 0, 30, -10] as const;
/** Example (d): only E5 occurs by `u < p` (E4, E5, E2, E3 in R10 order); slot 15 ≥ 0.30. */
const drawsD = drawTable({ deviations: deviationsC, risk: [0.9, 0.1, 0.9, 0.9] });
/** Estimates no actual duration can pass: no part has a positive gap. */
const generous: Durations = { permit: 12, ground: 99, frame: 99, envelope: 99, interior: 99, handover: 99 };
const ids = (plan: EventPlan, draws: ReturnType<typeof drawAll>) =>
  selectEvents(plan, draws).events.map(e => `${e.id}@${e.part}`);

describe('R16 actual durations', () => {
  it('R16 example (c): actual durations are 12, 16, 9, 10, 13, 5', () => {
    const actual = actualDurations(steel7, drawTable({ deviations: deviationsC }));
    expect(PARTS.map(p => actual[p])).toEqual([12, 16, 9, 10, 13, 5]);
  });

  it('R16 the permit always takes its 12 reference weeks, and the estimates change nothing', () => {
    for (const seed of [0, 1, 115, 4_000_000_000]) {
      const draws = drawAll(seed);
      expect(selectEvents(planC, draws).actual.permit).toBe(12);
      expect(selectEvents(planC, draws).actual).toEqual(
        selectEvents({ ...planC, durations: referenceDurations(steel7) }, draws).actual,
      );
    }
  });
});

describe('R18 the estimate overrun', () => {
  it('R18 example (c): the overrun hits groundworks with size 6', () => {
    const e1 = selectEvents(planC, drawsD).events.find(e => e.id === 'E1');
    expect(e1).toEqual({ id: 'E1', part: 'ground', size: 6 });
  });

  it('R18 with no positive gap, the eligible risk with the next-lowest u ÷ p takes its place', () => {
    // E5 occurs (0.1 < 0.40). Next by u ÷ p: E2 0.9/35 < E4 0.9/30 < E3 0.9/25.
    expect(ids({ ...planC, durations: generous }, drawsD)).toEqual(['E5@ground', 'E2@frame', 'E8@interior']);
  });

  it('R18 with two risks occurring and no gap, the replacement is a third risk: n = 4, so no opportunity', () => {
    // E4 and E5 occur by u < p; E2 (0.9/35) beats E3 (0.9/25) as the replacement. Slot 15 at 0 would
    // give an opportunity at n = 3.
    const draws = drawTable({ deviations: deviationsC, risk: [0.05, 0.1, 0.9, 0.9], opportunity: [0, 0] });
    expect(ids({ ...planC, durations: generous }, draws)).toEqual([
      'E4@ground',
      'E5@ground',
      'E2@frame',
      'E8@interior',
    ]);
  });

  it('R18 a tie in gaps goes to the earlier part', () => {
    // Actual 16, 9, 10, 13, 5; estimates give gaps 3, 3, 0, 0, 0.
    const tied: Durations = { ...generous, ground: 13, frame: 6 };
    const e1 = selectEvents({ ...planC, durations: tied }, drawsD).events.find(e => e.id === 'E1');
    expect(e1).toEqual({ id: 'E1', part: 'ground', size: 3 });
  });
});

describe('R17 external risks', () => {
  it('R17 example (i): only E5 occurs on seed 115 with the reference plan', () => {
    const known = new Set<string>(knownRisks(steel7).map(r => r.risk.id));
    const risks = selectEvents(suggestedPlan(steel7), drawAll(115)).events.filter(e => known.has(e.id));
    expect(risks.map(e => e.id)).toEqual(['E5']);
  });

  it('R17 example (i): with E5 avoided, E2 occurs instead and every other slot keeps its use', () => {
    const plan = suggestedPlan(steel7);
    const avoided = { ...plan, choices: { ...plan.choices, E5: 'avoid' as Response } };
    const before = selectEvents(plan, drawAll(115));
    const after = selectEvents(avoided, drawAll(115));
    expect(after.events.map(e => e.id)).toEqual(['E2', 'E1', 'E8']);
    expect(after.actual).toEqual(before.actual);
    expect(after.events.find(e => e.id === 'E1')).toEqual(before.events.find(e => e.id === 'E1'));
  });

  it('R17 when three risks qualify, the two with the lowest u occur', () => {
    const draws = drawTable({ deviations: deviationsC, risk: [0.05, 0.1, 0.02, 0.9] });
    expect(ids(planC, draws)).toEqual(['E1@ground', 'E4@ground', 'E2@frame', 'E8@interior']);
  });

  it('R17 with every risk avoided, no known risk occurs', () => {
    const avoidAll = { E4: 'avoid', E5: 'avoid', E2: 'avoid', E3: 'avoid' } as const;
    const events = selectEvents({ ...planC, choices: avoidAll }, drawsD).events;
    // n = 2, so R33 adds an opportunity; no known risk is among the events.
    expect(events.map(e => e.id)).toEqual(['E1', 'O2', 'E8']);
  });
});

describe('R19 event order', () => {
  it('R19 example (d): E1 and E5 at groundworks, then E8 at technical and interior', () => {
    expect(ids(planC, drawsD)).toEqual(['E1@ground', 'E5@ground', 'E8@interior']);
  });

  it('R19 two risks at the same part come in R10 table order, whatever their draws (revision 9)', () => {
    // E5 has the lower u, but E4 comes first in R10's table.
    const draws = drawTable({ deviations: deviationsC, risk: [0.2, 0.01, 0.9, 0.9] });
    expect(ids(planC, draws)).toEqual(['E1@ground', 'E4@ground', 'E5@ground', 'E8@interior']);
  });
});

describe('R33 opportunities', () => {
  it('R33 example (g): n = 3 and slot 15 0.20 < 0.30, so O1 at groundworks, after E1 and E5', () => {
    const draws = drawTable({ deviations: deviationsC, risk: [0.9, 0.1, 0.9, 0.9], opportunity: [0.2, 0.2] });
    expect(ids(planC, draws)).toEqual(['E1@ground', 'E5@ground', 'O1@ground', 'E8@interior']);
  });

  it('R33 example (i): n = 3 and 0.5104 ≥ 0.30, so no opportunity', () => {
    expect(ids(suggestedPlan(steel7), drawAll(115))).toEqual(['E5@ground', 'E1@envelope', 'E8@interior']);
  });

  it('R33 at n = 3 slot 15 must be below 0.30: exactly 0.30 gives none', () => {
    const draws = drawTable({ deviations: deviationsC, risk: [0.9, 0.1, 0.9, 0.9], opportunity: [0.3, 0.2] });
    expect(ids(planC, draws)).toEqual(['E1@ground', 'E5@ground', 'E8@interior']);
  });

  it('R33 at n = 4 no opportunity occurs, even with slot 15 at 0', () => {
    const draws = drawTable({ deviations: deviationsC, risk: [0.05, 0.1, 0.9, 0.9], opportunity: [0, 0] });
    expect(ids(planC, draws).filter(id => id.startsWith('O'))).toEqual([]);
  });

  it('R33 at n < 3 one always occurs; slot 16 picks O2 at the envelope', () => {
    const avoidAll = { E4: 'avoid', E5: 'avoid', E2: 'avoid', E3: 'avoid' } as const;
    const draws = drawTable({ deviations: deviationsC, opportunity: [0.99, 0.7] });
    expect(ids({ ...planC, choices: avoidAll }, draws)).toEqual(['E1@ground', 'O2@envelope', 'E8@interior']);
    // Every risk avoided and no overrun: the accepted two-event edge case (n = 1).
    expect(ids({ ...planC, choices: avoidAll, durations: generous }, draws)).toEqual(['O2@envelope', 'E8@interior']);
  });
});

describe('event selection is fixed by the plan and the draws (AD-6)', () => {
  const systems: System[] = ['cast', 'precast', 'steel', 'clt'];
  const responses: Response[] = ['accept', 'reduce', 'transfer', 'avoid'];

  it('R19 over 1000 seeds and many plans: identical twice, frozen, 2–4 events, one E8, at most one opportunity, in part order', () => {
    for (let seed = 0; seed < 1000; seed++) {
      const concept: Concept = { floors: 3 + (seed % 6), system: systems[seed % 4] };
      const choices = Object.fromEntries(
        knownRisks(concept).map((r, i) => [r.risk.id, responses[(seed >> (2 * i)) % 4]]),
      );
      const estimates = seed % 3 === 0 ? generous : referenceDurations(concept);
      const plan: EventPlan = { concept, durations: estimates, choices };
      const first = selectEvents(plan, drawAll(seed));
      const second = selectEvents(plan, drawAll(seed));
      expect(second).toEqual(first);
      expect(Object.isFrozen(first.events) && Object.isFrozen(first.events[0]) && Object.isFrozen(first.actual)).toBe(
        true,
      );
      expect(first.events.length).toBeGreaterThanOrEqual(2);
      expect(first.events.length).toBeLessThanOrEqual(4);
      expect(first.events.filter(e => e.id === 'E8')).toHaveLength(1);
      expect(first.events.filter(e => e.id.startsWith('O')).length).toBeLessThanOrEqual(1);
      for (const e of first.events) expect(choices[e.id], `${seed}: ${e.id} was avoided`).not.toBe('avoid');
      const order = first.events.map(e => PARTS.indexOf(e.part));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });

  it('a draw table of the wrong length, or a draw outside [0, 1), is refused', () => {
    const draws = drawAll(1);
    expect(() => selectEvents(planC, draws.slice(1))).toThrow(RangeError);
    expect(() => selectEvents(planC, [...draws.slice(1), 1])).toThrow(RangeError);
    expect(() => selectEvents(planC, [...draws.slice(1), Number.NaN])).toThrow(RangeError);
  });
});
