import { describe, expect, it } from 'vitest';
import { drawTable } from '../../../test/draws';
import { aiPath } from '../adviser/aiPath';
import { baseCost, type Concept, constructionWeeks, type Durations, referenceDurations } from '../concept';
import { drawAll, SLOTS } from '../draws';
import { riskOptions } from '../options';
import { type ReplayPlan, replay } from '../replay';
import { suggestedPlan } from '../targets';
import { type StudentChoice, studentSteps, trust } from './trust';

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
const tableCD = () => drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9] });
/** Example (d): E1 the delay, E5 the impact, E8 later. */
const studentD: StudentChoice[] = [{ option: 'delay' }, { option: 'impact' }, { option: 'later' }];

const stageCounts = (t: ReturnType<typeof trust>, stage: 1 | 2) => {
  const r = t.records.filter(x => x.stage === stage);
  return [r.length, r.filter(x => x.followed).length, r.filter(x => x.right).length];
};

describe('R27 AI trust', () => {
  it('R27 example (d): stage 2 3, 0 followed, 3 right; stage 1 6, 1 followed, 4 right; totals 9, 1, 7, 6', () => {
    const t = trust(planC, tableCD(), 'easy', studentD);
    expect(stageCounts(t, 2)).toEqual([3, 0, 3]);
    expect(stageCounts(t, 1)).toEqual([6, 1, 4]);
    expect([t.recommendations, t.followed, t.right, t.rightNotFollowed]).toEqual([9, 1, 7, 6]);
    expect(t.records.map(r => r.subject)).toEqual([
      'permit',
      'ground',
      'frame',
      'envelope',
      'interior',
      'handover',
      'E1',
      'E5',
      'E8',
    ]);
    expect(t.records.filter(r => r.stage === 1).map(r => r.right)).toEqual([true, false, true, true, false, true]);
  });

  it('R27 stage 1: within 20 % of the suggestion is right, compared exactly (13 vs 16 is not, 8 vs 9 is)', () => {
    const t = trust(planC, tableCD(), 'easy', studentD);
    const bySubject = Object.fromEntries(t.records.map(r => [r.subject, r]));
    expect(bySubject.ground.right).toBe(false); // 3 > 2.6
    expect(bySubject.frame.right).toBe(true); // 1 ≤ 1.6
    expect(bySubject.permit.followed).toBe(true);
    expect(bySubject.frame.followed).toBe(false);
  });

  it('R27 stage 1: exactly 20 % off the suggestion is still right (envelope 10 vs 12, handover 5 vs 6)', () => {
    const draws = drawTable({ deviations: [20, 10, 20, 30, 20], risk: [0.9, 0.1, 0.9, 0.9] });
    const choices = aiPath(planC, draws, 'easy').records.map(r => ({ option: r.values.option }) as StudentChoice);
    const bySubject = Object.fromEntries(trust(planC, draws, 'easy', choices).records.map(r => [r.subject, r]));
    expect(bySubject.envelope.right).toBe(true);
    expect(bySubject.handover.right).toBe(true);
  });

  it('R27 the swap keeps the student’s later decisions, re-resolved: heavy overtime at E5 becomes overtime', () => {
    // Hard, E1's reliability draw at 0.9: the AI takes the second-best at the overrun, the delay. The
    // student took overtime at E1 and heavy overtime at E5. With E1 swapped for the delay, groundworks has
    // no overtime, so the student's E5 choice is plain overtime at its full premium.
    const draws = [...tableCD()];
    draws[SLOTS.reliability.start] = 0.9;
    const student: StudentChoice[] = [{ option: 'overtime' }, { option: 'heavyOvertime' }, { option: 'later' }];
    const t = trust(planC, draws, 'hard', student);
    expect(t.records[6]).toMatchObject({ subject: 'E1', followed: false });
    const final = replay(planC, draws, (_e, i) => studentSteps(planC, draws, student).effects[i]).cost;
    const e5 = riskOptions(steel7, planC.choices, 'E5', 'ground', 16, null).find(o => o.id === 'overtime');
    const swappedEffects = [{ cost: 0, idle: 0 }, e5?.effect ?? null, { cost: 3_000_000, idle: 0 }];
    const swapped = replay(planC, draws, (_e, i) => swappedEffects[i]).cost;
    expect(
      studentSteps(planC, draws, student, { index: 0, option: { id: 'delay', effect: { cost: 0, idle: 0 } } }).effects,
    ).toEqual(swappedEffects);
    // 174.300 against the student's 174.090: not right. Reusing the student's heavy-overtime effect would
    // have given 173.544 and called it right.
    expect([swapped, final]).toEqual([174_300_000, 174_090_000]);
    expect(t.records[6].right).toBe(false);
  });

  it('R27 any hire follows a hire recommendation, whatever h; the swap uses hire at 12', () => {
    // Precast, 2 floors: the frame takes 3 weeks against an estimate of 1, so the overrun has W = 3. Hiring
    // 12 saves 1 week for 0.293, less than the 0.300 of site overhead, and the AI recommends it (R25).
    const concept: Concept = { floors: 2, system: 'precast' };
    const durations = { ...referenceDurations(concept), frame: 1 };
    const plan: ReplayPlan = {
      concept,
      durations,
      choices: {},
      reserve: { weeks: 4, cost: 3_000_000 },
      upfront: 0,
      costExclReserve: baseCost(concept, constructionWeeks(durations)),
    };
    const draws = drawTable({ deviations: [0, 0, 0, 0, 0] });
    const ai = aiPath(plan, draws, 'easy').records.map(r => ({ option: r.values.option }) as StudentChoice);
    expect(ai.map(c => c.option)).toEqual(['overtime', 'hire', 'now']);
    for (const h of [4, 8, 12, 16]) {
      const t = trust(plan, draws, 'easy', [ai[0], { option: 'hire', h }, ai[2]]);
      expect(t.records[7], `h = ${h}`).toMatchObject({ subject: 'E1', followed: true });
      const steps = studentSteps(plan, draws, [ai[0], { option: 'hire', h }, ai[2]]).steps;
      expect(steps[1].chosen.h).toBe(h);
      expect(steps[1].aiOptions.find(o => o.id === 'hire')?.h).toBe(12);
    }
    expect(trust(plan, draws, 'easy', [ai[0], { option: 'delay' }, ai[2]]).records[7].followed).toBe(false);
  });

  it('R27 a student who follows everything: followed = recommendations', () => {
    for (const seed of [1, 7, 115, 200]) {
      const plan = { ...suggestedPlan(steel7), durations: referenceDurations(steel7) };
      const draws = drawAll(seed);
      const { records } = aiPath(plan, draws, 'medium');
      const choices = records.map(r => ({ option: r.values.option }) as StudentChoice);
      const t = trust(plan, draws, 'medium', choices);
      expect(t.followed, `seed ${seed}`).toBe(t.recommendations);
      expect(t.rightNotFollowed, `seed ${seed}`).toBe(0);
      // Following the AI's own option swaps nothing, so every stage 2 recommendation is right.
      expect(
        t.records.filter(r => r.stage === 2).every(r => r.right),
        `seed ${seed}`,
      ).toBe(true);
    }
  });

  it('R27 one choice per event, each an option the event offers, or it throws', () => {
    expect(() => trust(planC, tableCD(), 'easy', studentD.slice(0, 2))).toThrow(RangeError);
    expect(() => trust(planC, tableCD(), 'easy', [...studentD, { option: 'delay' }])).toThrow(RangeError);
    expect(() => trust(planC, tableCD(), 'easy', [{ option: 'take' }, studentD[1], studentD[2]])).toThrow(RangeError);
    expect(() => trust(planC, tableCD(), 'easy', [{ option: 'hire', h: 20 }, studentD[1], studentD[2]])).toThrow(
      RangeError,
    );
  });

  it('R27 is deterministic and deeply frozen', () => {
    const t = trust(planC, tableCD(), 'easy', studentD);
    expect(trust(planC, tableCD(), 'easy', studentD)).toEqual(t);
    expect(Object.isFrozen(t)).toBe(true);
    expect(Object.isFrozen(t.records)).toBe(true);
    expect(Object.isFrozen(t.records[0])).toBe(true);
  });
});
