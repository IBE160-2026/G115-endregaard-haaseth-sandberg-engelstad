// What stands on the 3D card's construction site in a week (story 4.11, FR-18), as plain data: tested without
// a DOM and loaded with the app, so `three` and the site's parts (site.ts) still load only with the 3D view.

import type { Concept } from '../../engine/concept';
import { params } from '../../engine/data/params';
import type { GameEvent } from '../../engine/events';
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

/**
 * The share 0–1 of Teknikk og innredning done at `p`: 0 before it, 1 after it. `lit` is that exact share
 * (`buildProgress`); `percent` is rounded, so it is not used.
 */
function interiorShare(p: BuildProgress): number {
  return p.step === 'handover' || p.step === 'finished' ? 1 : p.step === 'interior' ? p.lit : 0;
}

/**
 * 4.10's progress as the prototype's site state, for its scaffolding, its crane and (story 4.13) the building
 * drawn while walking. The fitted floors follow the interior part by the prototype's rule (`siteAt` in
 * ui/walk/site.ts); without `floors` there are none.
 */
export function toWalkSite(p: BuildProgress, site: CardSite, floors = 0): WalkSite {
  return {
    week: p.week,
    part: p.step === 'finished' ? 'done' : p.step,
    progress: p.percent / 100,
    pitDepth: 0,
    foundation: p.ground === 'foundation',
    frameFloors: p.skeleton,
    closedFloors: p.closed,
    // The prototype's rule (`siteAt`): 85 % of the share while fitting out, all from handover.
    lit: p.step === 'handover' || p.step === 'finished' ? 1 : interiorShare(p) * 0.85,
    roomFloors: Math.min(floors, Math.floor(interiorShare(p) * floors * 1.15 + 1e-9)),
    crane: site.crane,
    excavator: site.excavator,
  };
}

// ── Story 4.11 part B: who calls out an event, and where the bubble goes ────────────────────────────

/** Where the person calling out an event stands on the card's site. */
export type Speaker = 'pit' | 'crane' | 'front' | 'hut' | 'gate';

/** Each event's speaker: in the pit for the ground, the crane driver, a worker, the site office, the client. */
export const SPEAKER_AT: Record<GameEvent['id'], Speaker> = {
  E1: 'hut',
  E2: 'crane',
  E3: 'hut',
  E4: 'pit',
  E5: 'pit',
  E8: 'gate',
  E9: 'front',
  E10: 'front',
  O1: 'pit',
  O2: 'hut',
};

/** The call-out in the scene: who says what, and where they stand (text from content/callOut.ts). */
export interface SceneCallOut {
  readonly who: string;
  readonly line: string;
  readonly at: Speaker;
}

/**
 * Where the speaker's feet are, [x, y, z] in the card's metres; null for the crane driver, whose bubble
 * points at the cab. Every spot is outside the footprint, so the speaker never stands in the building.
 */
export function speakerSpot(at: Speaker, l: Layout): [number, number, number] | null {
  const b = l.building;
  switch (at) {
    case 'pit':
      return [(l.pit.x0 + l.pit.x1) / 2 + 3, 0, l.pit.z1 + 0.8];
    case 'front':
      return [b.x1 + 2, 0, b.z1 + 2];
    case 'hut':
      return [l.hut.x1 + 1.5, 0, l.hut.doorZ];
    case 'gate':
      return [l.gate.x, 0, l.gate.z - 2];
    default:
      return null;
  }
}

/** A box on screen, pixels from the top left. */
export interface ScreenBox {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** Space between the bubble and what it avoids or points at, pixels. */
const GAP = 12;

const overlaps = (a: ScreenBox, b: ScreenBox) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/**
 * Where the bubble's top left goes, in pixels: centred above the speaker's head (`anchor`), moved sideways
 * off `avoid` (the floor being built, on screen) to the side the speaker is on, or above it when neither
 * side has room, and kept inside the view.
 */
export function placeBubble(
  anchor: { readonly x: number; readonly y: number },
  size: { readonly w: number; readonly h: number },
  avoid: ScreenBox | null,
  view: { readonly w: number; readonly h: number },
): { x: number; y: number } {
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  let x = anchor.x - size.w / 2;
  let y = anchor.y - size.h - GAP;
  const box = { x0: x, y0: y, x1: x + size.w, y1: y + size.h };
  if (avoid && overlaps(box, avoid)) {
    const left = avoid.x0 - GAP - size.w;
    const right = avoid.x1 + GAP;
    const fitsLeft = left >= 0;
    const fitsRight = right + size.w <= view.w;
    const preferLeft = anchor.x < (avoid.x0 + avoid.x1) / 2;
    if (fitsLeft && (preferLeft || !fitsRight)) x = left;
    else if (fitsRight) x = right;
    else y = avoid.y0 - GAP - size.h;
  }
  return { x: clamp(x, 4, view.w - size.w - 4), y: clamp(y, 4, view.h - size.h - 4) };
}

/** A leader line on screen: from (x, y), `length` pixels long, at `angle` radians (0 is to the right, y down). */
export interface Leader {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly angle: number;
}

/**
 * R1 follow-up F6: the line from the bubble to the speaker, so the bubble points at who speaks even after
 * `placeBubble` moved it sideways. It starts at the point of the bubble's box nearest the speaker's head; null when
 * the head is inside the box or right at its edge (under 6 px).
 */
export function bubbleLeader(box: ScreenBox, head: { readonly x: number; readonly y: number }): Leader | null {
  const x = Math.min(Math.max(head.x, box.x0), box.x1);
  const y = Math.min(Math.max(head.y, box.y0), box.y1);
  const length = Math.hypot(head.x - x, head.y - y);
  if (length < 6) return null;
  return { x, y, length, angle: Math.atan2(head.y - y, head.x - x) };
}
