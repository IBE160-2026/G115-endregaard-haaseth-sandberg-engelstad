import { describe, expect, it } from 'vitest';
import {
  baseCost,
  buildingCost,
  constructionWeeks,
  footprint,
  PARTS,
  planCost,
  planWeek,
  plotArea,
  plotCost,
  referenceDurations,
  totalWeeks,
} from './concept';
import { params, type System } from './data/params';
import { derive } from './derive';
import { type Command, type Playthrough, reduce, start } from './playthrough';
import { exposure } from './risks';
import { suggestedPlan, targets, weekBand } from './targets';

const at = 0;
const run = (state: Playthrough, commands: Command[]) => commands.reduce(reduce, state);
const steel7 = suggestedPlan({ floors: 7, system: 'steel' });

/** A draft holding the reference plan's concept and estimates, but no responses and no reserve. */
const estimated = run(start({ seed: 1, difficulty: 'easy' }), [
  { type: 'setFloors', at, floors: 7 },
  { type: 'setSystem', at, system: 'steel' },
  ...PARTS.map(part => ({ type: 'setDuration', at, part, weeks: steel7.durations[part] }) as const),
]);
const withReserve = run(estimated, [
  { type: 'setReserveWeeks', at, weeks: steel7.reserve.weeks },
  { type: 'setReserveCost', at, cost: steel7.reserve.cost },
]);
const complete = run(
  withReserve,
  Object.entries(steel7.choices).map(([risk, response]) => ({ type: 'setResponse', at, risk, response }) as Command),
);

describe('derive', () => {
  it('a new draft: targets, every part missing, every risk unanswered, no plan', () => {
    const d = derive(start({ seed: 1, difficulty: 'easy' }));
    expect(d.targets).toEqual(targets());
    expect(d.missingParts).toEqual(PARTS);
    expect(d.missingResponses).toEqual(['E4', 'E5', 'E2', 'E9']);
    expect(d.reserveComplete).toBe(false);
    expect([d.plan, d.bands, d.canApprove]).toEqual([null, null, false]);
    expect(d.warnings).toEqual([]);
    expect(d.breaches).toEqual([]);
  });

  it('exposure counts a missing response as accept', () => {
    expect(derive(estimated).exposure).toEqual(exposure({ floors: 7, system: 'steel' }, {}));
  });

  it('one risk unanswered: listed in missingResponses, no plan, no approval', () => {
    const missingE2 = run(
      withReserve,
      Object.entries(steel7.choices)
        .filter(([risk]) => risk !== 'E2')
        .map(([risk, response]) => ({ type: 'setResponse', at, risk, response }) as Command),
    );
    const d = derive(missingE2);
    expect(d.missingParts).toEqual([]);
    expect(d.reserveComplete).toBe(true);
    expect(d.missingResponses).toEqual(['E2']);
    expect([d.plan, d.canApprove]).toEqual([null, false]);
  });

  it('a draft holding the reference plan derives suggestedPlan(7 floors, steel), on target', () => {
    const d = derive(complete);
    expect(d.plan).toEqual(steel7);
    expect(d.bands).toEqual({ cost: 'on', week: 'on' });
    expect(d.warnings).toEqual([]);
    expect(d.canApprove).toBe(true);
  });

  it('plan cost uses the student own construction weeks: k more weeks cost k × S14 site overhead', () => {
    const k = 3;
    const longer = reduce(complete, {
      type: 'setDuration',
      at,
      part: 'interior',
      weeks: steel7.durations.interior + k,
    });
    const plan = derive(longer).plan!;
    expect(plan.cost - steel7.cost).toBe(k * params.S14.value);
    expect(plan.week - steel7.week).toBe(k);
  });

  it('missed targets warn and band but do not block', () => {
    const over = run(complete, [
      { type: 'setDuration', at, part: 'frame', weeks: steel7.durations.frame + 6 },
      { type: 'setReserveCost', at, cost: 20_000_000 },
    ]);
    const d = derive(over);
    expect(d.plan?.week).toBe(steel7.week + 6);
    expect(d.warnings).toEqual(['costTarget', 'weekTarget']);
    expect(d.bands).toEqual({ cost: 'clearly', week: 'clearly' });
    expect(d.canApprove).toBe(true);
  });

  it('8 floors breaks the height limit: a warning, and approval is blocked though the plan has figures', () => {
    const d = derive(reduce(complete, { type: 'setFloors', at, floors: 8 }));
    expect(d.breaches).toEqual([{ limit: 'height', value: 32, max: 28 }]);
    expect(d.warnings[0]).toBe('heightLimit');
    expect(d.plan).not.toBeNull();
    expect(d.canApprove).toBe(false);
  });

  it('footprintLimit, on a hand-built 1-floor state (3–8 floors cannot breach it)', () => {
    const base = start({ seed: 1, difficulty: 'easy' });
    const oneFloor: Playthrough = { ...base, draft: { ...base.draft, concept: { floors: 1, system: 'steel' } } };
    const d = derive(oneFloor);
    expect(d.breaches.map(b => b.limit)).toEqual(['footprint']);
    expect(d.warnings).toEqual(['footprintLimit']);
  });
});

describe('derive: concept figures (story 2.5)', () => {
  const systems = Object.keys(params.S13.value) as System[];
  const cases = systems.flatMap(system => [3, 4, 5, 6, 7, 8].map(floors => [floors, system] as const));

  it.each(cases)('%i floors, %s: the building-block rules R2–R8', (floors, system) => {
    const state = run(start({ seed: 1, difficulty: 'easy' }), [
      { type: 'setFloors', at, floors },
      { type: 'setSystem', at, system },
    ]);
    const concept = { floors, system };
    const week = totalWeeks(referenceDurations(concept));
    expect(derive(state).concept).toEqual({
      footprint: footprint(concept),
      plotArea: plotArea(concept),
      plotCost: plotCost(concept),
      buildingCost: buildingCost(concept).total,
      height: floors * params.S4.value,
      referenceWeek: week,
      weekBand: weekBand(week, targets()),
      siteOverheadPerWeek: params.S14.value,
    });
  });

  it('7 floors, steel: footprint 329 m², plot 548 m², the reference week is the target week less its reserve', () => {
    const d = derive(
      run(start({ seed: 1, difficulty: 'easy' }), [
        { type: 'setFloors', at, floors: 7 },
        { type: 'setSystem', at, system: 'steel' },
      ]),
    );
    expect([d.concept.footprint, d.concept.plotArea, d.concept.height]).toEqual([329, 548, 28]);
    expect(d.concept.referenceWeek).toBe(steel7.week - steel7.reserve.weeks);
    expect(d.concept.weekBand).toBe('on');
  });
});

describe('derive: schedule figures (story 2.6)', () => {
  it('null until every part has an estimate', () => {
    const partial = reduce(start({ seed: 1, difficulty: 'easy' }), {
      type: 'setDuration',
      at,
      part: 'permit',
      weeks: 12,
    });
    expect(derive(partial).schedule).toEqual({ estimatedWeek: null, weekBand: null, siteOverhead: null });
  });

  it('all six: the sum, its band against the target, and site overhead for parts 2–6', () => {
    const d = derive(estimated);
    const sum = PARTS.reduce((acc, part) => acc + steel7.durations[part], 0);
    expect(d.schedule.estimatedWeek).toBe(sum);
    expect(d.schedule.weekBand).toBe(weekBand(sum, targets()));
    expect(d.schedule.siteOverhead).toBe((sum - steel7.durations.permit) * params.S14.value);
  });

  it('a long frame estimate moves the band', () => {
    const long = reduce(estimated, { type: 'setDuration', at, part: 'frame', weeks: 40 });
    expect(derive(long).schedule.weekBand).toBe('clearly');
  });
});

describe('derive: the plan so far (R3 follow-up F14)', () => {
  const base = (state: Playthrough) =>
    planCost(baseCost(state.draft.concept, constructionWeeks(steel7.durations)), 0, 0);

  it('null while an estimate is missing', () => {
    expect(derive(start({ seed: 1, difficulty: 'easy' })).planSoFar).toBeNull();
    const oneMissing = reduce(estimated, { type: 'setDuration', at, part: 'frame', weeks: null });
    expect(derive(oneMissing).planSoFar).toBeNull();
  });

  it('nothing chosen and an empty reserve: the base cost and the estimated week, marked as without reserve', () => {
    const d = derive(estimated);
    expect(d.plan).toBeNull();
    expect(d.planSoFar).toEqual({
      cost: base(estimated),
      week: planWeek(steel7.durations, 0),
      reserveFields: 0,
      unanswered: d.missingResponses.length,
    });
    expect(d.missingResponses.length).toBeGreaterThan(1);
  });

  it('a response adds what it costs now, and each reserve field what it holds; filled fields and open risks are counted', () => {
    const reduced = reduce(estimated, { type: 'setResponse', at, risk: 'E5', response: 'reduce' });
    const upfront = derive(reduced).exposure.upfront;
    expect(upfront).toBeGreaterThan(0);
    expect(derive(reduced).planSoFar?.cost).toBe(base(estimated) + upfront);
    const weeksOnly = reduce(reduced, { type: 'setReserveWeeks', at, weeks: 3 });
    expect(derive(weeksOnly).planSoFar).toEqual({
      cost: base(estimated) + upfront,
      week: planWeek(steel7.durations, 3),
      reserveFields: 1,
      unanswered: derive(weeksOnly).missingResponses.length,
    });
    const both = reduce(weeksOnly, { type: 'setReserveCost', at, cost: 2_000_000 });
    expect(derive(both).planSoFar).toEqual({
      cost: base(estimated) + upfront + 2_000_000,
      week: planWeek(steel7.durations, 3),
      reserveFields: 2,
      unanswered: derive(both).missingResponses.length,
    });
    // Both reserve fields are filled, and risks are still unanswered: the strip must be able to say so.
    expect(derive(both).planSoFar?.unanswered).toBeGreaterThan(0);
    expect(derive(both).plan).toBeNull();
  });

  it('a complete plan: the plan so far equals the plan, and the plan itself is unchanged by it', () => {
    const d = derive(complete);
    expect(d.planSoFar).toEqual({ cost: d.plan?.cost, week: d.plan?.week, reserveFields: 2, unanswered: 0 });
    expect(d.plan).toEqual(steel7);
  });
});
