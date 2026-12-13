import { describe, expect, it } from 'vitest';
import type { Concept } from './concept';
import { type Part, params } from './data/params';
import { minEstimate, PARTS } from './concept';
import { derive, plannedFinishes } from './derive';
import { drawAll } from './draws';
import { type Command, type Playthrough, parseMnok, parseWeeks, reduce, start } from './playthrough';
import { suggest } from './adviser/suggest';
import { warn } from './adviser/warn';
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
        milestones: [
          { part: 'frame', week: null },
          { part: 'envelope', week: null },
        ],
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

  it('R1 F1: the permit phase takes at least the statutory 12 weeks (S20); the other parts still from 1', () => {
    expect(minEstimate('permit')).toBe(12);
    expect(minEstimate('permit')).toBe(params.S20.value / 10);
    for (const part of PARTS.filter(p => p !== 'permit')) expect(minEstimate(part)).toBe(1);
    const s = reduce(fresh(), { type: 'setDuration', at, part: 'permit', weeks: 12 });
    expect(s.draft.estimates.permit).toBe(12);
    for (const weeks of [0, 1, 8, 11]) {
      expect(reduce(s, { type: 'setDuration', at, part: 'permit', weeks })).toBe(s);
      expect(reduce(fresh(), { type: 'setDuration', at, part: 'permit', weeks }).draft.estimates.permit).toBeNull();
    }
    expect(reduce(s, { type: 'setDuration', at, part: 'permit', weeks: 13 }).draft.estimates.permit).toBe(13);
    expect(reduce(s, { type: 'setDuration', at, part: 'permit', weeks: 999 }).draft.estimates.permit).toBe(999);
    expect(reduce(s, { type: 'setDuration', at, part: 'permit', weeks: null }).draft.estimates.permit).toBeNull();
    // Underestimating the other parts stays possible: that is the lesson (PRD, optimistic estimates).
    for (const part of PARTS.filter(p => p !== 'permit'))
      expect(reduce(fresh(), { type: 'setDuration', at, part, weeks: 1 }).draft.estimates[part]).toBe(1);
    // The suggestion is never below the floor.
    const suggested = reduce(fresh(), { type: 'useSuggestion', at, parts: ['permit'] });
    expect(suggested.draft.estimates.permit).toBeGreaterThanOrEqual(minEstimate('permit'));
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
    expect(s.log.map(e => e.warnings)).toEqual([['R4:height'], []]);
  });

  it('logs warn() keys: an R9 schedule warning and an FR-36 reserve warning are logged once each', () => {
    const s = run(fresh(), [
      { type: 'setFloors', at, floors: 7 },
      { type: 'setSystem', at, system: 'steel' },
      { type: 'setDuration', at, part: 'frame', weeks: 3 },
      { type: 'leaveStep', at: 1, step: 'tidsplan' },
      { type: 'setReserveWeeks', at, weeks: 0 },
      { type: 'setReserveCost', at, cost: 2_000_000 },
      { type: 'leaveStep', at: 2, step: 'risiko' },
      { type: 'leaveStep', at: 3, step: 'tidsplan' },
    ]);
    expect(s.log.map(e => e.warnings)).toEqual([['R9:frame'], ['FR-36:reserve'], []]);
  });

  it('approves a complete plan without a breach: frozen approved plan and one planApproved entry', () => {
    const filled = run(fresh(), fillCommands({ floors: 7, system: 'steel' }));
    const approved = reduce(filled, { type: 'approvePlan', at: 99 });
    const reference = suggestedPlan({ floors: 7, system: 'steel' });
    const finish = plannedFinishes(reference.durations);
    expect(approved.approved).toEqual({
      ...reference,
      milestones: [
        { part: 'frame', week: finish.frame },
        { part: 'envelope', week: finish.envelope },
      ],
    });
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
    expect(left.log[0].warnings).toEqual(['FR-13:cost', 'FR-13:week']);
    const approved = reduce(left, { type: 'approvePlan', at: 2 });
    expect(approved.approved).not.toBeNull();
    expect(approved.log[1]).toMatchObject({
      kind: 'planApproved',
      warnings: [],
      openWarnings: ['FR-13:cost', 'FR-13:week'],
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
      { type: 'useSuggestion', at, parts: ['frame'] },
      { type: 'useSuggestion', at, parts: [...PARTS] },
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

// Story 3.4: "Bruk forslaget" (FR-9, R12, R27).
describe('useSuggestion', () => {
  const steel7 = () =>
    run(fresh(), [
      { type: 'setFloors', at, floors: 7 },
      { type: 'setSystem', at, system: 'steel' },
    ]);

  it('fills one part with its R12 reference and logs one suggestionFollowed entry', () => {
    const s = reduce(steel7(), { type: 'useSuggestion', at: 77, parts: ['frame'] });
    expect(s.draft.estimates.frame).toBe(8);
    expect(s.draft.estimates.permit).toBeNull();
    expect(s.log).toEqual([
      {
        at: 77,
        kind: 'suggestionFollowed',
        step: 'tidsplan',
        parts: ['frame'],
        choice: s.draft,
        recommendation: { ruleId: 'R12', weeks: { frame: 8 } },
        warnings: [],
      },
    ]);
    expectDeepFrozen(s);
  });

  it('fills all six in R6 order with the weeks suggest(state, tidsplan) names', () => {
    const before = steel7();
    const reversed = [...PARTS].reverse();
    const s = reduce(before, { type: 'useSuggestion', at, parts: reversed });
    const suggested = Object.fromEntries(suggest(before, 'tidsplan').map(r => [r.subject, r.values.weeks]));
    expect(s.draft.estimates).toEqual(suggested);
    expect(PARTS.map(p => s.draft.estimates[p])).toEqual([12, 13, 8, 10, 10, 5]);
    expect(s.log).toHaveLength(1);
    expect(s.log[0]).toMatchObject({ parts: [...PARTS], recommendation: { ruleId: 'R12', weeks: suggested } });
    expect(derive(s).missingParts).toEqual([]);
  });

  it('overwrites a typed value and closes its R9 warning', () => {
    const typed = reduce(steel7(), { type: 'setDuration', at, part: 'frame', weeks: 3 });
    expect(warn(typed).some(r => r.ruleId === 'R9' && r.subject === 'frame')).toBe(true);
    const s = reduce(typed, { type: 'useSuggestion', at, parts: ['frame'] });
    expect(s.draft.estimates.frame).toBe(8);
    expect(warn(s).some(r => r.ruleId === 'R9' && r.subject === 'frame')).toBe(false);
  });

  it('leaves out parts that already hold their reference: pressing twice logs one entry', () => {
    const once = reduce(steel7(), { type: 'useSuggestion', at, parts: ['frame'] });
    expect(reduce(once, { type: 'useSuggestion', at, parts: ['frame'] })).toBe(once);
    const all = reduce(once, { type: 'useSuggestion', at, parts: [...PARTS] });
    expect(all.log).toHaveLength(2);
    expect(all.log[1]).toMatchObject({ parts: PARTS.filter(p => p !== 'frame') });
    expect(reduce(all, { type: 'useSuggestion', at, parts: [...PARTS] })).toBe(all);
  });

  it('refuses no parts, and throws on an unknown part', () => {
    const s = steel7();
    expect(reduce(s, { type: 'useSuggestion', at, parts: [] })).toBe(s);
    expect(() => reduce(s, { type: 'useSuggestion', at, parts: ['roof' as Part] })).toThrow(/part/);
  });
});

// Story 2.7: milestones (R31, FR-32).

describe('milestones', () => {
  const at = 1;
  const fresh = () => start({ seed: 7, difficulty: 'medium' });
  const parts = (s: Playthrough) => s.draft.milestones.map(m => m.part);
  const withEstimates = (s: Playthrough, weeks: Record<string, number>) =>
    Object.entries(weeks).reduce(
      (acc, [part, w]) => reduce(acc, { type: 'setDuration', at, part: part as Part, weeks: w }),
      s,
    );
  // Example (e): the estimates of example (c).
  const estimatesC = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };

  it('starts with Råbygg ferdig and Tett bygg, both unedited', () => {
    expect(fresh().draft.milestones).toEqual([
      { part: 'frame', week: null },
      { part: 'envelope', week: null },
    ]);
  });

  it('adds a third in R6 order, and refuses a fourth or a used part', () => {
    const three = reduce(fresh(), { type: 'addMilestone', at, part: 'permit' });
    expect(parts(three)).toEqual(['permit', 'frame', 'envelope']);
    expect(reduce(three, { type: 'addMilestone', at, part: 'handover' })).toBe(three);
    expect(reduce(fresh(), { type: 'addMilestone', at, part: 'frame' }).draft.milestones).toHaveLength(2);
  });

  it('removes down to two and no further', () => {
    const three = reduce(fresh(), { type: 'addMilestone', at, part: 'handover' });
    const two = reduce(three, { type: 'removeMilestone', at, part: 'frame' });
    expect(parts(two)).toEqual(['envelope', 'handover']);
    expect(reduce(two, { type: 'removeMilestone', at, part: 'envelope' })).toBe(two);
    expect(reduce(three, { type: 'removeMilestone', at, part: 'permit' })).toBe(three);
  });

  it('moves a milestone to a free part, which then follows the plan; a used part is refused', () => {
    const edited = reduce(fresh(), { type: 'setMilestoneWeek', at, part: 'frame', week: 30 });
    const moved = reduce(edited, { type: 'setMilestonePart', at, from: 'frame', to: 'interior' });
    expect(moved.draft.milestones).toEqual([
      { part: 'envelope', week: null },
      { part: 'interior', week: null },
    ]);
    expect(reduce(edited, { type: 'setMilestonePart', at, from: 'frame', to: 'envelope' })).toBe(edited);
    expect(reduce(edited, { type: 'setMilestonePart', at, from: 'permit', to: 'ground' })).toBe(edited);
  });

  it.each([0, -1, 2.5, 1000, Number.NaN])('refuses week %s', week => {
    const s = fresh();
    expect(reduce(s, { type: 'setMilestoneWeek', at, part: 'frame', week })).toBe(s);
  });

  it('refuses a week for a part without a milestone, and throws on an unknown part', () => {
    const s = fresh();
    expect(reduce(s, { type: 'setMilestoneWeek', at, part: 'permit', week: 10 })).toBe(s);
    expect(() => reduce(s, { type: 'addMilestone', at, part: 'roof' as Part })).toThrow('Unknown part');
  });

  it('example (e): unedited weeks follow the estimates (29, 37); an edited week stays; clearing it follows again', () => {
    const filled = withEstimates(fresh(), estimatesC);
    expect(derive(filled).milestones).toEqual([
      { part: 'frame', week: 29, edited: false, plannedFinish: 29 },
      { part: 'envelope', week: 37, edited: false, plannedFinish: 37 },
    ]);
    const edited = reduce(filled, { type: 'setMilestoneWeek', at, part: 'frame', week: 41 });
    const longer = reduce(edited, { type: 'setDuration', at, part: 'frame', weeks: 9 });
    expect(derive(longer).milestones).toEqual([
      { part: 'frame', week: 41, edited: true, plannedFinish: 31 },
      { part: 'envelope', week: 39, edited: false, plannedFinish: 39 },
    ]);
    const cleared = reduce(longer, { type: 'setMilestoneWeek', at, part: 'frame', week: null });
    expect(derive(cleared).milestones[0]).toEqual({ part: 'frame', week: 31, edited: false, plannedFinish: 31 });
  });

  it('an unedited week is null while its part or an earlier one has no estimate', () => {
    const partial = withEstimates(fresh(), { permit: 12, ground: 10, envelope: 8 });
    expect(derive(partial).milestones.map(m => m.week)).toEqual([null, null]);
  });

  it('milestones change no cost or week', () => {
    const filled = withEstimates(fresh(), estimatesC);
    const edited = reduce(filled, { type: 'setMilestoneWeek', at, part: 'frame', week: 41 });
    expect(derive(edited).schedule).toEqual(derive(filled).schedule);
  });

  it('approval locks an edited week as typed and an unedited one as resolved', () => {
    const filled = run(fresh(), fillCommands({ floors: 7, system: 'steel' }));
    const edited = reduce(filled, { type: 'setMilestoneWeek', at, part: 'frame', week: 41 });
    const approved = reduce(edited, { type: 'approvePlan', at });
    const finish = plannedFinishes(edited.draft.estimates);
    const expected = [
      { part: 'frame', week: 41 },
      { part: 'envelope', week: finish.envelope },
    ];
    expect(approved.approved?.milestones).toEqual(expected);
    const entry = approved.log.at(-1);
    expect(entry?.kind === 'planApproved' && entry.choice.milestones).toEqual(expected);
  });

  it.each([
    ['', null],
    [' 12 ', 12],
    ['012', 12],
    ['999', 999],
    ['0', undefined],
    ['1000', undefined],
    ['2,5', undefined],
    ['-3', undefined],
    ['abc', undefined],
  ])('parseWeeks(%j) is %s', (text, weeks) => {
    expect(parseWeeks(text)).toBe(weeks);
  });

  it('leaving a step logs the milestones with the draft', () => {
    const edited = reduce(fresh(), { type: 'setMilestoneWeek', at, part: 'envelope', week: 40 });
    const left = reduce(edited, { type: 'leaveStep', at, step: 'tidsplan' });
    const entry = left.log.at(-1);
    expect(entry?.kind === 'stepLeft' && entry.choice.milestones).toEqual([
      { part: 'frame', week: null },
      { part: 'envelope', week: 40 },
    ]);
  });
});

// Story 2.8: reserve input.

describe('reserve parsers', () => {
  it.each([
    ['', null],
    ['0', 0],
    [' 2 ', 2],
    ['999', 999],
    ['-1', undefined],
    ['2,5', undefined],
    ['1000', undefined],
  ])('parseWeeks(%j, 0) is %s', (text, weeks) => {
    expect(parseWeeks(text, 0)).toBe(weeks);
  });

  it.each([
    ['', null],
    ['0', 0],
    ['4,5', 4_500_000],
    ['4.5', 4_500_000],
    ['3,125', 3_125_000],
    ['0,001', 1_000],
    [' 12 ', 12_000_000],
    ['1000', 1_000_000_000],
    ['1000,001', undefined],
    ['1,2345', undefined],
    ['abc', undefined],
    ['-1', undefined],
    ['1,', undefined],
    [',5', 500_000],
    ['.25', 250_000],
    [',', undefined],
    ['1 5', undefined],
    ['1\u00a0000', undefined],
  ])('parseMnok(%j) is %s', (text, nok) => {
    expect(parseMnok(text)).toBe(nok);
  });

  it('every parsed MNOK value is accepted by setReserveCost', () => {
    const s = start({ seed: 1, difficulty: 'medium' });
    for (const text of ['0', '4,5', '0,001', '1000']) {
      const cost = parseMnok(text) as number;
      expect(reduce(s, { type: 'setReserveCost', at: 1, cost }).draft.reserve.cost).toBe(cost);
    }
  });
});
