// R1 follow-ups F3 and F4 (Trond, 2026-12-11): the overview the student moves, and the part being built.
import { describe, expect, it } from 'vitest';
import { cameraAt, framing } from './city';
import {
  activeZone,
  dragBy,
  ease,
  focusY,
  ORBIT_HOME,
  ORBIT_LIMITS,
  orbitCamera,
  orbitKey,
  touched,
  wheelBy,
  zoomBy,
} from './orbit';
import type { BuildProgress } from './sceneState';

const frame = framing(28, 30, 18);
const building = { floors: 7, floorHeightM: 4, widthM: 24, depthM: 14 };
const week = (over: Partial<BuildProgress>): BuildProgress => ({
  week: 34,
  step: 'frame',
  percent: 60,
  ground: 'foundation',
  skeleton: 5,
  closed: 0,
  lit: 0,
  event: null,
  ...over,
});

describe('the overview camera the student moves (F4)', () => {
  it('untouched, it is story 2.12 camera: the same position as cameraAt for any sway angle', () => {
    for (const sway of [0.2, 0.65, 1.1]) {
      const [x, y, z] = orbitCamera(sway, frame, ORBIT_HOME);
      const [cx, cy, cz] = cameraAt(sway, frame);
      expect(x).toBeCloseTo(cx);
      expect(y).toBeCloseTo(cy);
      expect(z).toBeCloseTo(cz);
    }
    expect(touched(ORBIT_HOME)).toBe(false);
  });

  it('a drag starts from the sway angle, so the picture does not jump, and then holds the angle', () => {
    const o = dragBy(ORBIT_HOME, 0, 0, 0.9);
    expect(o.angle).toBeCloseTo(0.9);
    expect(touched(o)).toBe(true);
    // The sway goes on, but a turned camera no longer follows it.
    expect(orbitCamera(0.2, frame, o)).toEqual(orbitCamera(0.7, frame, o));
    const right = dragBy(o, 50, 0, 0.2);
    expect(right.angle).toBeLessThan(0.9);
  });

  it('keeps the angle on the street side, the tilt and the zoom within their limits', () => {
    let o = ORBIT_HOME;
    for (let i = 0; i < 100; i++) o = dragBy(o, 500, 500, 0.65);
    expect(o.angle).toBe(ORBIT_LIMITS.angle[0]);
    expect(o.slope).toBe(ORBIT_LIMITS.slope[1]);
    for (let i = 0; i < 100; i++) o = wheelBy(o, -500);
    expect(o.zoom).toBe(ORBIT_LIMITS.zoom[0]);
    for (let i = 0; i < 100; i++) o = zoomBy(o, 3);
    expect(o.zoom).toBe(ORBIT_LIMITS.zoom[1]);
    // A pinch that measures nothing changes nothing.
    expect(zoomBy(o, Number.NaN).zoom).toBe(o.zoom);
    expect(zoomBy(o, 0).zoom).toBe(o.zoom);
  });

  it('zooming moves the camera along its line to the target', () => {
    const near = orbitCamera(0.65, frame, zoomBy(ORBIT_HOME, 0.5));
    const far = orbitCamera(0.65, frame, ORBIT_HOME);
    expect(Math.hypot(near[0], near[2])).toBeCloseTo(Math.hypot(far[0], far[2]) / 2);
  });

  it('the keys: arrows turn and tilt, + and − zoom, Home resets, and Space and letters are not theirs', () => {
    const left = orbitKey(ORBIT_HOME, 'ArrowLeft', 0.65);
    const right = orbitKey(ORBIT_HOME, 'ArrowRight', 0.65);
    expect(left?.angle).toBeGreaterThan(0.65);
    expect(right?.angle).toBeLessThan(0.65);
    expect(orbitKey(ORBIT_HOME, 'ArrowUp', 0.65)?.slope).toBeGreaterThan(ORBIT_HOME.slope);
    expect(orbitKey(ORBIT_HOME, 'ArrowDown', 0.65)?.slope).toBeLessThan(ORBIT_HOME.slope);
    expect(orbitKey(ORBIT_HOME, '+', 0.65)?.zoom).toBeLessThan(1);
    expect(orbitKey(ORBIT_HOME, '-', 0.65)?.zoom).toBeGreaterThan(1);
    expect(orbitKey(left ?? ORBIT_HOME, 'Home', 0.65)).toBe(ORBIT_HOME);
    for (const key of [' ', 'Enter', 'w', 'Escape']) expect(orbitKey(ORBIT_HOME, key, 0.65)).toBeNull();
  });
});

describe('the part being built (F3)', () => {
  it('frame: the top floor counted as raised; envelope: the top floor counted as closed', () => {
    expect(activeZone(week({ skeleton: 5 }), building)).toMatchObject({ y0: 16, y1: 20 });
    expect(activeZone(week({ step: 'envelope', skeleton: 7, closed: 3 }), building)).toMatchObject({ y0: 8, y1: 12 });
    // The first week of the frame has no floor counted yet: the ground floor is the one worked on.
    expect(activeZone(week({ skeleton: 0 }), building)).toMatchObject({ y0: 0, y1: 4 });
  });

  it('stands a little outside the building, so it frames it', () => {
    const z = activeZone(week({}), building);
    expect(z?.x1).toBeGreaterThan(building.widthM / 2);
    expect(z?.z0).toBeLessThan(-building.depthM / 2);
  });

  it('groundworks: the pit, then the foundation; interior: the floor being fitted; handover: all of it', () => {
    expect(activeZone(week({ step: 'ground', ground: 'pit', skeleton: 0 }), building)?.y0).toBeLessThan(0);
    expect(activeZone(week({ step: 'ground', ground: 'foundation', skeleton: 0 }), building)?.y1).toBeLessThan(1);
    expect(activeZone(week({ step: 'interior', skeleton: 7, closed: 7, lit: 0.5 }), building)).toMatchObject({
      y0: 12,
      y1: 16,
    });
    // All lit: the top floor, never a floor above the building.
    expect(activeZone(week({ step: 'interior', lit: 1 }), building)).toMatchObject({ y0: 24, y1: 28 });
    expect(activeZone(week({ step: 'handover' }), building)).toMatchObject({ y0: 0, y1: 28 });
  });

  it('no zone while the plot waits for the permit or once the building is handed over', () => {
    expect(activeZone(week({ step: 'permit', skeleton: 0 }), building)).toBeNull();
    expect(activeZone(week({ step: 'finished' }), building)).toBeNull();
  });

  it('the camera aims halfway towards the zone, and at the framing without one', () => {
    expect(focusY(10, { x0: 0, x1: 1, y0: 20, y1: 24, z0: 0, z1: 1 })).toBe(16);
    expect(focusY(10, null)).toBe(10);
  });

  it('the aim glides, and cuts under reduced motion', () => {
    const half = ease(0, 10, 0.25, false);
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(10);
    expect(ease(0, 10, 0.25, true)).toBe(10);
    expect(ease(9.995, 10, 0.016, false)).toBe(10);
  });
});
