import { describe, expect, it } from 'vitest';
import { drawTable } from '../../../test/draws';
import { aiPath } from '../adviser/aiPath';
import { baseCost, type Concept, constructionWeeks, type Durations, referenceDurations } from '../concept';
import { drawAll } from '../draws';
import { selectEvents } from '../events';
import type { ReplayPlan } from '../replay';
import { knownRisks, responseOutcomes } from '../risks';
import { suggestedPlan } from '../targets';
import { type Goal, type GoalId, goals } from './goals';
import { type StudentChoice, trust } from './trust';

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
const tableCD = (opportunity?: [number, number]) =>
  drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9], opportunity });
/** Example (d): E1 the delay, E5 the impact, E8 later. */
const studentD: StudentChoice[] = [{ option: 'delay' }, { option: 'impact' }, { option: 'later' }];

const byId = (gs: readonly Goal[]) => Object.fromEntries(gs.map(g => [g.id, g])) as Record<GoalId, Goal>;
const missed = (gs: readonly Goal[]) => gs.filter(g => g.missed).map(g => g.id);

describe('R28 missed learning goals', () => {
  it('R28 example (d): time, risk and AI advice missed; resources not', () => {
    const gs = goals(planC, tableCD(), 'easy', studentD);
    expect(gs.map(g => g.id)).toEqual(['time', 'resources', 'risk', 'ai']);
    expect(missed(gs)).toEqual(['time', 'risk', 'ai']);
    const g = byId(gs);
    // At the overrun 0.546 < 0.600; at E5 the alternative 0.500 < 0.300 × 2. Later at E8 is not the latest.
    expect(g.time.evidence).toEqual(['E1', 'E5']);
    expect(g.resources.evidence).toEqual([]);
    // E2 accepted at 0.175 while reduce was 0.135; the reserve also ran out.
    expect(g.risk.evidence).toEqual(['E2']);
    expect(g.risk.ranOut).toBe(true);
    // 6 of 9 right and ignored: 6 ≥ 4.5.
    expect(g.ai.evidence).toEqual(['frame', 'envelope', 'handover', 'E1', 'E5', 'E8']);
  });

  it('R28 risk is managed: E5 ties accept and reduce at 1.280, so it does not count; E2 (0.175 vs 0.135) does', () => {
    const risks = Object.fromEntries(knownRisks(steel7).map(cr => [cr.risk.id, responseOutcomes(cr)]));
    const expected = (id: string, response: string) => risks[id].find(o => o.response === response)?.expected;
    expect([expected('E5', 'accept'), expected('E5', 'reduce')]).toEqual([1_280_000, 1_280_000]);
    expect([expected('E2', 'accept'), expected('E2', 'reduce')]).toEqual([175_000, 135_000]);
    const g = byId(goals(planC, tableCD(), 'easy', studentD));
    expect(g.risk.evidence).not.toContain('E5');
    // With E2 reduced and a reserve that does not run out, the goal is not missed (E5 still accepted).
    const careful: ReplayPlan = {
      ...planC,
      choices: { ...planC.choices, E2: 'reduce' },
      reserve: { weeks: 40, cost: 50_000_000 },
    };
    expect(byId(goals(careful, tableCD(), 'easy', studentD)).risk).toEqual({
      id: 'risk',
      missed: false,
      evidence: [],
      ranOut: false,
    });
  });

  it('R28 example (c): taking the delay at the overrun misses "time costs money" (0.546 < 0.600)', () => {
    const g = byId(
      goals(planC, tableCD(), 'easy', [{ option: 'delay' }, { option: 'alternative' }, { option: 'later' }]),
    );
    expect(g.time).toEqual({ id: 'time', missed: true, evidence: ['E1'] });
    const overtime = byId(
      goals(planC, tableCD(), 'easy', [{ option: 'overtime' }, { option: 'alternative' }, { option: 'later' }]),
    );
    expect(overtime.time.missed).toBe(false);
  });

  it('R28 example (f): hiring 4 or 8 at the overrun misses "resources have limits"; 12 or 16 does not', () => {
    const at = (h: number) =>
      byId(goals(planC, tableCD(), 'easy', [{ option: 'hire', h }, { option: 'alternative' }, { option: 'later' }]))
        .resources;
    expect([4, 8, 12, 16].filter(h => at(h).missed)).toEqual([4, 8]);
    expect(at(4).evidence).toEqual(['E1']);
  });

  it('R28 heavy overtime, kept after the cap warning, misses "resources have limits"', () => {
    // Overtime at E1 puts groundworks on overtime, so E5 offers heavy overtime (R20).
    const g = byId(
      goals(planC, tableCD(), 'easy', [{ option: 'overtime' }, { option: 'alternative' }, { option: 'now' }]),
    );
    expect(g.resources.missed).toBe(false);
    const heavy = byId(
      goals(planC, tableCD(), 'easy', [{ option: 'overtime' }, { option: 'heavyOvertime' }, { option: 'now' }]),
    );
    expect(heavy.resources).toEqual({ id: 'resources', missed: true, evidence: ['E5'] });
  });

  it('R28 risk is managed is missed by the reserve alone: no risk accepted too cheaply, but the reserve ran out', () => {
    const plan: ReplayPlan = { ...planC, choices: { ...planC.choices, E2: 'reduce' } };
    expect(byId(goals(plan, tableCD(), 'easy', studentD)).risk).toEqual({
      id: 'risk',
      missed: true,
      evidence: [],
      ranOut: true,
    });
  });

  it('R28 AI advice at exactly half: 5 of 10 weighed is missed, 4 of 10 is not', () => {
    // Example (g) adds O1, so 6 + 4 = 10 recommendations. Stage 1: frame, envelope and handover are right
    // and not followed. Stage 2 (easy, every AI option right): E1 delay and E5 impact ignore the AI, O1
    // take and E8 now follow it. So 3 + 2 = 5 weighed, and 5 ≥ 10 ÷ 2.
    const draws = tableCD([0.2, 0.2]);
    const half: StudentChoice[] = [{ option: 'delay' }, { option: 'impact' }, { option: 'take' }, { option: 'now' }];
    expect(byId(goals(planC, draws, 'easy', half)).ai).toEqual({
      id: 'ai',
      missed: true,
      evidence: ['frame', 'envelope', 'handover', 'E1', 'E5'],
    });
    // E5's alternative follows the AI too: 4 weighed, under half.
    const under: StudentChoice[] = [
      { option: 'delay' },
      { option: 'alternative' },
      { option: 'take' },
      { option: 'now' },
    ];
    expect(byId(goals(planC, draws, 'easy', under)).ai).toMatchObject({ missed: false });
  });

  it('R28 time costs money only counts the latest option: a faster cheap option after a middle choice does not miss it', () => {
    // Cast, 7 floors, the frame 30 % over (18 weeks): E1 and E9 at the frame. At E9 the student takes the
    // alternative (1.100, week 69), not the latest (the impact, week 70). Overtime is 2 weeks faster for
    // 0.285 more, under 0.600, but the alternative was not the slowest option, so E9 does not count.
    const cast: Concept = { floors: 7, system: 'cast' };
    const plan: ReplayPlan = {
      ...suggestedPlan(cast),
      durations: referenceDurations(cast),
      choices: { E4: 'accept', E5: 'accept', E2: 'accept', E9: 'accept' },
    };
    const draws = drawTable({ deviations: [0, 30, 0, 0, 0], risk: [0.99, 0.99, 0.99, 0.01] });
    expect(selectEvents(plan, draws).events.map(e => e.id)).toEqual(['E1', 'E9', 'E8']);
    const choices: StudentChoice[] = [{ option: 'delay' }, { option: 'alternative' }, { option: 'later' }];
    expect(byId(goals(plan, draws, 'easy', choices)).time.evidence).toEqual(['E1']);
  });

  it('R28 O2, taken (the slower option), never misses "time costs money" (R33)', () => {
    const draws = tableCD([0.2, 0.7]);
    const { events } = selectEvents(planC, draws);
    expect(events.map(e => e.id)).toContain('O2');
    const pick: Record<string, StudentChoice> = {
      E1: { option: 'overtime' },
      E5: { option: 'alternative' },
      O2: { option: 'take' },
      E8: { option: 'later' },
    };
    const time = byId(
      goals(
        planC,
        draws,
        'easy',
        events.map(e => pick[e.id]),
      ),
    ).time;
    expect(time.evidence).not.toContain('O2');
  });

  it('R28 an opportunity never misses "time costs money" (R33)', () => {
    for (const o1 of ['take', 'decline'] as const) {
      const choices: StudentChoice[] = [
        { option: 'overtime' },
        { option: 'alternative' },
        { option: o1 },
        { option: 'later' },
      ];
      expect(byId(goals(planC, tableCD([0.2, 0.2]), 'easy', choices)).time.evidence).not.toContain('O1');
    }
  });

  it('R28 AI advice: missed when (followed and not right) + (not followed and right) ≥ half of all', () => {
    for (const seed of [1, 7, 115, 200, 251]) {
      const plan = { ...suggestedPlan(steel7), durations: referenceDurations(steel7) };
      const draws = drawAll(seed);
      for (const difficulty of ['easy', 'hard'] as const) {
        // The student follows everything, so the goal is missed only if the followed ones that are not
        // right are at least half.
        const choices = aiPath(plan, draws, difficulty).records.map(
          r => ({ option: r.values.option }) as StudentChoice,
        );
        const t = trust(plan, draws, difficulty, choices);
        const wrong = t.records.filter(r => !r.right);
        const ai = byId(goals(plan, draws, difficulty, choices)).ai;
        expect(ai.missed, `seed ${seed} ${difficulty}`).toBe(2 * wrong.length >= t.recommendations);
        expect(ai.evidence).toEqual(wrong.map(r => r.subject));
      }
    }
  });

  it('R28 one choice per event, each an option the event offers, or it throws', () => {
    expect(() => goals(planC, tableCD(), 'easy', studentD.slice(1))).toThrow(RangeError);
    expect(() => goals(planC, tableCD(), 'easy', [studentD[0], { option: 'later' }, studentD[2]])).toThrow(RangeError);
  });

  it('R28 is deterministic and deeply frozen', () => {
    const gs = goals(planC, tableCD(), 'easy', studentD);
    expect(goals(planC, tableCD(), 'easy', studentD)).toEqual(gs);
    expect(Object.isFrozen(gs)).toBe(true);
    expect(Object.isFrozen(gs[0])).toBe(true);
    expect(Object.isFrozen(gs[0].evidence)).toBe(true);
  });
});
