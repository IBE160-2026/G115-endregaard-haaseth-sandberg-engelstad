import { describe, expect, it } from 'vitest';
import { STEP_SETTINGS } from './quality';
import type { BuildProgress } from './sceneState';
import {
  cardLayout,
  figureCount,
  placeBubble,
  ringLength,
  ringPoint,
  SPEAKER_AT,
  siteState,
  speakerSpot,
  workerSpots,
} from './siteState';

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

describe('who calls out an event, and where (story 4.11 part B)', () => {
  const l = cardLayout({ floors: 7, system: 'steel' });
  const b = l.building;

  it('every event has a speaker; the crane driver has no spot (the bubble points at the cab)', () => {
    expect(Object.keys(SPEAKER_AT)).toHaveLength(10);
    expect(SPEAKER_AT.E5).toBe('pit');
    expect(SPEAKER_AT.E2).toBe('crane');
    expect(SPEAKER_AT.E8).toBe('gate');
    expect(speakerSpot('crane', l)).toBeNull();
  });

  it('every speaker stands outside the footprint', () => {
    for (const at of ['pit', 'front', 'hut', 'gate'] as const) {
      const [x, , z] = speakerSpot(at, l)!;
      expect(x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1).toBe(true);
    }
  });
});

describe('where the bubble goes (story 4.11 part B)', () => {
  const view = { w: 800, h: 450 };
  const size = { w: 200, h: 60 };
  const floor = { x0: 300, y0: 150, x1: 500, y1: 200 };
  const box = (p: { x: number; y: number }) => ({ x0: p.x, y0: p.y, x1: p.x + size.w, y1: p.y + size.h });
  const clear = (a: ReturnType<typeof box>) =>
    a.x1 <= floor.x0 || a.x0 >= floor.x1 || a.y1 <= floor.y0 || a.y0 >= floor.y1;

  it('centred above the head when nothing is in the way', () => {
    expect(placeBubble({ x: 400, y: 400 }, size, floor, view)).toEqual({ x: 300, y: 328 });
  });

  it('moved sideways off the floor being built, to the speaker’s side, and kept in the view', () => {
    const left = box(placeBubble({ x: 360, y: 230 }, size, floor, view));
    expect(clear(left)).toBe(true);
    expect(left.x1).toBeLessThanOrEqual(floor.x0);
    const right = box(placeBubble({ x: 450, y: 230 }, size, floor, view));
    expect(clear(right)).toBe(true);
    expect(right.x0).toBeGreaterThanOrEqual(floor.x1);
    for (const b of [left, right]) {
      expect(b.x0).toBeGreaterThanOrEqual(0);
      expect(b.x1).toBeLessThanOrEqual(view.w);
    }
  });

  it('above the floor when neither side has room', () => {
    const wide = { x0: 100, y0: 250, x1: 700, y1: 300 };
    const p = placeBubble({ x: 400, y: 290 }, size, wide, view);
    expect(p.y + size.h).toBeLessThanOrEqual(wide.y0);
  });
});
