import { describe, expect, it } from 'vitest';
import { drawTable } from '../../test/draws';
import { baseCost, type Concept, constructionWeeks, type Durations, referenceDurations } from './concept';
import { aiPath } from './adviser/aiPath';
import { aiOwnRun } from './adviser/ownPlan';
import { bridge } from './debrief/bridge';
import { goals } from './debrief/goals';
import { trust } from './debrief/trust';
import { deriveDebrief, derivePaths, deriveRun } from './derive';
import { selectEvents } from './events';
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
    // Plan cost and week as R8 gives them: 163.354 + 3.000 reserve, 49 + 4 reserve weeks (example (c)).
    approved: { ...plan, cost: plan.costExclReserve + plan.reserve.cost, week: 53, milestones: [] },
    log: chosen.slice(0, decided).map(([option, effect], index) => ({
      at: index,
      kind: 'eventDecided',
      index,
      event: selectEvents(plan, draws).events[index],
      choice: { option, effect },
    })),
  }) as unknown as Playthrough;

describe('story 5.4 deriveDebrief', () => {
  it('round 3: estimateBelowReference is true only when an approved estimate is well below its reference (R9, S25)', () => {
    const reference = referenceDurations(steel7);
    const withDurations = (durations: Durations) => {
      const p = finished();
      return { ...p, approved: { ...p.approved, durations } } as Playthrough;
    };
    expect(deriveDebrief(withDurations(reference)).estimateBelowReference).toBe(false);
    // Well above the reference warns too (R9), but is not "too low".
    expect(deriveDebrief(withDurations({ ...reference, frame: reference.frame * 3 })).estimateBelowReference).toBe(
      false,
    );
    expect(deriveDebrief(withDurations({ ...reference, ground: 1 })).estimateBelowReference).toBe(true);
  });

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

  it('R1 F9: the same result against the approved plan, 166.354 at week 53: 16 weeks and 8.000 over, so bad', () => {
    const v = deriveDebrief(finished());
    expect(v.planResult).toEqual({
      plan: { week: 53, cost: 166_354_000 },
      reserve: { weeks: 4, cost: 3_000_000 },
      gap: { weeks: 16, nok: 8_000_000 },
      bands: { cost: 'slightly', week: 'clearly' },
    });
    expect(v.outcome).toBe('bad');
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

  it('F7 example (l): AI-veien is the opponent’s own plan, week 65 / 172.830, På mål and Litt over', () => {
    const v = deriveDebrief(finished());
    expect(v.ai).toEqual({ cost: 172_830_000, week: 65 });
    expect(v.aiBands).toEqual({ cost: 'slightly', week: 'on' });
  });

  it('round 2: AI-veien’s plan is the reference plan, and its choices are its own run’s R25 picks', () => {
    const v = deriveDebrief(finished());
    const t = targets();
    expect(v.aiPlan.week).toBe(t.week);
    expect(Math.ceil(v.aiPlan.cost / 1_000_000) * 1_000_000).toBe(t.cost);
    const own = aiOwnRun(draws);
    expect(v.aiEvents).toEqual(
      own.run.events.map((e, i) => ({ id: e.event.id, option: own.records[i].values.option })),
    );
    expect(v.aiEvents.length).toBeGreaterThan(0);
  });

  it('F7: bridge run 3 is still Rådgiver’s run on the student’s plan (173.690), and the bridge still adds up', () => {
    const v = deriveDebrief(finished());
    expect(aiPath(plan, draws, 'easy').run.cost).toBe(173_690_000);
    expect(v.bridge.causes.map(c => c.nok)).toEqual([-7_646_000, 4_800_000, 5_536_000, 664_000]);
    expect(v.bridge.causes.reduce((sum, c) => sum + c.nok, 0)).toBe(v.final.cost - v.targets.cost);
    expect(v.ai).not.toEqual({ cost: 173_690_000, week: 67 });
  });

  it('F7 example (l): after each decision AI-veien is 167.640 / 59, 169.030 / 59, 172.830 / 65; Rådgiver stays on Din vei', () => {
    // The log of (d) with Rådgiver's R25 picks from the student's state (example (d)'s table).
    const recommended: OptionId[] = ['overtime', 'alternative', 'now'];
    const base = finished();
    const state = {
      ...base,
      stage: 'run',
      log: base.log.map((e, i) => ({ ...e, recommendation: { values: { option: recommended[i] } } })),
    } as unknown as Playthrough;
    const at = (i: number) => {
      const p = derivePaths(state, i);
      return [p.ai.cost, p.ai.week, p.recommended];
    };
    expect([at(0), at(1), at(2)]).toEqual([
      [167_640_000, 59, 'overtime'],
      [169_030_000, 59, 'alternative'],
      [172_830_000, 65, 'now'],
    ]);
    // Din vei is unchanged by F7: E1 taken as a delay at week 12 is 165.154 at week 55 (example (h)).
    expect(derivePaths(state, 0).student).toMatchObject({ cost: 165_154_000, week: 55 });
  });

  it('story 5.6 example (d): trust 9 / 1 / 7 / 6 and the goals missed (time, risk, AI), as the engine computes them', () => {
    const v = deriveDebrief(finished());
    const { recommendations, followed, right, rightNotFollowed } = v.trust;
    expect([recommendations, followed, right, rightNotFollowed]).toEqual([9, 1, 7, 6]);
    const choices = decisions.map(([option]) => ({ option }));
    expect(v.trust).toEqual(trust(plan, draws, 'easy', choices));
    expect(v.goals).toEqual(goals(plan, draws, 'easy', choices));
    expect(v.goals.filter(g => g.missed).map(g => g.id)).toEqual(['time', 'risk', 'ai']);
  });

  it('FR-25: every known risk in R10 order with its response and whether it fired; every event with its choice', () => {
    const v = deriveDebrief(finished());
    expect(v.risks).toEqual([
      { id: 'E4', response: 'accept', occurred: false },
      { id: 'E5', response: 'accept', occurred: true },
      { id: 'E2', response: 'accept', occurred: false },
      { id: 'E3', response: 'accept', occurred: false },
    ]);
    expect(v.events).toEqual([
      { id: 'E1', option: 'delay' },
      { id: 'E5', option: 'impact' },
      { id: 'E8', option: 'later' },
    ]);
  });

  it('FR-25: a risk without a response counts as accepted; a hire keeps its workers', () => {
    const { E2: _dropped, ...choices } = plan.choices;
    const state = finished();
    const hired = {
      ...state,
      approved: { ...state.approved!, choices },
      log: state.log.map((e, i) =>
        i === 0 && e.kind === 'eventDecided'
          ? { ...e, choice: { option: 'hire' as const, h: 8, effect: { cost: 0, idle: 0 } } }
          : e,
      ),
    } as Playthrough;
    const v = deriveDebrief(hired);
    expect(v.risks.find(r => r.id === 'E2')?.response).toBe('accept');
    expect(v.events[0]).toEqual({ id: 'E1', option: 'hire', h: 8 });
  });

  it('FR-25: a stage 1 response other than accept reaches the risk row', () => {
    const state = finished();
    const reduced = {
      ...state,
      approved: { ...state.approved!, choices: { ...plan.choices, E2: 'reduce' } },
    } as Playthrough;
    const v = deriveDebrief(reduced);
    expect(v.risks.find(r => r.id === 'E2')).toEqual({ id: 'E2', response: 'reduce', occurred: false });
    expect(v.risks.filter(r => r.id !== 'E2').every(r => r.response === 'accept')).toBe(true);
  });

  it('throws before every event is decided, and before approval', () => {
    expect(() => deriveDebrief(finished(2))).toThrow(/every event/);
    expect(() => deriveDebrief({ ...finished(), approved: null })).toThrow(/approved/);
  });
});
