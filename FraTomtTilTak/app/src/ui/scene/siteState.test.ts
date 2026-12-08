import { describe, expect, it } from 'vitest';
import { STEP_SETTINGS } from './quality';
import type { BuildProgress } from './sceneState';
import { cardLayout, figureCount, ringLength, ringPoint, siteState, workerSpots } from './siteState';

const progress = (step: BuildProgress['step'], skeleton = 0): BuildProgress => ({
  week: 20,
  step,
  percent: 50,
  ground: 'foundation',
  skeleton,
  closed: 0,
  lit: 0,
  event: null,
});

describe('what stands on the site (story 4.11)', () => {
  it('permit: nothing on the plot and no workers', () => {
    expect(siteState(progress('permit'), 0, true)).toEqual({
      open: false,
      excavator: false,
      crane: false,
      workers: 0,
      hired: 0,
      active: false,
    });
  });

  it('groundworks: fence and huts, the excavator, the crew of 24', () => {
    expect(siteState(progress('ground'), 0, true)).toMatchObject({
      open: true,
      excavator: true,
      crane: false,
      workers: 24,
    });
  });

  it('frame with 12 hired: the crane and 36 workers', () => {
    expect(siteState(progress('frame', 3), 12, true)).toMatchObject({
      crane: true,
      excavator: false,
      workers: 36,
      hired: 12,
    });
  });

  it('envelope keeps the crane; fit-out and handover take it down, the fence and huts stay', () => {
    expect(siteState(progress('envelope', 7), 0, true).crane).toBe(true);
    for (const step of ['interior', 'handover'] as const)
      expect(siteState(progress(step, 7), 0, true)).toMatchObject({ open: true, crane: false, excavator: false });
  });

  it('finished: nothing on the plot, no workers, and nothing moves', () => {
    expect(siteState(progress('finished', 7), 12, true)).toMatchObject({ open: false, workers: 0, active: false });
  });

  it('a stopped run (or reduced motion, in the view) draws the site without motion', () => {
    expect(siteState(progress('frame', 3), 0, false)).toMatchObject({ open: true, crane: true, active: false });
  });

  it('low quality: one figure per 4 workers, so 36 workers are 9 figures (the text keeps 36)', () => {
    expect(figureCount(36, STEP_SETTINGS.low.siteFigures)).toBe(9);
    expect(figureCount(36, STEP_SETTINGS.high.siteFigures)).toBe(36);
    expect([STEP_SETTINGS.high.siteMotion, STEP_SETTINGS.medium.siteMotion, STEP_SETTINGS.low.siteMotion]).toEqual([
      true,
      true,
      false,
    ]);
  });
});

describe('where the site stands on the card (story 4.11)', () => {
  const l = cardLayout({ floors: 7, system: 'steel' });
  const b = l.building;

  it('the building is at the origin, as story 4.10 draws it, with the crane and the gate moved along', () => {
    expect((b.x0 + b.x1) / 2).toBeCloseTo(0, 9);
    expect((b.z0 + b.z1) / 2).toBeCloseTo(0, 9);
    expect(l.crane.x).toBeGreaterThan(b.x1);
    expect(l.gate.z).toBe(l.plot.z1);
  });

  it('the workers walk a loop outside the footprint', () => {
    for (let t = 0; t < ringLength(b); t += 1.5) {
      const [x, z] = ringPoint(b, t);
      expect(x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1).toBe(true);
    }
    expect(ringPoint(b, 0)).toEqual([0, b.z1 + 3]);
  });

  it('on the raised floors they stand in the back half, so they never hide the floor being built', () => {
    const spots = workerSpots(36, b, true);
    const top = spots.filter(s => s.kind === 'top');
    expect(top).toHaveLength(8);
    expect(spots).toHaveLength(36);
    for (const s of top) {
      if (s.kind !== 'top') continue;
      expect(s.x).toBeGreaterThan(b.x0);
      expect(s.x).toBeLessThan(b.x1);
      expect(s.z).toBeLessThan((b.z0 + b.z1) / 2);
    }
    expect(workerSpots(24, b, false).every(s => s.kind === 'ring')).toBe(true);
  });
});
