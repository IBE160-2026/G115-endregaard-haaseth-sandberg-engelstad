import { describe, expect, it } from 'vitest';
import { drawTable } from '../../test/draws';
import { baseCost, type Concept, constructionWeeks, type Durations } from './concept';
import { aiPath } from './adviser/aiPath';
import { bridge } from './debrief/bridge';
import { deriveDebrief, deriveRun } from './derive';
import type { OptionId } from './options';
import type { Playthrough } from './playthrough';
import type { Effect, ReplayPlan } from './replay';
import { targets } from './targets';

// Example (d) (simulation rules): steel, 7 floors, the student's estimates, E1 delay, E5 impact, E8 later.
const steel7: Concept = { floors: 7, system: 'steel' };
const estimates: Durations = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };
const plan: ReplayPlan = {
  concept: steel7,
  durations: estimates,
  choices: { E4: 'accept', E5: 'accept', E2: 'accept', E3: 'accept' },
  reserve: { weeks: 4, cost: 3_000_000 },
  upfront: 0,
  costExclReserve: baseCost(steel7, constructionWeeks(estimates)),
};
const draws = drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9] });
const decisions: [OptionId, Effect][] = [
  ['delay', { cost: 0, idle: 0 }],
  ['impact', { cost: 2_000_000, idle: 4 }],
  ['later', { cost: 3_000_000, idle: 0 }],
];

/** A finished playthrough of example (d); only the fields the debrief reads. */
const finished = (decided = decisions.length, chosen = decisions): Playthrough =>
  ({
    id: 'd',
    seed: 1,
    difficulty: 'easy',
    stage: 'debrief',
    draws,
    approved: { ...plan, milestones: [] },
    log: chosen.slice(0, decided).map(([option, effect], index) => ({
      at: index,
      kind: 'eventDecided',
      index,
      choice: { option, effect },
    })),
  }) as unknown as Playthrough;

describe('story 5.4 deriveDebrief', () => {
  it('R26 example (d): final 174.354, week 69, both Litt over; causes −7.646 and +4.800 first, summing to +3.354', () => {
    const v = deriveDebrief(finished());
    expect(v.final).toEqual({ cost: 174_354_000, week: 69 });
    expect(v.bands).toEqual({ cost: 'slightly', week: 'slightly' });
    expect(v.targets).toEqual(targets());
    expect(v.bridge.causes.map(c => c.cause)).toEqual(['plan', 'estimate', 'events', 'decisions']);
    expect(v.bridge.causes.slice(0, 2).map(c => c.nok)).toEqual([-7_646_000, 4_800_000]);
    expect(v.bridge.causes.reduce((s, c) => s + c.nok, 0)).toBe(v.final.cost - v.targets.cost);
    expect(v.bridge.reserve).toEqual({ budget: 3_000_000, used: 3_000_000 });
  });

  it("the bridge's causes are the engine's, and the final equals stage 2's run", () => {
    const state = finished();
    const v = deriveDebrief(state);
    const b = bridge(
      plan,
      draws,
      'easy',
      decisions.map(([, e]) => e),
    );
    expect(v.bridge.causes.map(c => c.nok)).toEqual(b.causes.map(c => c.cost));
    const run = deriveRun(state, 0).run;
    expect(v.final).toEqual({ cost: run.cost, week: run.week });
  });

  it('R30 example (d): rows ranked by absolute cost, estimates by what they hid, events against Rådgiver', () => {
    const rows = deriveDebrief(finished()).impact;
    const costs = rows.map(r => Math.abs(r.nok));
    expect(costs).toEqual([...costs].sort((a, b) => b - a));
    const frame = rows.find(r => r.decision.kind === 'estimate' && r.decision.part === 'frame');
    expect(frame).toMatchObject({ basis: 'estimate', weeks: 2, nok: 600_000 });
    const events = rows.filter(r => r.decision.kind === 'event').map(r => r.decision);
    expect(events.map(d => (d.kind === 'event' ? d.event : null))).toEqual(expect.arrayContaining(['E1', 'E5', 'E8']));
    for (const r of rows) expect(r.basis).toBe(r.decision.kind === 'estimate' ? 'estimate' : 'result');
  });

  it('R26: following Rådgiver at every event leaves cause 4 at 0, so the bridge draws it as a neutral bar', () => {
    const ai = aiPath(plan, draws, 'easy');
    const chosen = ai.records.map((r, i): [OptionId, Effect] => [String(r.values.option) as OptionId, ai.effects[i]]);
    const v = deriveDebrief(finished(chosen.length, chosen));
    expect(v.bridge.causes[3]).toEqual({ cause: 'decisions', nok: 0 });
    expect(v.impact.filter(r => r.decision.kind === 'event').every(r => r.nok === 0 && r.weeks === 0)).toBe(true);
  });

  it('throws before every event is decided, and before approval', () => {
    expect(() => deriveDebrief(finished(2))).toThrow(/every event/);
    expect(() => deriveDebrief({ ...finished(), approved: null })).toThrow(/approved/);
  });
});
