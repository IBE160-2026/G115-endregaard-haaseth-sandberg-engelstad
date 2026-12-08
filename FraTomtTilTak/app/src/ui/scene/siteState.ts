// What stands on the 3D card's construction site in a week (story 4.11, FR-18), as plain data: tested without
// a DOM and loaded with the app, so `three` and the site's parts (site.ts) still load only with the 3D view.

import type { Concept } from '../../engine/concept';
import { params } from '../../engine/data/params';
import { type Layout, type Rect, siteLayout, type SiteState as WalkSite } from '../walk/site';
import type { BuildProgress } from './sceneState';
/** What stands on the card's plot in a week (story 4.11). */
export interface CardSite {
  /** Fence, site hut and material yard: from groundworks through handover. */
  readonly open: boolean;
  readonly excavator: boolean;
  readonly crane: boolean;
  /** Workers on the plot: the crew (S27) plus those hired on the current part. */
  readonly workers: number;
  readonly hired: number;
  /** The run is playing: the site moves (unless reduced motion or the low quality step). */
  readonly active: boolean;
}

/**
 * Story 4.11: the site for 4.10's progress. `hired` is the `h` of a hire on the current part (0 otherwise),
 * so hired workers leave when their part is done.
 */
export function siteState(progress: BuildProgress, hired: number, active: boolean): CardSite {
  const step = progress.step;
  const open = step !== 'permit' && step !== 'finished';
  return {
    open,
    excavator: step === 'ground',
    crane: step === 'frame' || step === 'envelope',
    workers: open ? params.S27.value + hired : 0,
    hired: open ? hired : 0,
    active: open && active,
  };
}

/** Figures drawn for `workers`, one per `perFigure` (the low quality steps draw fewer; the text stays exact). */
export const figureCount = (workers: number, perFigure: number) => Math.ceil(workers / Math.max(1, perFigure));

const shift = (r: Rect, dx: number, dz: number): Rect => ({
  x0: r.x0 - dx,
  x1: r.x1 - dx,
  z0: r.z0 - dz,
  z1: r.z1 - dz,
});

/**
 * The prototype's layout with the building (and everything tied to it) moved to the origin, where the card
 * draws it. The plot, the site hut and the fence keep their places on the site.
 */
export function cardLayout(concept: Concept): Layout {
  const l = siteLayout(concept);
  const dx = (l.building.x0 + l.building.x1) / 2;
  const dz = (l.building.z0 + l.building.z1) / 2;
  return {
    ...l,
    building: shift(l.building, dx, dz),
    pit: shift(l.pit, dx, dz),
    gate: { ...l.gate, x: l.gate.x - dx },
    stair: { ...l.stair, x: l.stair.x - dx, z: l.stair.z - dz },
    lift: shift(l.lift, dx, dz),
    columns: l.columns.map(([x, z]) => [x - dx, z - dz] as [number, number]),
    crane: { ...l.crane, x: l.crane.x - dx, z: l.crane.z - dz },
  };
}

/** How far outside the building the workers walk, metres. */
const RING = 3;

/** The workers' walk around the building, as a loop starting at the middle of the front (the street side). */
export function ringPoint(b: Rect, t: number): [number, number] {
  const x0 = b.x0 - RING;
  const x1 = b.x1 + RING;
  const z0 = b.z0 - RING;
  const z1 = b.z1 + RING;
  const w = x1 - x0;
  const d = z1 - z0;
  const perimeter = 2 * (w + d);
  let s = ((((t % perimeter) + perimeter) % perimeter) + w / 2) % perimeter;
  if (s < w) return [x1 - s, z1];
  s -= w;
  if (s < d) return [x0, z1 - s];
  s -= d;
  if (s < w) return [x0 + s, z0];
  return [x1, z0 + (s - w)];
}

export const ringLength = (b: Rect) => 2 * (b.x1 - b.x0 + 2 * RING + (b.z1 - b.z0 + 2 * RING));

/** Where a worker stands or starts: on the ground loop at `t`, or on top of the raised floors. */
export type Spot =
  | { readonly kind: 'ring'; readonly t: number }
  | { readonly kind: 'top'; readonly x: number; readonly z: number };

/**
 * Story 4.11: spots for `n` figures. While the structure rises (`floors` raised, frame or envelope), about
 * a quarter stand on the top slab, in its back half, so they never hide the floor being built from the
 * street-side camera; the rest walk the loop, spread evenly.
 */
export function workerSpots(n: number, b: Rect, onTop: boolean): Spot[] {
  const top = onTop ? Math.min(8, Math.floor(n / 4)) : 0;
  const ring = n - top;
  const length = ringLength(b);
  const spots: Spot[] = Array.from({ length: ring }, (_, i) => ({ kind: 'ring', t: (i * length) / Math.max(1, ring) }));
  const w = b.x1 - b.x0;
  const zBack = b.z0 + 1;
  const zMid = (b.z0 + b.z1) / 2 - 1;
  for (let i = 0; i < top; i++) {
    spots.push({ kind: 'top', x: b.x0 + ((i + 0.5) * w) / top, z: i % 2 ? zBack : Math.max(zBack, zMid) });
  }
  return spots;
}

/** 4.10's progress as the prototype's site state, for its scaffolding and crane. */
export function toWalkSite(p: BuildProgress, site: CardSite): WalkSite {
  return {
    week: p.week,
    part: p.step === 'finished' ? 'done' : p.step,
    progress: p.percent / 100,
    pitDepth: 0,
    foundation: p.ground === 'foundation',
    frameFloors: p.skeleton,
    closedFloors: p.closed,
    lit: p.lit,
    roomFloors: 0,
    crane: site.crane,
    excavator: site.excavator,
  };
}
