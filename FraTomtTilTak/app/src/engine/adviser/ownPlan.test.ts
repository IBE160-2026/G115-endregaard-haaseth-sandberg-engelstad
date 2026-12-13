// AI-veien, the AI opponent's own run (manual test round 1, F7; rules revision 16 and example (l);
// spec-f7-ai-own-plan.md): the reference plan through its own events from the same draws, always the best option.
import { describe, expect, it } from 'vitest';
import { drawTable } from '../../../test/draws';
import { type Concept, PARTS, referenceDurations } from '../concept';
import { params, type Part, type Response, type Risk } from '../data/params';
import { deriveCard, deriveDebrief, derivePaths } from '../derive';
import { type Draws, drawAll } from '../draws';
import { selectEvents } from '../events';
import type { OptionId } from '../options';
import {
  type Command,
  type Difficulty,
  decisionsOf,
  type Playthrough,
  pendingEvent,
  reduce,
  start,
} from '../playthrough';
import { type Effect, replay } from '../replay';
import { aiOwnPlan, costBand, suggestedPlan, targets, weekBand } from '../targets';
import { aiOwnAt, aiOwnFinal, aiOwnRun } from './ownPlan';

const steel7: Concept = { floors: 7, system: 'steel' };
const mnok = (text: string) => Math.round(Number(text) * 1_000_000);
/** Example (d)'s draws (as worked-examples.test.ts builds them): deviations of (c), only E5 occurs, no opportunity. */
const drawsD = (): Draws => drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9] });

interface Setup {
  seed?: number;
  concept?: Concept;
  difficulty?: Difficulty;
  estimates: Record<Part, number>;
  choices: Partial<Record<Risk['id'], Response>>;
  reserve: { weeks: number; cost: number };
  /** Take the first option at every event instead of following Rådgiver. */
  firstOption?: boolean;
}

/** A playthrough run to the end following Rådgiver at every event. */
function followed({
  seed = 115,
  concept = steel7,
  difficulty = 'easy',
  estimates,
  choices,
  reserve,
  firstOption = false,
}: Setup): {
  state: Playthrough;
  indices: number[];
} {
  const at = 0;
  const commands: Command[] = [
    { type: 'setFloors', at, floors: concept.floors },
    { type: 'setSystem', at, system: concept.system },
    ...PARTS.map((part): Command => ({ type: 'setDuration', at, part, weeks: estimates[part] })),
    ...Object.entries(choices).map(
      ([risk, response]): Command => ({ type: 'setResponse', at, risk: risk as Risk['id'], response: response! }),
    ),
    { type: 'setReserveWeeks', at, weeks: reserve.weeks },
    { type: 'setReserveCost', at, cost: reserve.cost },
    { type: 'approvePlan', at },
    { type: 'startRun', at: 1 },
  ];
  let state = commands.reduce(reduce, start({ seed, difficulty }));
  expect(state.approved, 'the plan was approved').not.toBeNull();
  const indices: number[] = [];
  for (let p = pendingEvent(state); p; p = pendingEvent(state)) {
    const card = deriveCard(state, 12)!;
    const option = (firstOption ? card.rows[0].option.id : String(card.recommendation.values.option)) as OptionId;
    const next = reduce(state, { type: 'decideEvent', at: 5, index: p.index, option, h: 12 });
    if (next === state) throw new Error(`decideEvent ${p.index} (${option}) was refused`);
    state = next;
    indices.push(p.index);
  }
  return { state, indices };
}

const reference = aiOwnPlan();
/** R1 F7's case: a plan far too short (estimates sum to 51 weeks against target week 67), every risk accepted, no reserve. */
const unrealistic: Setup = {
  estimates: { permit: 12, ground: 11, frame: 7, envelope: 8, interior: 9, handover: 4 },
  choices: { E4: 'accept', E5: 'accept', E2: 'accept', E3: 'accept' },
  reserve: { weeks: 0, cost: 0 },
};

describe('aiOwnPlan (F7)', () => {
  it('is the R14 reference plan, the one the targets come from', () => {
    expect(reference).toEqual(suggestedPlan(steel7));
    expect(targets()).toEqual(targets(reference));
    expect([reference.week, reference.cost]).toEqual([67, mnok('170.229')]);
  });

  it("always takes the best option: S35's easy reliability is 100 %, so every pick over 200 seeds ranks best", () => {
    expect(params.S35.value.easy).toBe(100);
    for (let seed = 0; seed < 200; seed++) {
      for (const r of aiOwnRun(drawAll(seed)).records) expect(r.values.rank, `seed ${seed}`).toBe('best');
    }
  });
});

describe("example (l): AI-veien on example (d)'s draws", () => {
  it('events E1 (groundworks, 3 weeks), E5 and E8; picks overtime, heavy overtime, now; week 65 and 172.830', () => {
    const draws = drawsD();
    expect(selectEvents(reference, draws).events).toEqual([
      { id: 'E1', part: 'ground', size: 3 },
      { id: 'E5', part: 'ground' },
      { id: 'E8', part: 'interior' },
    ]);
    const own = aiOwnRun(draws);
    expect(own.run.events.map(e => e.week)).toEqual([12, 12, 45]);
    expect(own.records.map(r => r.values.option)).toEqual(['overtime', 'heavyOvertime', 'now']);
    expect(own.records.map(r => r.values.cost)).toEqual([mnok('168.840'), mnok('170.230'), mnok('172.830')]);
    expect(own.effects.map(e => e.cost)).toEqual([mnok('0.546'), mnok('1.390'), mnok('2.000')]);
    expect(aiOwnFinal(draws)).toEqual({ cost: mnok('172.830'), week: 65 });
    expect([weekBand(65, targets()), costBand(mnok('172.830'), targets())]).toEqual(['on', 'slightly']);
  });

  it("the card at the student's decisions in (d): 167.640 / 59 at E1, 169.030 / 59 at E5, 172.830 / 65 at E8", () => {
    const draws = drawsD();
    // E1 and E5 at week 12 with permit and groundworks started; E8 at week 51 with five parts started.
    expect(aiOwnAt(draws, 12, 2, 1)).toEqual({ cost: mnok('167.640'), week: 59 });
    expect(aiOwnAt(draws, 12, 2, 2)).toEqual({ cost: mnok('169.030'), week: 59 });
    expect(aiOwnAt(draws, 51, 5, 1)).toEqual({ cost: mnok('172.830'), week: 65 });
    // At E1 it equals the opponent's own visible record there (R25 carries R34's figures).
    const { visibleCost, visibleWeek } = aiOwnRun(draws).records[0].values;
    expect(aiOwnAt(draws, 12, 2, 1)).toEqual({ cost: visibleCost, week: visibleWeek });
  });
});

describe('aiOwnAt, seed 115 (example (i))', () => {
  it('events E5, E1 +3 at the envelope, E8; week 64 and 172.452', () => {
    const own = aiOwnRun(drawAll(115));
    expect(own.run.events.map(e => [e.event.id, e.week])).toEqual([
      ['E5', 12],
      ['E1', 35],
      ['E8', 46],
    ]);
    expect(own.records.map(r => r.values.option)).toEqual(['overtime', 'overtime', 'now']);
    expect(aiOwnFinal(drawAll(115))).toEqual({ cost: mnok('172.452'), week: 64 });
  });

  it('visible at week 12 only E5 is decided; at week 30 the frame counts at its actual 10 unless the student has not reached it', () => {
    expect(aiOwnAt(drawAll(115), 12)).toEqual({ cost: mnok('168.223'), week: 58 });
    expect(aiOwnAt(drawAll(115), 30)).toEqual({ cost: mnok('168.823'), week: 60 });
    expect(aiOwnAt(drawAll(115), 30, 2)).toEqual({ cost: mnok('168.223'), week: 58 });
    expect(aiOwnAt(drawAll(115), 1_000)).toEqual(aiOwnFinal(drawAll(115)));
  });

  it('with no event met yet at that week, its events there stay undecided', () => {
    // Week 12, groundworks started, E5 not met: groundworks at its actual 13 with no event, the rest at estimates.
    expect(aiOwnAt(drawAll(115), 12, 2, 0)).toEqual({ cost: mnok('166.794'), week: 58 });
  });
});

describe('derivePaths and deriveDebrief use AI-veien (F7)', () => {
  it('R1 F7: an unrealistic plan with Rådgiver followed: Din vei differs from AI-veien, which is the opponent’s own', () => {
    const { state, indices } = followed(unrealistic);
    expect(indices.length).toBeGreaterThan(0);
    expect(
      indices.some(i => JSON.stringify(derivePaths(state, i).student) !== JSON.stringify(derivePaths(state, i).ai)),
    ).toBe(true);
    const v = deriveDebrief(state);
    expect(v.ai).toEqual({ cost: mnok('172.452'), week: 64 });
    expect(v.final).not.toEqual(v.ai);
    expect(v.aiBands).toEqual({ cost: costBand(v.ai.cost, v.targets), week: weekBand(v.ai.week, v.targets) });
  });

  it('does not depend on the student’s concept, plan or difficulty: the same seed gives the same AI-veien', () => {
    const other = followed({
      ...unrealistic,
      concept: { floors: 7, system: 'clt' },
      difficulty: 'hard',
      estimates: { permit: 12, ground: 12, frame: 9, envelope: 10, interior: 10, handover: 5 },
      choices: { E4: 'accept', E5: 'avoid', E2: 'accept', E10: 'accept' },
      reserve: { weeks: 4, cost: 2_000_000 },
    });
    expect(deriveDebrief(other.state).ai).toEqual(deriveDebrief(followed(unrealistic).state).ai);
  });

  it('a slow student never sees AI-veien parts they have not reached: derivePaths passes the started-part cut', () => {
    // A slow plan, the first option at every event. Find decisions where the opponent is ahead of the student.
    const slow = { permit: 12, ground: 16, frame: 12, envelope: 14, interior: 14, handover: 6 };
    let binding = 0;
    for (let seed = 0; seed < 60; seed++) {
      const { state, indices } = followed({
        seed,
        estimates: slow,
        choices: unrealistic.choices,
        reserve: unrealistic.reserve,
        firstOption: true,
      });
      // The student's run: event i fires at its part's start, so the student has started parts 1 to that part.
      const decided = decisionsOf(state) as Effect[];
      const run = replay(state.approved!, state.draws, (_e, j) => decided[j]);
      for (const i of indices) {
        const { week, event } = run.events[i];
        const met = run.events.slice(0, i + 1).filter(e => e.week === week).length;
        const cut = aiOwnAt(state.draws, week, PARTS.indexOf(event.part) + 1, met);
        const uncut = aiOwnAt(state.draws, week, PARTS.length, met);
        const { cost, week: finish } = derivePaths(state, i).ai;
        expect({ cost, week: finish }, `seed ${seed} event ${i}`).toEqual(cut);
        if (cut.cost !== uncut.cost || cut.week !== uncut.week) binding += 1;
      }
    }
    // The cut changes the figure at some of these decisions, so the check above is not vacuous.
    expect(binding).toBeGreaterThan(0);
  });

  it('on the reference plan on easy, following Rådgiver, Din vei equals AI-veien at every decision and at the end', () => {
    for (const seed of [115, 0, 7, 4242]) {
      const { state, indices } = followed({
        seed,
        estimates: reference.durations,
        choices: reference.choices,
        reserve: reference.reserve,
      });
      expect(indices.length).toBeGreaterThan(0);
      for (const i of indices)
        expect(derivePaths(state, i).ai, `seed ${seed} event ${i}`).toEqual(derivePaths(state, i).student);
      expect(deriveDebrief(state).ai).toEqual(deriveDebrief(state).final);
    }
  });
});

describe('derivePaths says when Din vei counts unstarted parts below the references (playtest 2026-12-11)', () => {
  /** The playtest's plan on seed 115: permit 12, every other part 1–2 weeks. */
  const playtest: Setup = {
    ...unrealistic,
    estimates: { permit: 12, ground: 2, frame: 1, envelope: 2, interior: 2, handover: 1 },
  };

  it('an unrealistic plan: remaining sums the unstarted parts both ways, optimistic is set, first only once', () => {
    const { state, indices } = followed(playtest);
    expect(indices.length).toBeGreaterThan(1);
    const plan = state.approved!;
    const ref = referenceDurations(plan.concept);
    const decided = decisionsOf(state) as Effect[];
    let shown = 0;
    for (const [n, i] of indices.entries()) {
      const p = derivePaths(state, i);
      expect(p.first, `event ${i}`).toBe(n === 0);
      // Din vei at event i: the decisions up to i, no later events; parts not started by the event's week.
      const policy = (_e: unknown, j: number) => (j <= i ? decided[j] : null);
      const week = replay(plan, state.draws, policy).events[i].week;
      const run = replay(plan, state.draws, policy, { visibleAt: week });
      const waiting = PARTS.filter(part => run.parts[part].start > week);
      const estimate = waiting.reduce((s, part) => s + plan.durations[part], 0);
      const reference = waiting.reduce((s, part) => s + ref[part], 0);
      if (estimate < reference) {
        expect(p.remaining, `event ${i}`).toEqual({ estimate, reference });
        expect(p.optimistic).toBe(true);
        shown += 1;
      } else {
        expect(p.remaining).toBeNull();
        expect(p.optimistic).toBe(false);
      }
    }
    expect(shown).toBeGreaterThan(0);
  });

  it('the reference plan: no remaining line and no optimistic flag at any decision', () => {
    const { state, indices } = followed({
      estimates: reference.durations,
      choices: reference.choices,
      reserve: reference.reserve,
    });
    for (const i of indices) {
      expect(derivePaths(state, i).remaining).toBeNull();
      expect(derivePaths(state, i).optimistic).toBe(false);
    }
  });
});
