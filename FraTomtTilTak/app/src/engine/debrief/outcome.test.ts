import { describe, expect, it } from 'vitest';
import { outcomeOf, planResult } from './outcome';

// R1 follow-up F9: the result against the approved plan, with R29's limits (S41 = 5 %) on the plan.
describe('planResult', () => {
  it('R1: a 5-week plan finished in week 66 on the targets is clearly over the plan', () => {
    const r = planResult({ week: 5, cost: 150_000_000 }, { week: 66, cost: 170_000_000 });
    expect(r.gap).toEqual({ weeks: 61, nok: 20_000_000 });
    expect(r.bands).toEqual({ cost: 'clearly', week: 'clearly' });
  });

  it('at or under the plan is on; within 5 % slightly; beyond clearly', () => {
    const plan = { week: 60, cost: 160_000_000 };
    expect(planResult(plan, { week: 58, cost: 160_000_000 }).bands).toEqual({ cost: 'on', week: 'on' });
    expect(planResult(plan, { week: 58, cost: 160_000_000 }).gap).toEqual({ weeks: -2, nok: 0 });
    expect(planResult(plan, { week: 63, cost: 168_000_000 }).bands).toEqual({ cost: 'slightly', week: 'slightly' });
    expect(planResult(plan, { week: 64, cost: 168_000_001 }).bands).toEqual({ cost: 'clearly', week: 'clearly' });
  });
});

describe('outcomeOf', () => {
  it('bad when any band is clearly over, good when all are on, mixed otherwise', () => {
    const on = { cost: 'on', week: 'on' } as const;
    expect(outcomeOf(on, on)).toBe('good');
    expect(outcomeOf(on, { cost: 'slightly', week: 'on' })).toBe('mixed');
    expect(outcomeOf(on, { cost: 'on', week: 'clearly' })).toBe('bad');
    expect(outcomeOf({ cost: 'clearly', week: 'on' }, on)).toBe('bad');
  });
});
