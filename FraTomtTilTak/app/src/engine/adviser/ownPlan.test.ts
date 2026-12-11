// Rådgivers egen plan (manual test round 1, F7; spec-r1-ai-own-plan.md): the adviser's stage 1 plan for the
// student's concept, through its own events from the same seed, with the AI's choices.
import { describe, expect, it } from 'vitest';
import { drawTable } from '../../../test/draws';
import { type Concept, PARTS } from '../concept';
import type { Part, Response, Risk } from '../data/params';
import { deriveCard, deriveDebrief, derivePaths } from '../derive';
import { drawAll } from '../draws';
import { selectEvents } from '../events';
import type { OptionId } from '../options';
import { type Command, type Playthrough, pendingEvent, reduce, start } from '../playthrough';
import { costBand, suggestedPlan, targets, weekBand } from '../targets';
import { adviserAt, adviserFinal, adviserRun } from './ownPlan';

const steel7: Concept = { floors: 7, system: 'steel' };
const mnok = (text: string) => Math.round(Number(text) * 1_000_000);

/** A playthrough of 7 floors in steel with the given estimates and responses, run to the end following Rådgiver. */
function followed(
  seed: number,
  estimates: Record<Part, number>,
  choices: Partial<Record<Risk['id'], Response>>,
  reserve: { weeks: number; cost: number },
): { state: Playthrough; indices: number[] } {
  const at = 0;
  const commands: Command[] = [
    { type: 'setFloors', at, floors: steel7.floors },
    { type: 'setSystem', at, system: steel7.system },
    ...PARTS.map((part): Command => ({ type: 'setDuration', at, part, weeks: estimates[part] })),
    ...Object.entries(choices).map(
      ([risk, response]): Command => ({ type: 'setResponse', at, risk: risk as Risk['id'], response: response! }),
    ),
    { type: 'setReserveWeeks', at, weeks: reserve.weeks },
    { type: 'setReserveCost', at, cost: reserve.cost },
    { type: 'approvePlan', at },
    { type: 'startRun', at: 1 },
  ];
  let state = commands.reduce(reduce, start({ seed, difficulty: 'easy' }));
  const indices: number[] = [];
  for (let p = pendingEvent(state); p; p = pendingEvent(state)) {
    const option = String(deriveCard(state, 12)!.recommendation.values.option) as OptionId;
    const next = reduce(state, { type: 'decideEvent', at: 5, index: p.index, option, h: 12 });
    if (next === state) throw new Error(`decideEvent ${p.index} (${option}) was refused`);
    state = next;
    indices.push(p.index);
  }
  return { state, indices };
}

const reference = suggestedPlan(steel7);
/** R1 F7's case: a plan far too short (estimates sum to 51 weeks against target week 67), every risk accepted, no reserve. */
const unrealistic = () =>
  followed(
    115,
    { permit: 12, ground: 11, frame: 7, envelope: 8, interior: 9, handover: 4 },
    { E4: 'accept', E5: 'accept', E2: 'accept', E3: 'accept' },
    { weeks: 0, cost: 0 },
  );

describe('Rådgivers egen plan (F7)', () => {
  it('worked check, seed 115 on 7 floors in steel (example (i)): events E5, E1 +3 at the envelope, E8; week 64 and 172.452', () => {
    // The adviser's plan is the reference plan (R12, R14): estimates 12, 13, 8, 10, 10, 5; E5 and E2 reduced.
    const draws = drawAll(115);
    const ai = adviserRun(steel7, draws, 'easy');
    expect(selectEvents(reference, draws).events).toEqual([
      { id: 'E5', part: 'ground' },
      { id: 'E1', part: 'envelope', size: 3 },
      { id: 'E8', part: 'interior' },
    ]);
    expect(ai.run.events.map(e => e.week)).toEqual([12, 35, 46]);
    expect(ai.records.map(r => r.values.option)).toEqual(['overtime', 'overtime', 'now']);
    // Actual 12, 13, 10, 13, 10, 6 (example (i)). Ground 11 work on overtime + 2 idle (E5 reduced), envelope
    // 13 → 11 on overtime, interior 10 + 2 idle (E8 now): 12 + 13 + 10 + 11 + 12 + 6 = 64.
    // Cost: the plan's base 166.054 for 46 construction weeks, + 6 weeks × 0.300, + upfront 0.740,
    // + overtime 1.429 and 0.429, + E8 2.000 = 172.452.
    expect(adviserFinal(steel7, draws, 'easy')).toEqual({ cost: mnok('172.452'), week: 64 });
    expect(reference.costExclReserve - reference.upfront).toBe(mnok('166.054'));
    const t = targets();
    expect([weekBand(64, t), costBand(mnok('172.452'), t)]).toEqual(['on', 'slightly']);
  });

  it('visible at week 12 only E5 is decided; later parts count at the adviser estimates (R34)', () => {
    // 12 + (11 + 2) + 8 + 10 + 10 + 5 = 58; 166.054 + 0.740 + 1.429 = 168.223.
    expect(adviserAt(steel7, drawAll(115), 'easy', 12)).toEqual({ cost: mnok('168.223'), week: 58 });
    // At each of its own event weeks it equals the AI's visible record there (one event per week in seed 115).
    const ai = adviserRun(steel7, drawAll(115), 'easy');
    ai.run.events.forEach((e, i) => {
      const { visibleCost, visibleWeek } = ai.records[i].values;
      expect(adviserAt(steel7, drawAll(115), 'easy', e.week)).toEqual({ cost: visibleCost, week: visibleWeek });
    });
    // After the last part has started it equals the final run.
    expect(adviserAt(steel7, drawAll(115), 'easy', 1_000)).toEqual(adviserFinal(steel7, drawAll(115), 'easy'));
  });

  it('between its events (week 30) the frame counts at its actual 10, unless the student has not reached the frame', () => {
    // Week 30: E5 decided, the frame started at week 25 at its actual 10 (estimate 8), E1 and E8 not yet:
    // 12 + 13 + 10 + 10 + 10 + 5 = 60; 168.223 + 2 weeks × 0.300 = 168.823.
    expect(adviserAt(steel7, drawAll(115), 'easy', 30)).toEqual({ cost: mnok('168.823'), week: 60 });
    // A student who has started only the permit and groundworks by then does not see the frame's actual
    // duration through the adviser line: the frame counts at the adviser's estimate, as at week 12.
    expect(adviserAt(steel7, drawAll(115), 'easy', 30, 2)).toEqual({ cost: mnok('168.223'), week: 58 });
  });

  it('R1 F7: with an unrealistic plan and Rådgiver followed, Din vei = AI-veien but Rådgivers egen plan differs', () => {
    const { state, indices } = unrealistic();
    expect(indices.length).toBeGreaterThan(0);
    const differs = indices.map(i => {
      const p = derivePaths(state, i);
      expect(p.student).toEqual(p.ai);
      return p.adviser.cost !== p.ai.cost || p.adviser.week !== p.ai.week;
    });
    expect(differs.some(Boolean)).toBe(true);
    const v = deriveDebrief(state);
    expect(v.final).toEqual(v.ai);
    // The adviser's plan does not depend on the student's estimates, responses or reserve: same seed, same
    // concept, so the same worked figures as seed 115 above.
    expect(v.adviser).toEqual({ cost: mnok('172.452'), week: 64 });
    expect(v.adviser).not.toEqual(v.ai);
    expect(v.adviserBands).toEqual({
      cost: costBand(v.adviser.cost, v.targets),
      week: weekBand(v.adviser.week, v.targets),
    });
  });

  it("with the adviser's own plan and Rådgiver followed, the adviser line equals the AI path at every decision", () => {
    const { state, indices } = followed(115, reference.durations, reference.choices, reference.reserve);
    expect(indices.length).toBeGreaterThan(0);
    for (const i of indices) expect(derivePaths(state, i).adviser).toEqual(derivePaths(state, i).ai);
    expect(deriveDebrief(state).adviser).toEqual(deriveDebrief(state).ai);
  });

  it("example (d)'s draws: E1 and E5 both at groundworks in week 12, E8 later; week 65 and 172.830 (the debrief fixture)", () => {
    const draws = drawTable({ deviations: [20, 10, 0, 30, -10], risk: [0.9, 0.1, 0.9, 0.9] });
    const ai = adviserRun(steel7, draws, 'easy');
    expect(ai.run.events.map(e => [e.event.id, e.week])).toEqual([
      ['E1', 12],
      ['E5', 12],
      ['E8', 45],
    ]);
    expect(adviserFinal(steel7, draws, 'easy')).toEqual({ cost: mnok('172.830'), week: 65 });
    // Visible at week 12 both groundworks events are decided, so it equals the record of the second one.
    const { visibleCost, visibleWeek } = ai.records[1].values;
    expect(adviserAt(steel7, draws, 'easy', 12)).toEqual({ cost: visibleCost, week: visibleWeek });
  });

  it('is deterministic: the same seed, plan and difficulty give the same figures', () => {
    for (const seed of [0, 7, 115, 4242]) {
      const draws = drawAll(seed);
      expect(adviserFinal(steel7, draws, 'hard')).toEqual(adviserFinal(steel7, drawAll(seed), 'hard'));
      expect(adviserAt(steel7, draws, 'medium', 30)).toEqual(adviserAt(steel7, drawAll(seed), 'medium', 30));
    }
    const a = unrealistic().state;
    const b = unrealistic().state;
    expect(derivePaths(a, 0).adviser).toEqual(derivePaths(b, 0).adviser);
    expect(deriveDebrief(a).adviser).toEqual(deriveDebrief(b).adviser);
  });
});
