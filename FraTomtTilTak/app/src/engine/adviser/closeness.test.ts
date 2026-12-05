import { describe, expect, it } from 'vitest';
import type { Concept } from '../concept';
import type { System } from '../data/params';
import { suggestedPlan, targets } from '../targets';
import { closeness } from './closeness';

const plan = (floors: number, system: System) => suggestedPlan({ floors, system } satisfies Concept);

describe('R30 closeness in stage 1 (S42)', () => {
  it('R30 4 floors: precast 219.300 (week 65) and steel 220.334 (week 64) are close, 1.034 apart', () => {
    const [a, b] = [plan(4, 'precast'), plan(4, 'steel')];
    expect([a.cost, a.week, b.cost, b.week]).toEqual([219_300_000, 65, 220_334_000, 64]);
    expect(closeness(a, b)).toEqual({ close: true, difference: 1_034_000 });
  });

  it('R30 7 floors: steel 170.229 (week 67) and CLT 171.210 (week 65) are close, 0.981 apart', () => {
    const [a, b] = [plan(7, 'steel'), plan(7, 'clt')];
    expect([a.cost, a.week, b.cost, b.week]).toEqual([170_229_000, 67, 171_210_000, 65]);
    expect(closeness(a, b)).toEqual({ close: true, difference: 981_000 });
  });

  it('R30 5 floors: precast 196.545 and CLT 200.060 differ 3.515 ≥ 3.420, not close', () => {
    const [a, b] = [plan(5, 'precast'), plan(5, 'clt')];
    expect([a.cost, b.cost]).toEqual([196_545_000, 200_060_000]);
    expect(closeness(a, b)).toEqual({ close: false, difference: 3_515_000 });
  });

  it('R30 6 floors: precast (week 68, slightly over) and steel (week 66, on target) differ 2.534, bands differ', () => {
    const [a, b] = [plan(6, 'precast'), plan(6, 'steel')];
    expect([a.cost, a.week, b.cost, b.week]).toEqual([179_530_000, 68, 182_064_000, 66]);
    expect(closeness(a, b)).toEqual({ close: false, difference: 2_534_000 });
  });

  it('R30 the limit is S42 % of the target cost, exact and strict: 3.420 MNOK at 171 is not close', () => {
    const target = targets();
    expect(target.cost).toBe(171_000_000);
    const at = (cost: number) => closeness({ cost: 0, week: 60 }, { cost, week: 60 }, target).close;
    expect(at(3_419_999)).toBe(true);
    expect(at(3_420_000)).toBe(false);
    // An odd target where the rounded limit and the exact one differ: 2 % of 170.999.950 is 3.419.999.
    const odd = { week: 67, cost: 170_999_950 };
    expect(closeness({ cost: 0, week: 60 }, { cost: 3_419_998, week: 60 }, odd).close).toBe(true);
    expect(closeness({ cost: 0, week: 60 }, { cost: 3_419_999, week: 60 }, odd).close).toBe(false);
  });

  it('R30 is symmetric and the difference never negative', () => {
    const [a, b] = [plan(7, 'clt'), plan(7, 'steel')];
    expect(closeness(a, b)).toEqual(closeness(b, a));
    expect(closeness(a, b).difference).toBe(981_000);
    expect(closeness(b, a).difference).toBe(981_000);
  });
});
