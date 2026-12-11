import { describe, expect, it } from 'vitest';
import { drawTable } from '../../../test/draws';
import { aiPath } from '../adviser/aiPath';
import { baseCost, type Concept, constructionWeeks, type Durations } from '../concept';
import { drawAll } from '../draws';
import { selectEvents } from '../events';
import { type ReplayPlan, replay } from '../replay';
import { suggestedPlan } from '../targets';
import { bridge } from './bridge';
import { carryChoices, impact, isSmall } from './impact';
import { type StudentChoice, studentSteps } from './trust';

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
const rowsK = () => impact(planC, tableCD(), 'easy', studentD);
const bySubject = (rows: ReturnType<typeof impact>, kind: string, subject: string) =>
  rows.find(r => r.kind === kind && r.subject === subject);

describe('R30 decision impact', () => {
  it('R30 example (k): the ten ranked rows with their cost and week impacts', () => {
    const top = rowsK()
      .slice(0, 10)
      .map(r => [r.rank, r.kind, r.subject, r.student, r.compared, r.cost, r.weeks]);
    expect(top).toEqual([
      [1, 'estimate', 'ground', 10, 16, 1_800_000, 6],
      [2, 'estimate', 'interior', 8, 13, 1_500_000, 5],
      [3, 'response', 'E5', 'accept', 'reduce', -960_000, -2],
      [4, 'estimate', 'frame', 7, 9, 600_000, 2],
      [5, 'estimate', 'envelope', 8, 10, 600_000, 2],
      [6, 'event', 'E8', 'later', 'now', -400_000, 2],
      [7, 'estimate', 'handover', 4, 5, 300_000, 1],
      [8, 'event', 'E5', 'impact', 'alternative', -100_000, -2],
      [9, 'response', 'E2', 'accept', 'reduce', 100_000, 0],
      [10, 'event', 'E1', 'delay', 'overtime', -54_000, -2],
    ]);
  });

  it('R30 example (k): permit estimate, E4, E3, floors, system and reserve are 0', () => {
    const rows = rowsK();
    expect(rows).toHaveLength(16);
    const zeros = rows.slice(10);
    expect(zeros.map(r => [r.cost, r.weeks])).toEqual(zeros.map(() => [0, 0]));
    expect(zeros.map(r => `${r.kind} ${r.subject}`).sort()).toEqual(
      ['estimate permit', 'response E4', 'response E3', 'floors floors', 'system system', 'reserve reserve'].sort(),
    );
    // The reserve differs from R12's (4 weeks / 3.000 against 9 / 3.435), but unused reserve is not spent.
    expect(bySubject(rows, 'reserve', 'reserve')).toMatchObject({
      student: { weeks: 4, cost: 3_000_000 },
      compared: { weeks: 9, cost: 3_435_000 },
    });
  });

  it('R30 example (k): rows 1–3 are not small and are the top three; rows 4–10 are small', () => {
    const rows = rowsK();
    expect(rows.slice(0, 10).map(r => r.small)).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ]);
    expect(rows.map(r => r.top)).toEqual(rows.map(r => r.rank <= 3));
  });

  it('R30 example (k): frame and envelope tie at 0.600, the earlier part first', () => {
    const rows = rowsK();
    expect(bySubject(rows, 'estimate', 'frame')?.rank).toBe(4);
    expect(bySubject(rows, 'estimate', 'envelope')?.rank).toBe(5);
  });

  it('R30 example (k): the estimate rows sum to bridge cause 2 (4.800, 16 weeks)', () => {
    const estimates = rowsK().filter(r => r.kind === 'estimate');
    const effects = studentSteps(planC, tableCD(), studentD).effects;
    const b = bridge(planC, tableCD(), 'easy', effects);
    const cause2 = b.causes.find(c => c.id === 'estimate')?.cost;
    expect(estimates.reduce((s, r) => s + r.cost, 0)).toBe(4_800_000);
    expect(estimates.reduce((s, r) => s + r.cost, 0)).toBe(cause2);
    expect(estimates.reduce((s, r) => s + r.weeks, 0)).toBe(16);
    expect(estimates.reduce((s, r) => s + r.weeks, 0)).toBe(b.runs.estimate.week - b.runs.plan.week);
  });

  it('R30 the estimate rows equal bridge cause 2 on seeded plans too', () => {
    for (const floors of [4, 5, 6, 7]) {
      const plan = suggestedPlan({ floors, system: 'steel' });
      const draws = drawTable({ deviations: [30, -10, 20, 0, 10] });
      const choices = aiPath(plan, draws, 'easy').records.map(r => ({ option: r.values.option }) as StudentChoice);
      const sum = impact(plan, draws, 'easy', choices)
        .filter(r => r.kind === 'estimate')
        .reduce((s, r) => s + r.cost, 0);
      const effects = studentSteps(plan, draws, choices).effects;
      expect(sum).toBe(bridge(plan, draws, 'easy', effects).causes.find(c => c.id === 'estimate')?.cost);
    }
  });

  it('R30 small needs both: a cheap estimate that hid 4 weeks (the permit) is not small', () => {
    // An approved plan built here, not through the reducer: Tidsplan now refuses a permit below 12 weeks (R1 F1,
    // simulation rules §1.1), but R30 ranks whatever plan it is given, and 8 is the case that hides weeks at no cost.
    const plan = { ...planC, durations: { ...estimatesC, permit: 8 } };
    const permit = bySubject(impact(plan, tableCD(), 'easy', studentD), 'estimate', 'permit');
    expect(permit).toMatchObject({ cost: 0, weeks: 4, small: false });
  });

  it('R30 a floors swap that changes the event set: kept choices for surviving events, the AI for new ones', () => {
    // 4 floors steel: the overrun hits groundworks. At 7 floors (the reference) the frame is longer and the
    // overrun hits the frame instead, so E1 at groundworks goes and E1 at the frame is new; E2 and E8 stay.
    const plan = suggestedPlan({ floors: 4, system: 'steel' });
    const draws = drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.9, 0.3, 0.9] });
    const own = selectEvents(plan, draws).events.map(e => `${e.id} ${e.part}`);
    expect(own).toEqual(['E1 ground', 'E2 frame', 'E8 interior']);
    const swapped = selectEvents({ ...plan, concept: steel7 }, draws).events.map(e => `${e.id} ${e.part}`);
    expect(swapped).toEqual(['E1 frame', 'E2 frame', 'E8 interior']);
    const choices: StudentChoice[] = [{ option: 'overtime' }, { option: 'impact' }, { option: 'now' }];
    const floors = bySubject(impact(plan, draws, 'easy', choices), 'floors', 'floors');
    expect(floors).toMatchObject({ student: 4, compared: 7, cost: -48_329_000, weeks: 5 });
  });

  it('R30 a floors swap keeps a hire at the student’s h on a surviving event (seed 1, 3 floors, E1 at groundworks)', () => {
    const plan = suggestedPlan({ floors: 3, system: 'steel' });
    const draws = drawAll(1);
    const at = (p: ReplayPlan) => selectEvents(p, draws).events.map(e => `${e.id} ${e.part}`);
    expect(at(plan)).toEqual(['E1 ground', 'E4 ground', 'O1 ground', 'E8 interior']);
    expect(at({ ...plan, concept: steel7 })).toEqual(at(plan));
    const hiring = (h: number): StudentChoice[] => [
      { option: 'hire', h },
      { option: 'impact' },
      { option: 'decline' },
      { option: 'later' },
    ];
    const finalOf = (choices: StudentChoice[]) => {
      const effects = studentSteps(plan, draws, choices).effects;
      return replay(plan, draws, (_e, i) => effects[i]).cost;
    };
    // h = 8 and h = 12 end differently, so keeping h (not hiring at 12) is what makes the floors row the same.
    expect(finalOf(hiring(8))).not.toBe(finalOf(hiring(12)));
    for (const h of [8, 12]) {
      const floors = bySubject(impact(plan, draws, 'easy', hiring(h)), 'floors', 'floors');
      expect(floors).toMatchObject({ student: 3, compared: 7, cost: -92_339_000, weeks: 3 });
    }
  });

  it('R30 a floors swap turns a kept overtime into heavy overtime where the AI took overtime first (seed 9, hard)', () => {
    // 3 floors: E5, E3 at the frame, E1 at interior, E8. At 7 floors E1 moves to the frame (new, the AI takes
    // overtime), so the student's overtime at E3 on the frame is heavy overtime there.
    const plan = suggestedPlan({ floors: 3, system: 'steel' });
    const draws = drawAll(9);
    expect(selectEvents({ ...plan, concept: steel7 }, draws).events.map(e => `${e.id} ${e.part}`)).toEqual([
      'E5 ground',
      'E1 frame',
      'E3 frame',
      'E8 interior',
    ]);
    const choices: StudentChoice[] = [
      { option: 'overtime' },
      { option: 'overtime' },
      { option: 'overtime' },
      { option: 'now' },
    ];
    const floors = bySubject(impact(plan, draws, 'hard', choices), 'floors', 'floors');
    expect(floors).toMatchObject({ student: 3, compared: 7, cost: -91_400_000, weeks: 6 });
  });

  it('R30 a floors swap falls back to the first option when a kept choice is no longer offered (seed 29)', () => {
    // At 7 floors E1 at the frame is new and the AI hires, so the student's overtime at E3 on the frame is
    // not offered (hiring and overtime never combine, R20): E3 takes its impact.
    const plan = suggestedPlan({ floors: 3, system: 'steel' });
    const draws = drawAll(29);
    expect(selectEvents({ ...plan, concept: steel7 }, draws).events.map(e => `${e.id} ${e.part}`)).toEqual([
      'E1 frame',
      'E2 frame',
      'E3 frame',
      'E8 interior',
    ]);
    const choices: StudentChoice[] = [
      { option: 'overtime' },
      { option: 'impact' },
      { option: 'overtime' },
      { option: 'now' },
    ];
    const floors = bySubject(impact(plan, draws, 'easy', choices), 'floors', 'floors');
    expect(floors).toMatchObject({ student: 3, compared: 7, cost: -96_695_000, weeks: -5 });
  });

  it('R30 a system swap (CLT → steel) carries the responses and suggests R12 for the new system risk', () => {
    const plan = suggestedPlan({ floors: 7, system: 'clt' });
    const draws = drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.1, 0.1, 0.1, 0.1] });
    const choices = aiPath(plan, draws, 'easy').records.map(r => ({ option: r.values.option }) as StudentChoice);
    const rows = impact(plan, draws, 'easy', choices);
    expect(bySubject(rows, 'system', 'system')).toMatchObject({
      student: 'clt',
      compared: 'steel',
      cost: -1_181_000,
      weeks: 1,
    });
    expect(rows.map(r => r.rank)).toEqual(rows.map((_r, i) => i + 1));
  });

  it('R30 carried responses: kept where offered; E10 dropped; E3 and an unanswered E5 take their R12 suggestion', () => {
    const carried = carryChoices(steel7, { E4: 'transfer', E2: 'avoid', E10: 'reduce' });
    // E3 (steel's risk, new) and E5 (no response) come from R12: accept and reduce (example (a)).
    expect(carried).toEqual({ E4: 'transfer', E5: 'reduce', E2: 'avoid', E3: 'accept' });
    // A response the new concept does not offer (transfer on E3, no cost) also takes R12.
    expect(carryChoices(steel7, { E3: 'transfer' }).E3).toBe('accept');
  });

  it('R30 S43 boundaries: exactly 900 000 NOK or exactly 3 weeks is not small; just under each is', () => {
    expect(isSmall({ cost: 900_000, weeks: 0 })).toBe(false);
    expect(isSmall({ cost: -900_000, weeks: 0 })).toBe(false);
    expect(isSmall({ cost: 899_999, weeks: 0 })).toBe(true);
    expect(isSmall({ cost: 0, weeks: 3 })).toBe(false);
    expect(isSmall({ cost: 0, weeks: -3 })).toBe(false);
    expect(isSmall({ cost: 0, weeks: 2 })).toBe(true);
    expect(isSmall({ cost: -899_999, weeks: -2 })).toBe(true);
  });

  it('R30 event rows carry their index in firing order', () => {
    const events = rowsK().filter(r => r.kind === 'event');
    expect(events.map(r => [r.subject, r.index]).sort()).toEqual([
      ['E1', 0],
      ['E5', 1],
      ['E8', 2],
    ]);
    expect(
      rowsK()
        .filter(r => r.kind !== 'event')
        .every(r => r.index === undefined),
    ).toBe(true);
  });

  it('R30 is deterministic and deeply frozen, with whole-number impacts', () => {
    const rows = rowsK();
    expect(rowsK()).toEqual(rows);
    expect(Object.isFrozen(rows)).toBe(true);
    expect(Object.isFrozen(rows[0])).toBe(true);
    // The reserve in the row is a copy: freezing the rows never freezes the caller's plan.
    expect(Object.isFrozen(bySubject(rows, 'reserve', 'reserve')?.student)).toBe(true);
    expect(Object.isFrozen(planC.reserve)).toBe(false);
    for (const r of rows) expect(Number.isSafeInteger(r.cost) && Number.isSafeInteger(r.weeks)).toBe(true);
  });

  it('R30 one choice per event, or it throws', () => {
    expect(() => impact(planC, tableCD(), 'easy', studentD.slice(0, 2))).toThrow(RangeError);
  });
});
