import { describe, expect, it } from 'vitest';
import { pastWarningText } from '../../content/debriefPlan';
import type { WarningKey } from '../adviser/warn';
import { PARTS, referenceDurations } from '../concept';
import type { Part } from '../data/params';
import { deriveRun } from '../derive';
import { type Command, pendingEvent, reduce, start } from '../playthrough';
import type { Run } from '../replay';
import { knownRisks } from '../risks';
import { planVsActual } from './planActual';

const concept = { floors: 7, system: 'steel' } as const;
const planned: Record<Part, number> = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };
const targets = { week: 67, cost: 171_000_000 };

/** A plan with the estimates and milestones the test needs (only the fields planVsActual reads). */
const plan = (durations = planned, milestones = [{ part: 'frame' as Part, week: 29 }]) =>
  ({
    concept,
    durations,
    milestones,
    reserve: { weeks: 4, cost: 3_000_000 },
    week: Object.values(durations).reduce((s, w) => s + w, 0) + 4,
  }) as unknown as Parameters<typeof planVsActual>[0];

/** A run whose parts take `weeks`, one after another, with a final cost. */
function run(weeks: Record<Part, number>, cost = 160_000_000): Run {
  let at = 0;
  const parts = Object.fromEntries(
    PARTS.map(p => {
      const startAt = at;
      at += weeks[p];
      return [p, { start: startAt, finish: at }];
    }),
  );
  return { parts, week: at, cost, events: [] } as unknown as Run;
}

describe('plan against actual (story 5.5)', () => {
  it('round 2: carries the plan week incl. the time reserve beside the parts, which run without it', () => {
    const v = planVsActual(plan(), run(planned), [], targets);
    expect(v.parts.at(-1)?.plan.finish).toBe(49);
    expect(v.plan).toEqual({ week: 53, reserveWeeks: 4 });
  });

  it('on time: every part in its planned weeks, none late', () => {
    const v = planVsActual(plan(), run(planned), [], targets);
    expect(v.parts.map(p => [p.part, p.plan.start, p.plan.finish, p.lateWeeks])).toEqual([
      ['permit', 0, 12, 0],
      ['ground', 12, 22, 0],
      ['frame', 22, 29, 0],
      ['envelope', 29, 37, 0],
      ['interior', 37, 45, 0],
      ['handover', 45, 49, 0],
    ]);
    expect(v.final).toEqual({ week: 49, cost: 160_000_000 });
  });

  it('a late part: the frame plan ends week 29, the run 33, so 4 weeks late (and every part after it)', () => {
    const v = planVsActual(plan(), run({ ...planned, ground: 11, frame: 10 }), [], targets);
    const frame = v.parts.find(p => p.part === 'frame')!;
    expect([frame.actual.start, frame.actual.finish, frame.lateWeeks]).toEqual([23, 33, 4]);
    expect(v.parts.find(p => p.part === 'handover')!.lateWeeks).toBe(4);
  });

  it("R31 milestones end Nådd or Ikke nådd against the part's actual finish", () => {
    expect(planVsActual(plan(), run({ ...planned, frame: 11 }), [], targets).milestones).toEqual([
      { part: 'frame', week: 29, finish: 33, state: 'missed' },
    ]);
    expect(planVsActual(plan(), run(planned), [], targets).milestones[0].state).toBe('reached');
  });

  it('an R9 warning shows again with the reference, its source, the estimate and the actual weeks', () => {
    const reference = referenceDurations(concept).frame;
    const short = { ...planned, frame: reference - 3 };
    const [w] = planVsActual(plan(short), run({ ...planned, frame: reference + 3 }), ['R9:frame'], targets).warnings;
    expect(w).toMatchObject({
      kind: 'estimate',
      reference,
      source: 'elvebredden',
      estimate: reference - 3,
      actual: reference + 3,
      right: true,
    });
    expect(pastWarningText(w)).toBe(
      `Råbygg: Rådgiver advarte: rundt ${reference} uker (Elvebredden, Byggeindustrien 2025). Du planla ${reference - 3} uker. Faktisk: ${reference + 3} uker.`,
    );
    // Round 3: one week is "1 uke".
    expect(pastWarningText({ ...w, part: 'ground', reference: 13, estimate: 1, actual: 17 } as typeof w)).toBe(
      'Grunnarbeid: Rådgiver advarte: rundt 13 uker (Elvebredden, Byggeindustrien 2025). Du planla 1 uke. Faktisk: 17 uker.',
    );
  });

  it('the source follows the approved concept and the part (B1): CLT frame Valle Wood, cast frame TU 2015, permit the law', () => {
    const sourceOf = (system: 'clt' | 'cast', key: WarningKey) => {
      const p = { ...(plan() as object), concept: { floors: 7, system } } as Parameters<typeof planVsActual>[0];
      const [w] = planVsActual(p, run(planned), [key], targets).warnings;
      return w.kind === 'estimate' ? [w.source, pastWarningText(w).split('. ')[0]] : null;
    };
    expect(sourceOf('clt', 'R9:frame')).toEqual([
      'valle-wood',
      'Råbygg: Rådgiver advarte: rundt 7 uker (Valle Wood, TU 2018)',
    ]);
    expect(sourceOf('cast', 'R9:frame')).toEqual(['tu-2015', 'Råbygg: Rådgiver advarte: rundt 14 uker (TU 2015)']);
    expect(sourceOf('cast', 'R9:permit')).toEqual([
      'pbl-21-7',
      'Prosjektering og tillatelse: Rådgiver advarte: rundt 12 uker (plan- og bygningsloven § 21-7)',
    ]);
  });

  it('an R9 warning that turned out wrong says so in the same place', () => {
    const reference = referenceDurations(concept).frame;
    const short = { ...planned, frame: reference - 3 };
    const [w] = planVsActual(plan(short), run(short), ['R9:frame'], targets).warnings;
    expect(w).toMatchObject({ right: false });
    expect(pastWarningText(w)).toMatch(/Her tok Rådgiver feil: det gikk som du planla\.$/);
  });

  it('budget over target: right when the final cost misses it, wrong when it does not', () => {
    const keys: WarningKey[] = ['FR-13:cost'];
    const [over] = planVsActual(plan(), run(planned, 180_000_000), keys, targets).warnings;
    const [under] = planVsActual(plan(), run(planned, 165_000_000), keys, targets).warnings;
    expect([over, under].map(w => 'right' in w && w.right)).toEqual([true, false]);
    expect(pastWarningText(under)).toMatch(
      /^Rådgiver advarte: budsjettet er over målet\. Faktisk: .* Her tok Rådgiver feil\.$/,
    );
  });

  it('a warning without figures to compare shows its label only', () => {
    const [w] = planVsActual(plan(), run(planned), ['FR-36:reserve'], targets).warnings;
    expect(pastWarningText(w)).toBe('Rådgiver advarte: reserven mangler uker eller penger.');
  });

  it('a real playthrough: the planned weeks follow the approved estimates and the actual ones the full run', () => {
    const commands: Command[] = [
      { type: 'setFloors', at: 0, floors: 7 },
      { type: 'setSystem', at: 0, system: 'steel' },
      ...PARTS.map((part): Command => ({ type: 'setDuration', at: 0, part, weeks: planned[part] })),
      ...knownRisks(concept).map(
        (cr): Command => ({ type: 'setResponse', at: 0, risk: cr.risk.id, response: 'accept' }),
      ),
      { type: 'setReserveWeeks', at: 0, weeks: 4 },
      { type: 'setReserveCost', at: 0, cost: 3_000_000 },
      { type: 'approvePlan', at: 0 },
      { type: 'startRun', at: 0 },
    ];
    let state = commands.reduce(reduce, start({ seed: 1, difficulty: 'medium' }));
    for (let p = pendingEvent(state); p; p = pendingEvent(state)) {
      state = reduce(state, { type: 'decideEvent', at: 0, index: p.index, option: 'delay' });
      if (pendingEvent(state)?.index === p.index) break;
    }
    const f = deriveRun(state, 10_000);
    const v = planVsActual(state.approved!, f.run, [], f.targets);
    expect(v.parts.at(-1)!.plan.finish).toBe(49);
    expect(v.parts.map(p => p.actual.finish)).toEqual(PARTS.map(p => f.run.parts[p].finish));
  });
});
