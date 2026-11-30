import { describe, expect, it } from 'vitest';
import type { Concept } from './concept';
import { PARTS } from './concept';
import { derive } from './derive';
import { drawAll } from './draws';
import { type Command, type Playthrough, reduce, start } from './playthrough';
import { suggestedPlan } from './targets';

const at = 1_000;
const fresh = () => start({ seed: 42, difficulty: 'medium' });
const run = (state: Playthrough, commands: Command[]) => commands.reduce(reduce, state);

/** The commands that fill a draft with a concept's suggested plan (reference estimates, R12 responses and reserve). */
function fillCommands(concept: Concept): Command[] {
  const plan = suggestedPlan(concept);
  return [
    { type: 'setFloors', at, floors: concept.floors },
    { type: 'setSystem', at, system: concept.system },
    ...PARTS.map(part => ({ type: 'setDuration', at, part, weeks: plan.durations[part] }) as const),
    ...Object.entries(plan.choices).map(([risk, response]) => ({ type: 'setResponse', at, risk, response }) as Command),
    { type: 'setReserveWeeks', at, weeks: plan.reserve.weeks },
    { type: 'setReserveCost', at, cost: plan.reserve.cost },
  ];
}

function expectDeepFrozen(value: unknown, path = 'state'): void {
  if (value === null || typeof value !== 'object') return;
  expect(Object.isFrozen(value), path).toBe(true);
  for (const [key, child] of Object.entries(value)) expectDeepFrozen(child, `${path}.${key}`);
}

describe('start', () => {
  it('gives a seed-bound state with an empty 5-floor cast draft', () => {
    const s = fresh();
    expect(s).toEqual({
      id: 'pt-42-medium',
      seed: 42,
      difficulty: 'medium',
      stage: 'plan',
      draws: drawAll(42),
      draft: {
        concept: { floors: 5, system: 'cast' },
        estimates: { permit: null, ground: null, frame: null, envelope: null, interior: null, handover: null },
        choices: {},
        reserve: { weeks: null, cost: null },
      },
      approved: null,
      log: [],
    });
    expectDeepFrozen(s);
  });

  it('throws on a bad seed or an unknown difficulty', () => {
    expect(() => start({ seed: -1, difficulty: 'easy' })).toThrow();
    expect(() => start({ seed: 1.5, difficulty: 'easy' })).toThrow();
    expect(() => start({ seed: 1, difficulty: 'nightmare' as 'easy' })).toThrow(/difficulty/);
    expect(() => start({ seed: 1, difficulty: 'toString' as 'easy' })).toThrow(/difficulty/);
  });

  it('the same seed and commands give a deep-equal state (FR-30)', () => {
    const commands: Command[] = [
      ...fillCommands({ floors: 7, system: 'steel' }),
      { type: 'leaveStep', at, step: 'konsept' },
    ];
    expect(run(fresh(), commands)).toEqual(run(fresh(), commands));
    expect(run(start({ seed: 7, difficulty: 'medium' }), commands).draws).not.toEqual(run(fresh(), commands).draws);
  });
});

describe('plan commands', () => {
  it('setFloors makes a new frozen state, leaves the old one, and logs nothing', () => {
    const s = fresh();
    const next = reduce(s, { type: 'setFloors', at, floors: 7 });
    expect(next).not.toBe(s);
    expect(next.draft.concept.floors).toBe(7);
    expect(s.draft.concept.floors).toBe(5);
    expect(next.log).toEqual([]);
    expectDeepFrozen(next);
  });

  it.each([2, 9, 6.5, Number.NaN, Number.POSITIVE_INFINITY])('refuses %s floors with the same state', floors => {
    const s = fresh();
    expect(reduce(s, { type: 'setFloors', at, floors })).toBe(s);
  });

  it('slider-like setFloors 3 → 8 → 7 leaves the log empty', () => {
    const s = run(fresh(), [
      { type: 'setFloors', at, floors: 3 },
      { type: 'setFloors', at, floors: 8 },
      { type: 'setFloors', at, floors: 7 },
    ]);
    expect(s.draft.concept.floors).toBe(7);
    expect(s.log).toEqual([]);
  });

  it('a new system drops a choice for a risk the new concept does not have', () => {
    const s = run(fresh(), [
      { type: 'setResponse', at, risk: 'E9', response: 'reduce' },
      { type: 'setResponse', at, risk: 'E4', response: 'avoid' },
    ]);
    const steel = reduce(s, { type: 'setSystem', at, system: 'steel' });
    expect(steel.draft.choices).toEqual({ E4: 'avoid' });
    expect(s.draft.choices).toEqual({ E9: 'reduce', E4: 'avoid' });
  });

  it('setSystem throws on an unknown system', () => {
    expect(() => reduce(fresh(), { type: 'setSystem', at, system: 'wood' as 'clt' })).toThrow(/system/);
  });

  it('setDuration stores whole weeks ≥ 1 and clears on null', () => {
    const s = reduce(fresh(), { type: 'setDuration', at, part: 'frame', weeks: 9 });
    expect(s.draft.estimates.frame).toBe(9);
    expect(reduce(s, { type: 'setDuration', at, part: 'frame', weeks: null }).draft.estimates.frame).toBeNull();
    expect(reduce(s, { type: 'setDuration', at, part: 'frame', weeks: 999 }).draft.estimates.frame).toBe(999);
    for (const weeks of [0, -1, 2.5, Number.NaN, 1_000, 1e11]) {
      expect(reduce(s, { type: 'setDuration', at, part: 'frame', weeks })).toBe(s);
    }
    expect(() => reduce(s, { type: 'setDuration', at, part: 'roof' as 'frame', weeks: 3 })).toThrow(/part/);
  });

  it('reserve weeks and cost store 0 and whole values, clear on null, and refuse the rest', () => {
    const s = run(fresh(), [
      { type: 'setReserveWeeks', at, weeks: 0 },
      { type: 'setReserveCost', at, cost: 0 },
    ]);
    expect(s.draft.reserve).toEqual({ weeks: 0, cost: 0 });
    const filled = run(s, [
      { type: 'setReserveWeeks', at, weeks: 4 },
      { type: 'setReserveCost', at, cost: 2_500_000 },
    ]);
    expect(filled.draft.reserve).toEqual({ weeks: 4, cost: 2_500_000 });
    const cleared = run(filled, [
      { type: 'setReserveWeeks', at, weeks: null },
      { type: 'setReserveCost', at, cost: null },
    ]);
    expect(cleared.draft.reserve).toEqual({ weeks: null, cost: null });
    for (const weeks of [-1, 1.5, Number.NaN, 1_000]) expect(reduce(s, { type: 'setReserveWeeks', at, weeks })).toBe(s);
    expect(reduce(s, { type: 'setReserveCost', at, cost: 1_000_000_000 }).draft.reserve.cost).toBe(1_000_000_000);
    for (const cost of [-1_000, 1_500, 2_500_000.5, Number.NaN, 1_000_001_000]) {
      expect(reduce(s, { type: 'setReserveCost', at, cost })).toBe(s);
    }
  });

  it('setResponse throws on an unknown risk, a risk the concept lacks, or a response not offered', () => {
    const s = fresh(); // cast: E4, E5, E2, E9
    expect(() => reduce(s, { type: 'setResponse', at, risk: 'E1' as 'E4', response: 'accept' })).toThrow(/risk/);
    expect(() => reduce(s, { type: 'setResponse', at, risk: 'E3', response: 'accept' })).toThrow(/not a known risk/);
    expect(() => reduce(s, { type: 'setResponse', at, risk: 'E4', response: 'pray' as 'accept' })).toThrow(/response/);
    const steel = reduce(s, { type: 'setSystem', at, system: 'steel' });
    // E3 has c = 0, so transfer is not offered.
    expect(() => reduce(steel, { type: 'setResponse', at, risk: 'E3', response: 'transfer' })).toThrow(/not offered/);
  });
});

describe('the decision log', () => {
  it('leaveStep writes one stepLeft entry with a draft snapshot and only the time from the command', () => {
    const s = reduce(fresh(), { type: 'setFloors', at, floors: 6 });
    const left = reduce(s, { type: 'leaveStep', at: 12_345, step: 'konsept' });
    expect(left.log).toEqual([
      { at: 12_345, kind: 'stepLeft', step: 'konsept', choice: s.draft, recommendation: null, warnings: [] },
    ]);
    expect(left.draft).toEqual(s.draft);
    expectDeepFrozen(left);
    expect(() => reduce(s, { type: 'leaveStep', at, step: 'finish' as 'konsept' })).toThrow(/step/);
  });

  it('a warning is logged once, when it first fires', () => {
    const s = run(fresh(), [
      { type: 'setFloors', at, floors: 8 },
      { type: 'leaveStep', at: 1, step: 'konsept' },
      { type: 'leaveStep', at: 2, step: 'tidsplan' },
    ]);
    expect(s.log.map(e => e.warnings)).toEqual([['heightLimit'], []]);
  });

  it('approves a complete plan without a breach: frozen approved plan and one planApproved entry', () => {
    const filled = run(fresh(), fillCommands({ floors: 7, system: 'steel' }));
    const approved = reduce(filled, { type: 'approvePlan', at: 99 });
    expect(approved.approved).toEqual(suggestedPlan({ floors: 7, system: 'steel' }));
    expect(approved.stage).toBe('plan');
    expect(approved.log).toEqual([
      {
        at: 99,
        kind: 'planApproved',
        choice: approved.approved,
        recommendation: null,
        warnings: [],
        openWarnings: [],
      },
    ]);
    expectDeepFrozen(approved);
  });

  it('a missed target only warns: approval goes through and lists it in openWarnings, logged once', () => {
    const filled = run(fresh(), [
      ...fillCommands({ floors: 5, system: 'cast' }), // 194.617 MNOK, week 68: over both targets
    ]);
    const left = reduce(filled, { type: 'leaveStep', at: 1, step: 'risiko' });
    expect(left.log[0].warnings).toEqual(['costTarget', 'weekTarget']);
    const approved = reduce(left, { type: 'approvePlan', at: 2 });
    expect(approved.approved).not.toBeNull();
    expect(approved.log[1]).toMatchObject({
      kind: 'planApproved',
      warnings: [],
      openWarnings: ['costTarget', 'weekTarget'],
    });
  });

  it('refuses approval on a breach or any missing estimate, response or reserve', () => {
    const complete = fillCommands({ floors: 7, system: 'steel' });
    const blocked = [
      run(fresh(), [...complete, { type: 'setFloors', at, floors: 8 }]),
      run(fresh(), [...complete, { type: 'setDuration', at, part: 'ground', weeks: null }]),
      run(fresh(), [...complete, { type: 'setReserveCost', at, cost: null }]),
      run(fresh(), [...complete, { type: 'setReserveWeeks', at, weeks: null }]),
      run(
        fresh(),
        complete.filter(c => !(c.type === 'setResponse' && c.risk === 'E2')),
      ),
    ];
    for (const s of blocked) expect(reduce(s, { type: 'approvePlan', at })).toBe(s);
  });

  it('after approval every command returns the same state', () => {
    const approved = run(fresh(), [...fillCommands({ floors: 7, system: 'steel' }), { type: 'approvePlan', at }]);
    const after: Command[] = [
      { type: 'setFloors', at, floors: 6 },
      { type: 'setSystem', at, system: 'clt' },
      { type: 'setDuration', at, part: 'frame', weeks: 3 },
      { type: 'setResponse', at, risk: 'E4', response: 'avoid' },
      { type: 'setReserveWeeks', at, weeks: 1 },
      { type: 'setReserveCost', at, cost: 1_000 },
      { type: 'leaveStep', at, step: 'leggFrem' },
      { type: 'approvePlan', at },
    ];
    for (const c of after) expect(reduce(approved, c), c.type).toBe(approved);
  });

  it('never mutates its input', () => {
    const s = fresh();
    const before = structuredClone(s);
    run(s, [...fillCommands({ floors: 7, system: 'steel' }), { type: 'leaveStep', at, step: 'konsept' }]);
    expect(s).toEqual(before);
    expect(derive(s).plan).toBeNull();
  });
});
