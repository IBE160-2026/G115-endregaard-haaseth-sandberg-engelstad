import { describe, expect, it } from 'vitest';
import { CONCEPT, EYE, GROUND_SLAB, planDurations, siteAt, siteLayout, timeline, whereIs } from '../walk/site';
import { createWalker, poseLookingAt, WALK_SPEED } from './walkMode';

// Story 4.12: the card's walking controller on the prototype's walking model.
const l = siteLayout();
const t = timeline(planDurations());
const empty = siteAt(t, t.start, CONCEPT.floors);
const skeleton = siteAt(t, t.phases[1].to, CONCEPT.floors);
/** Holds `keys` for `seconds` in frames of 1/30 s. */
const hold = (w: ReturnType<typeof createWalker>, keys: string[], seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) w.step(1 / 30, new Set(keys));
};
/** Facing +x: forward is (−sin yaw, −cos yaw). */
const EAST = -Math.PI / 2;
const NORTH = 0;

describe('story 4.12 walkMode', () => {
  it('starts just outside the hut door at eye height, facing the site', () => {
    const w = createWalker(l, empty);
    expect(w.pose()).toMatchObject({ x: l.hut.x1 + 1.2, z: l.hut.doorZ, y: EYE, yaw: EAST });
    expect(whereIs(l, empty, w.pose().x, w.pose().z, 0).kind).not.toBe('hut');
  });

  it('poseLookingAt aims at a point: straight ahead along −z is yaw 0, a point below pitches down', () => {
    expect(poseLookingAt(0, 0, 0, EYE, -5).yaw).toBeCloseTo(0, 10);
    expect(poseLookingAt(0, 0, 0, EYE, -5).pitch).toBeCloseTo(0, 10);
    expect(poseLookingAt(0, 0, 5, EYE, 0).yaw).toBeCloseTo(EAST, 10);
    expect(poseLookingAt(0, 0, 0, 0, -5).pitch).toBeLessThan(0);
  });

  it('walks at walking speed, runs with Shift, and the hut walls stop it', () => {
    // Inside the hut, beside the door: the +x wall is ahead.
    const w = createWalker(l, empty, { x: l.hut.x1 - 0.6, y: EYE, z: l.hut.doorZ + 1.4, yaw: EAST, pitch: 0 });
    const x0 = w.pose().x;
    w.step(0.1, new Set(['KeyW']));
    expect(w.pose().x - x0).toBeCloseTo(WALK_SPEED * 0.1, 5);
    hold(w, ['KeyW', 'ShiftLeft'], 10);
    expect(w.pose().x).toBeLessThan(l.hut.x1);
  });

  it('takes the stairs floor by floor', () => {
    const s = l.stair;
    const w = createWalker(l, skeleton, { x: s.x - 1, z: s.z + s.lane / 2, y: GROUND_SLAB + EYE, yaw: EAST, pitch: 0 });
    hold(w, ['KeyW'], 6); // up flight A to the landing
    hold(w, ['KeyD'], 1.5); // across the landing to lane B (right of east is +z)
    const before = w.pose().y;
    hold(w, ['KeyS'], 6); // up flight B, walking backwards
    expect(before).toBeGreaterThan(GROUND_SLAB + EYE + 0.5);
    expect(w.pose().y).toBeCloseTo(l.fh + EYE, 3);
  });

  it('turns towards a speaker: gliding, or at once under reduced motion; a drag cancels the glide', () => {
    const glide = createWalker(l, empty);
    const p = glide.pose();
    glide.lookAt(p.x, p.y, p.z - 10, false);
    glide.step(1 / 30, new Set());
    expect(glide.pose().yaw).not.toBeCloseTo(NORTH, 2);
    hold(glide, [], 3);
    // The glide stops within 0.01 rad of the aim.
    expect(Math.abs(glide.pose().yaw - NORTH)).toBeLessThan(0.01);

    const cut = createWalker(l, empty);
    cut.lookAt(p.x, p.y, p.z - 10, true);
    expect(cut.pose().yaw).toBeCloseTo(NORTH, 5);

    const dragged = createWalker(l, empty);
    dragged.lookAt(p.x, p.y, p.z - 10, false);
    dragged.look(40, 0);
    const after = dragged.pose().yaw;
    hold(dragged, [], 1);
    expect(dragged.pose().yaw).toBe(after);
  });
});

describe('story 4.12 walkMode edges', () => {
  it('a new week that puts a wall where the student stands sends them back to the door', () => {
    // Inside the hut's back wall (−x), as if a wall had appeared there.
    const z = (l.hut.z0 + l.hut.z1) / 2;
    const w = createWalker(l, empty, { x: l.hut.x0 - 0.07, y: EYE, z, yaw: EAST, pitch: 0 });
    w.setSite(empty);
    expect(w.pose()).toMatchObject({ x: l.hut.x1 + 1.2, z: l.hut.doorZ, y: EYE });
  });

  it('a floor taken away lets the student down to the ground below, not stuck in the air', () => {
    const s = l.stair;
    const w = createWalker(l, skeleton, { x: s.x + s.run + 0.5, y: l.fh + EYE, z: s.z + 0.5, yaw: EAST, pitch: 0 });
    w.setSite(empty);
    hold(w, [], 2);
    expect(w.pose().y).toBeCloseTo(EYE, 5);
  });

  it('keeps the start pitch, and a turn never looks further up or down than a drag can', () => {
    const w = createWalker(l, empty, { x: l.hut.x1 + 1.2, y: EYE, z: l.hut.doorZ, yaw: EAST, pitch: 0.3 });
    expect(w.pose().pitch).toBe(0.3);
    const p = w.pose();
    w.lookAt(p.x, p.y + 50, p.z, true);
    expect(w.pose().pitch).toBeLessThanOrEqual(1.3);
    expect(w.pose().yaw).toBe(EAST);
  });
});
