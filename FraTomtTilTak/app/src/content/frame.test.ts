import { describe, expect, it } from 'vitest';
import { STEP_ORDER } from '../engine/playthrough';
import { STEPS } from './frame';

describe('frame text', () => {
  it('the step rail order (STEPS) is the engine step order (STEP_ORDER)', () => {
    expect(Object.keys(STEPS)).toEqual(STEP_ORDER);
  });
});
