import { describe, expect, it } from 'vitest';
import { fixedStep, STEP_SETTINGS, STEPS, startStep, stepDown } from './quality';

describe('quality steps (story 2.12)', () => {
  it('has three steps, each lighter than the one before', () => {
    expect(STEPS).toEqual(['high', 'medium', 'low']);
    const [high, medium, low] = STEPS.map(s => STEP_SETTINGS[s]);
    expect(high).toMatchObject({ ao: true, traffic: true, hiRes: true });
    expect(medium).toMatchObject({ ao: false, traffic: false, hiRes: false });
    expect(low.shadow).toBeLessThan(medium.shadow);
    expect(medium.shadow).toBeLessThan(high.shadow);
    expect(low.pixelRatio).toBeLessThan(medium.pixelRatio);
    expect(medium.pixelRatio).toBeLessThan(high.pixelRatio);
  });

  it('starts at the step the URL asks for, otherwise high', () => {
    expect(startStep('')).toBe('high');
    expect(startStep('?seed=1&kvalitet=middels')).toBe('medium');
    expect(startStep('?kvalitet=lav')).toBe('low');
    expect(startStep('?kvalitet=noe')).toBe('high');
    expect(startStep('?kvalitet=hoy')).toBe('high');
  });

  it('keeps a step named in the URL (no automatic drop), and drops automatically otherwise', () => {
    expect(fixedStep('?kvalitet=hoy')).toBe(true);
    expect(fixedStep('?kvalitet=lav')).toBe(true);
    expect(fixedStep('?seed=1')).toBe(false);
    expect(fixedStep('?kvalitet=noe')).toBe(false);
    expect(fixedStep('?kvalitet=toString')).toBe(false);
    expect(startStep('?kvalitet=toString')).toBe('high');
  });

  it('steps down one at a time and stops at low', () => {
    expect(stepDown('high')).toBe('medium');
    expect(stepDown('medium')).toBe('low');
    expect(stepDown('low')).toBe('low');
  });
});
