import { describe, expect, it } from 'vitest';
import { EMPTY_VALUE } from '../content/frame';
import { exposureText } from '../content/risk';
import { derive } from '../engine/derive';
import { PARTS } from '../engine/concept';
import { type Command, type Playthrough, reduce, start } from '../engine/playthrough';
import { suggestedPlan } from '../engine/targets';
import { frameView } from './frame';
import { INITIAL_UI } from './store';

const at = 0;
const run = (state: Playthrough, commands: Command[]) => commands.reduce(reduce, state);
const steel7 = suggestedPlan({ floors: 7, system: 'steel' });

/** A draft holding the reference plan (as in engine/derive.test.ts), so derive gives a plan. */
const complete = run(start({ seed: 1, difficulty: 'easy' }), [
  { type: 'setFloors', at, floors: 7 },
  { type: 'setSystem', at, system: 'steel' },
  ...PARTS.map(part => ({ type: 'setDuration', at, part, weeks: steel7.durations[part] }) as const),
  { type: 'setReserveWeeks', at, weeks: steel7.reserve.weeks },
  { type: 'setReserveCost', at, cost: steel7.reserve.cost },
  ...Object.entries(steel7.choices).map(([risk, response]) => ({ type: 'setResponse', at, risk, response }) as Command),
]);

describe('frameView', () => {
  it('shows the plan first, then the target, once both targets are seen', () => {
    const { figures } = frameView(complete, { ...INITIAL_UI, seenLines: 4 });
    expect(figures.budget).toBe('170,2 MNOK / 171,0 MNOK');
    expect(figures.finish).toBe('uke 67 / uke 67');
    expect(figures.risk).toBe(EMPTY_VALUE);
  });

  it('shows risk exposure while Risiko og reserve is open and after it was left, never before', () => {
    const { exposure } = derive(complete);
    const shown = exposureText(exposure.expectedTotal, exposure.expectedDelayTenths);
    expect(frameView(complete, { ...INITIAL_UI, step: 'tidsplan' }).figures.risk).toBe(EMPTY_VALUE);
    expect(frameView(complete, { ...INITIAL_UI, step: 'risiko' }).figures.risk).toBe(shown);
    const left = reduce(complete, { type: 'leaveStep', at, step: 'risiko' });
    expect(frameView(left, { ...INITIAL_UI, step: 'konsept' }).figures.risk).toBe(shown);
  });
});
