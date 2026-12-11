import { describe, expect, it } from 'vitest';
import { STEP_SETTINGS } from './quality';
import type { BuildProgress } from './sceneState';
import {
  bubbleLeader,
  cardLayout,
  figureCount,
  placeBubble,
  ringLength,
  ringPoint,
  SPEAKER_AT,
  siteState,
  speakerSpot,
  toWalkSite,
  workerSpots,
} from './siteState';
import { floorAt, move, obstacles, siteLayout, surfaces } from '../walk/site';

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

describe('the leader from the bubble to the speaker (R1 follow-up F6)', () => {
  const box = { x0: 100, y0: 50, x1: 300, y1: 110 };

  it('starts at the bubble edge nearest the head and ends on the head', () => {
    // Under the bubble: from the bottom edge straight down.
    expect(bubbleLeader(box, { x: 200, y: 150 })).toEqual({ x: 200, y: 110, length: 40, angle: Math.PI / 2 });
    // Moved sideways off the floor: from the nearest corner, slanting to the head.
    const slant = bubbleLeader(box, { x: 360, y: 190 });
    expect(slant).toMatchObject({ x: 300, y: 110, length: 100 });
    if (!slant) throw new Error('no leader');
    expect(slant.x + Math.cos(slant.angle) * slant.length).toBeCloseTo(360);
    expect(slant.y + Math.sin(slant.angle) * slant.length).toBeCloseTo(190);
  });

  it('none when the head is under the bubble or right at its edge', () => {
    expect(bubbleLeader(box, { x: 150, y: 80 })).toBeNull();
    expect(bubbleLeader(box, { x: 200, y: 114 })).toBeNull();
  });
});

describe('the fitted floors while walking (story 4.13)', () => {
  const site = siteState(progress('frame'), 0, false);
  /** As `buildProgress`: `lit` is the exact interior share (1 after it), `percent` the current part's, rounded. */
  const at = (step: BuildProgress['step'], percent: number, lit?: number) => ({
    ...progress(step),
    percent,
    lit: lit ?? (step === 'interior' ? percent / 100 : step === 'handover' || step === 'finished' ? 1 : 0),
  });

  it('none before Teknikk og innredning, then as the prototype: floor(share × floors × 1.15), all after it', () => {
    expect(toWalkSite(at('envelope', 90), site, 7).roomFloors).toBe(0);
    expect(toWalkSite(at('interior', 0), site, 7).roomFloors).toBe(0);
    expect(toWalkSite(at('interior', 50), site, 7).roomFloors).toBe(4);
    expect(toWalkSite(at('interior', 100), site, 7).roomFloors).toBe(7);
    expect(toWalkSite(at('handover', 10), site, 7).roomFloors).toBe(7);
    expect(toWalkSite(at('finished', 100), site, 7).roomFloors).toBe(7);
  });

  it('follows the exact interior share, not the rounded percent', () => {
    // 3 of 7 floors are fitted from a share of 3 / (7 × 1.15) ≈ 0.3727; 37.4 % rounds to 37 but is past it.
    expect(toWalkSite(at('interior', 37, 0.3726), site, 7).roomFloors).toBe(2);
    expect(toWalkSite(at('interior', 37, 0.3728), site, 7).roomFloors).toBe(3);
  });

  it("lights follow the prototype's rule: 85 % of the share while fitting out, all from handover", () => {
    expect(toWalkSite(at('envelope', 90), site, 7).lit).toBe(0);
    expect(toWalkSite(at('interior', 50), site, 7).lit).toBeCloseTo(0.425);
    expect(toWalkSite(at('interior', 100), site, 7).lit).toBeCloseTo(0.85);
    expect(toWalkSite(at('handover', 10), site, 7).lit).toBe(1);
    expect(toWalkSite(at('finished', 100), site, 7).lit).toBe(1);
  });

  it('without floors (the scaffolding) there are no fitted floors, as before', () => {
    expect(toWalkSite(at('handover', 10), site).roomFloors).toBe(0);
  });

  it('a closed, fitted building can be walked into through the front door and out again', () => {
    const l = siteLayout({ floors: 7, system: 'cast' });
    const state = toWalkSite({ ...at('interior', 50), closed: 7, skeleton: 7 }, site, 7);
    const boxes = obstacles(l, state);
    const list = surfaces(l, state);
    const b = l.building;
    const cx = (b.x0 + b.x1) / 2;
    /** Walks straight along z from z0 to z1 in small steps; where it ends. */
    const walk = (x: number, z0: number, z1: number) => {
      let [px, pz, y] = [x, z0, floorAt(list, x, z0, 0)];
      const dz = Math.sign(z1 - z0) * 0.1;
      for (let i = 0; i < 200 && Math.abs(z1 - pz) > 0.15; i++) {
        [px, pz] = move(boxes, list, px, pz, y, 0, dz);
        y = floorAt(list, px, pz, y);
      }
      return pz;
    };
    // Through one half of the 2.4 m doorway, 2 m into the entrance hall (its back wall is about 2.7 m in), and out.
    const lane = [-0.7, 0.7].map(off => cx + off).find(x => walk(x, b.z1 + 3, b.z1 - 2) < b.z1 - 1.8);
    expect(lane).toBeDefined();
    expect(walk(lane as number, b.z1 - 2, b.z1 + 3)).toBeGreaterThan(b.z1 + 2.5);
  });
});
