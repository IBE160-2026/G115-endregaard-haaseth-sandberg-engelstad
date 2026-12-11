// R1 follow-ups F3 and F4 (Trond, 2026-12-11): the student turns, tilts and zooms the 3D card's overview camera in
// stage 2, and the card shows which part of the building is being worked on. Pure (no three.js, no DOM), so it can
// be tested. It extends the overview camera of story 2.12 (`cameraAt` in city.ts): untouched, it is that camera.
// AD-15: presentation only; nothing here reaches the engine.

import type { BuildProgress } from './sceneState';

/**
 * Where the student has put the overview camera. `angle` is null until the student turns it: the camera then sways
 * as before (story 2.12). `slope` is the camera's height over the target per metre of distance (cameraAt's 0.32);
 * `zoom` scales the framing's distance.
 */
export interface Orbit {
  readonly angle: number | null;
  readonly slope: number;
  readonly zoom: number;
}

export const ORBIT_HOME: Orbit = { angle: null, slope: 0.32, zoom: 1 };

/**
 * Limits. The angle stays on the street side and around the corners (the sway runs 0.2–1.1 rad), so the
 * neighbours on the back of the block never fill the picture; the slope runs from almost level to steeply down.
 */
export const ORBIT_LIMITS = { angle: [-1, 2.3], slope: [0.05, 1.6], zoom: [0.35, 1.6] } as const;

/** Radians per pixel of drag, slope per pixel of vertical drag. */
const TURN_PER_PX = 0.006;
const SLOPE_PER_PX = 0.004;
/** One arrow key press: about 8.5° of turn, or 0.1 of slope; one + or − press zooms by 15 %. */
const TURN_STEP = 0.15;
const SLOPE_STEP = 0.1;
const ZOOM_STEP = 0.85;
/** Zoom per pixel of wheel (a notch is about 100 px). */
const ZOOM_PER_PX = 0.0015;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** Whether the student has moved the camera away from the swaying overview. */
export const touched = (o: Orbit) => o.angle !== null || o.slope !== ORBIT_HOME.slope || o.zoom !== ORBIT_HOME.zoom;

/** Turns by `dTurn` radians and tilts by `dSlope`, starting from the sway angle `sway` if not turned yet. */
export function turnBy(o: Orbit, dTurn: number, dSlope: number, sway: number): Orbit {
  return {
    angle: clamp((o.angle ?? sway) + dTurn, ORBIT_LIMITS.angle),
    slope: clamp(o.slope + dSlope, ORBIT_LIMITS.slope),
    zoom: o.zoom,
  };
}

/** A drag of dx, dy pixels: right turns the site to the right (the camera left), down looks from higher up. */
export const dragBy = (o: Orbit, dx: number, dy: number, sway: number): Orbit =>
  turnBy(o, -dx * TURN_PER_PX, dy * SLOPE_PER_PX, sway);

/** Zooms by a factor (below 1 is closer). */
export const zoomBy = (o: Orbit, factor: number): Orbit => ({
  ...o,
  zoom: clamp(o.zoom * (Number.isFinite(factor) && factor > 0 ? factor : 1), ORBIT_LIMITS.zoom),
});

/** A wheel turn of `deltaY` pixels: down (positive) moves away, up comes closer. */
export const wheelBy = (o: Orbit, deltaY: number): Orbit => zoomBy(o, Math.exp(deltaY * ZOOM_PER_PX));

/**
 * The overview keys (`KeyboardEvent.key`), or null when the key is not one of them. Arrows turn and tilt, + and −
 * zoom, Home resets. Space is never one of them: it pauses the run (story 4.6).
 */
export function orbitKey(o: Orbit, key: string, sway: number): Orbit | null {
  switch (key) {
    case 'ArrowLeft':
      return turnBy(o, TURN_STEP, 0, sway);
    case 'ArrowRight':
      return turnBy(o, -TURN_STEP, 0, sway);
    case 'ArrowUp':
      return turnBy(o, 0, SLOPE_STEP, sway);
    case 'ArrowDown':
      return turnBy(o, 0, -SLOPE_STEP, sway);
    case '+':
    case '=':
      return zoomBy(o, ZOOM_STEP);
    case '-':
    case '_':
      return zoomBy(o, 1 / ZOOM_STEP);
    case 'Home':
      return ORBIT_HOME;
    default:
      return null;
  }
}

/** The camera position for the sway angle `sway`, a framing and the student's orbit; untouched it is cameraAt's. */
export function orbitCamera(
  sway: number,
  f: { readonly targetY: number; readonly distance: number },
  o: Orbit,
): [number, number, number] {
  const angle = o.angle ?? sway;
  const d = f.distance * o.zoom;
  return [Math.sin(angle) * d, f.targetY + d * o.slope, Math.cos(angle) * d];
}

/** A box in the card's metres (the building stands at the origin, ground at y 0). */
export interface Zone {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly z0: number;
  readonly z1: number;
}

/** What the zone needs to know about the building. */
export interface ZoneBuilding {
  readonly floors: number;
  readonly floorHeightM: number;
  readonly widthM: number;
  readonly depthM: number;
}

/** How far the zone stands out from the building, metres, so it never lies flush with a facade. */
const PAD = 0.6;

/**
 * F3: the part of the building being worked on in a week: the pit or the foundation in groundworks, the floor being
 * raised (frame) or closed (envelope), the floor being fitted out (interior), the whole building at handover; null
 * while the plot waits for the permit and once the building is handed over. A floor that has started counts as
 * raised or closed (`buildProgress`), so the floor worked on is the top one counted.
 */
export function activeZone(p: BuildProgress, b: ZoneBuilding): Zone | null {
  const x = b.widthM / 2 + PAD;
  const z = b.depthM / 2 + PAD;
  const box = (y0: number, y1: number): Zone => ({ x0: -x, x1: x, y0, y1, z0: -z, z1: z });
  const floor = (i: number) => {
    const at = Math.min(Math.max(0, i), b.floors - 1);
    return box(at * b.floorHeightM, (at + 1) * b.floorHeightM);
  };
  switch (p.step) {
    case 'ground':
      return p.ground === 'foundation' ? box(-0.2, 0.8) : box(-3, 0.3);
    case 'frame':
      return floor(p.skeleton - 1);
    case 'envelope':
      return floor(p.closed - 1);
    case 'interior':
      return floor(Math.floor(p.lit * b.floors));
    case 'handover':
      return box(0, b.floors * b.floorHeightM);
    default:
      return null;
  }
}

/**
 * F3: where the camera aims in stage 2: halfway between the framing's target and the middle of the active zone,
 * so the part being built moves towards the middle of the picture while the whole building stays in it.
 */
export function focusY(targetY: number, zone: Zone | null): number {
  return zone ? targetY + ((zone.y0 + zone.y1) / 2 - targetY) / 2 : targetY;
}

/**
 * Moves `from` towards `to` for `dt` seconds (about two thirds of the way in half a second), or jumps there when
 * `cut` (reduced motion) or the gap is tiny.
 */
export function ease(from: number, to: number, dt: number, cut: boolean): number {
  if (cut || Math.abs(to - from) < 0.01) return to;
  return from + (to - from) * Math.min(1, dt * 2);
}
