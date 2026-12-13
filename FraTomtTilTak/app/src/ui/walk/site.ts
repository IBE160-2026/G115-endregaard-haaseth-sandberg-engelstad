// The walk-around prototype's site model (story 4.12): plain data and functions, no three.js, so the
// timeline, the floors you can stand on, the stairs and the collisions are tested without a DOM.
// Everything is in metres, y up; the street is at +z, the site hut at −x, the building in the middle.

import { footprint, referenceDurations, type Concept, type Durations } from '../../engine/concept';
import { params, type Part } from '../../engine/data/params';
import { ASPECT } from '../scene/sceneState';

/** The prototype's concept: the game's default of five floors in cast-in-place concrete. */
export const CONCEPT: Concept = { floors: 5, system: 'cast' };

/** The parts the run walks through; the permit phase is done before the first site meeting. */
export const RUN_PARTS: readonly Part[] = ['ground', 'frame', 'envelope', 'interior', 'handover'];

export interface Rect {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

export interface Layout {
  readonly floors: number;
  /** Floor height (S4). */
  readonly fh: number;
  /** The building's footprint. */
  readonly building: Rect;
  /** The plot inside the fence. */
  readonly plot: Rect;
  /** The excavation, a little larger than the footprint. */
  readonly pit: Rect;
  /** The opening in the front fence where people and trucks come in. */
  readonly gate: { readonly x: number; readonly z: number; readonly width: number };
  /** The site hut (brakka): a row of containers with the door on its +x side. */
  readonly hut: Rect & { readonly height: number; readonly doorZ: number };
  /** The stairwell: flight A rises along +x in the −z lane, a landing, flight B rises back along −x. */
  readonly stair: {
    readonly x: number;
    readonly z: number;
    readonly run: number;
    readonly lane: number;
    readonly landing: number;
  };
  /** The lift shaft beside the stairwell. */
  readonly lift: Rect;
  /** Column positions on the grid, outside the core. */
  readonly columns: readonly (readonly [number, number])[];
  /** The tower crane's base. */
  readonly crane: { readonly x: number; readonly z: number; readonly height: number; readonly jib: number };
  /** The front door in the closed facade, centred on the building's +z side. */
  readonly doorWidth: number;
}

const rect = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0, x1, z0, z1 });
/** The front door's width, metres. */
const FRONT_DOOR = 2.4;
export const inside = (r: Rect, x: number, z: number, margin = 0): boolean =>
  x >= r.x0 - margin && x <= r.x1 + margin && z >= r.z0 - margin && z <= r.z1 + margin;

/** The site laid out from the concept: footprint from the engine (BYA), plot from S10, shape as on the 3D card. */
export function siteLayout(concept: Concept = CONCEPT): Layout {
  const area = footprint(concept);
  const w = Math.sqrt(area * ASPECT);
  const d = area / w;
  const plotW = Math.sqrt(params.S10.value * ASPECT);
  const plotD = params.S10.value / plotW;
  // The building sits right of centre and towards the back, so the hut and the yard fit in front-left.
  const bx = plotW / 2 - w / 2 - 6;
  const bz = -plotD / 2 + d / 2 + 5;
  const building = rect(bx - w / 2, bx + w / 2, bz - d / 2, bz + d / 2);
  const run = params.S4.value; // a flight rises half a floor over one floor height: slope 1 : 2
  const lane = 1.4;
  const landing = 1.5;
  const stair = { x: bx - 4, z: bz - 1.5, run, lane, landing };
  const lift = rect(stair.x + run + landing, stair.x + run + landing + 2.2, stair.z, stair.z + 2 * lane + 0.2);
  const core = rect(stair.x - 0.6, lift.x1 + 0.6, stair.z - 0.6, lift.z1 + 0.6);
  const columns: [number, number][] = [];
  const nx = Math.max(2, Math.round(w / 6));
  const nz = Math.max(2, Math.round(d / 6));
  for (let i = 0; i <= nx; i++) {
    for (let k = 0; k <= nz; k++) {
      const x = building.x0 + 0.3 + (i * (w - 0.6)) / nx;
      const z = building.z0 + 0.3 + (k * (d - 0.6)) / nz;
      // No column in the front door (2026-12-13, manual check): the front row's middle column stood in it.
      const inDoor = k === nz && Math.abs(x - bx) < FRONT_DOOR / 2 + 0.2;
      if (!inside(core, x, z) && !inDoor) columns.push([x, z]);
    }
  }
  return {
    floors: concept.floors,
    fh: params.S4.value,
    building,
    plot: rect(-plotW / 2, plotW / 2, -plotD / 2, plotD / 2),
    pit: rect(building.x0 - 1.5, building.x1 + 1.5, building.z0 - 1.5, building.z1 + 1.5),
    gate: { x: bx, z: plotD / 2, width: 7 },
    hut: {
      ...rect(-plotW / 2 + 3, -plotW / 2 + 6.5, plotD / 2 - 16, plotD / 2 - 4),
      height: 2.9,
      doorZ: plotD / 2 - 7,
    },
    stair,
    lift,
    columns,
    crane: { x: building.x1 + 4, z: building.z0 - 3, height: concept.floors * params.S4.value + 14, jib: 34 },
    doorWidth: FRONT_DOOR,
  };
}

// ── Timeline ────────────────────────────────────────────────────────────────────────────────────────

export interface Phase {
  readonly part: Part;
  readonly from: number;
  readonly to: number;
}

export interface Timeline {
  /** The week the run starts: the end of the permit phase. */
  readonly start: number;
  readonly phases: readonly Phase[];
  /** The week of handover. */
  readonly end: number;
}

/** The run's weeks from the parts' durations; the permit phase comes first and is not walked. */
export function timeline(durations: Durations): Timeline {
  let week = durations.permit;
  const phases = RUN_PARTS.map(part => {
    const from = week;
    week += durations[part];
    return { part, from, to: week };
  });
  return { start: durations.permit, phases, end: week };
}

/** The plan the student starts with: the engine's reference durations for the concept. */
export const planDurations = (concept: Concept = CONCEPT): Durations => referenceDurations(concept);

export interface SiteState {
  readonly week: number;
  readonly part: Part | 'done';
  /** 0–1 through the current part. */
  readonly progress: number;
  /** Depth of the excavation, metres (0 before digging and after backfill). */
  readonly pitDepth: number;
  readonly foundation: boolean;
  /** Floors with a slab on top (whole) and how far the next one has come (fraction). */
  readonly frameFloors: number;
  /** Floors with a closed facade, bottom up. */
  readonly closedFloors: number;
  /** Share of rooms lit, 0–1. */
  readonly lit: number;
  /** Floors (from the ground up) whose rooms are fitted: partition walls, doors, floor finish and lights. */
  readonly roomFloors: number;
  readonly crane: boolean;
  readonly excavator: boolean;
}

/** How far the excavation goes before the foundation, of the groundworks part. */
export const DIG_SHARE = 0.6;
export const PIT_DEPTH = 3.2;

/** What stands on the site in `week` (fractional weeks give smooth growth). */
export function siteAt(t: Timeline, week: number, floors: number): SiteState {
  const phase = t.phases.find(p => week < p.to) ?? null;
  const part = phase ? phase.part : 'done';
  const progress = phase ? Math.min(1, Math.max(0, (week - phase.from) / (phase.to - phase.from))) : 1;
  const before = (p: Part) => !phase || RUN_PARTS.indexOf(phase.part) > RUN_PARTS.indexOf(p);
  const ground = part === 'ground' ? progress : before('ground') ? 1 : 0;
  const frame = part === 'frame' ? progress : before('frame') ? 1 : 0;
  const envelope = part === 'envelope' ? progress : before('envelope') ? 1 : 0;
  const interior = part === 'interior' ? progress : before('interior') ? 1 : 0;
  const digging = ground < DIG_SHARE;
  return {
    week,
    part,
    progress,
    pitDepth: ground > 0 && digging ? PIT_DEPTH * Math.min(1, ground / (DIG_SHARE * 0.7)) : 0,
    foundation: ground >= DIG_SHARE,
    frameFloors: frame * floors,
    closedFloors: Math.floor(envelope * floors + 1e-9),
    lit: part === 'handover' || part === 'done' ? 1 : interior * 0.85,
    roomFloors: Math.min(floors, Math.floor(interior * floors * 1.15 + 1e-9)),
    crane: part === 'frame' || part === 'envelope',
    excavator: part === 'ground' && digging,
  };
}

// ── Walking: surfaces you stand on, and boxes you bump into ─────────────────────────────────────────

/** A walkable surface over a rectangle: flat at `y`, or a ramp from `y` at x0 to `y1` at x1. */
export interface Surface extends Rect {
  readonly y: number;
  readonly y1?: number;
}

/** Something solid between y0 and y1. */
export interface Box extends Rect {
  readonly y0: number;
  readonly y1: number;
}

export const heightOf = (s: Surface, x: number): number =>
  s.y1 === undefined ? s.y : s.y + ((s.y1 - s.y) * (x - s.x0)) / (s.x1 - s.x0);

/** The stairwell's footprint (both lanes and the landing). */
export function stairwell(l: Layout): Rect {
  const s = l.stair;
  return rect(s.x, s.x + s.run + s.landing, s.z, s.z + 2 * s.lane + 0.2);
}

// ── The floor plan: a corridor, rooms on both sides, the stair lobby ────────────────────────────────

export interface Room extends Rect {
  /** Which side of the corridor: north (−z) or south (+z). */
  readonly side: 'N' | 'S';
  /** Where the door to the corridor is, along x. */
  readonly doorX: number;
}

export interface Plan {
  /** The corridor along the building, just south of the stair core. */
  readonly corridor: Rect;
  /** The stair lobby: the core and the space west of it, open to the corridor. */
  readonly lobby: Rect;
  readonly rooms: readonly Room[];
  /** The partition walls, 12 cm thick, with gaps for the doors. */
  readonly walls: readonly Rect[];
}

const WALL = 0.12;
const DOOR = 1.0;

/** The same plan on every floor; the ground floor's south room on the entrance axis is the entrance hall. */
export function floorPlan(l: Layout): Plan {
  const b = l.building;
  const c = core(l);
  const k0 = c.z1;
  const k1 = k0 + 2;
  const corridor = rect(b.x0, b.x1, k0, k1);
  const lobby = rect(c.x0 - 2.2, c.x1, b.z0, k0);
  const cx = (b.x0 + b.x1) / 2;
  const rooms: Room[] = [];
  const split = (x0: number, x1: number, z0: number, z1: number, side: 'N' | 'S') => {
    const n = Math.max(1, Math.round((x1 - x0) / 5.5));
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n;
      const e = x0 + ((x1 - x0) * (i + 1)) / n;
      // The room on the entrance axis keeps its door on that axis, so the hall leads straight on.
      const doorX = side === 'S' && cx > a && cx < e ? cx : (a + e) / 2;
      rooms.push({ ...rect(a, e, z0, z1), side, doorX });
    }
  };
  split(b.x0, lobby.x0, b.z0, k0, 'N');
  split(lobby.x1, b.x1, b.z0, k0, 'N');
  split(b.x0, b.x1, k1, b.z1, 'S');
  const walls: Rect[] = [];
  const h = WALL / 2;
  /** A wall along z = at from x0 to x1, with door gaps at the given xs. */
  const along = (x0: number, x1: number, at: number, doors: number[]) => {
    let from = x0;
    for (const d of [...doors].sort((p, q) => p - q)) {
      if (d - DOOR / 2 > from) walls.push(rect(from, d - DOOR / 2, at - h, at + h));
      from = d + DOOR / 2;
    }
    if (x1 > from) walls.push(rect(from, x1, at - h, at + h));
  };
  const north = rooms.filter(r => r.side === 'N');
  const south = rooms.filter(r => r.side === 'S');
  along(
    b.x0,
    lobby.x0,
    k0,
    north.filter(r => r.x1 <= lobby.x0 + 0.01).map(r => r.doorX),
  );
  along(
    lobby.x1,
    b.x1,
    k0,
    north.filter(r => r.x0 >= lobby.x1 - 0.01).map(r => r.doorX),
  );
  along(
    b.x0,
    b.x1,
    k1,
    south.map(r => r.doorX),
  );
  // The lobby's side walls, and the walls between rooms.
  walls.push(rect(lobby.x0 - h, lobby.x0 + h, b.z0, k0), rect(lobby.x1 - h, lobby.x1 + h, b.z0, c.z0));
  for (const r of rooms) {
    if (r.x0 > b.x0 + 0.01 && Math.abs(r.x0 - lobby.x1) > 0.01) walls.push(rect(r.x0 - h, r.x0 + h, r.z0, r.z1));
  }
  return { corridor, lobby, rooms, walls };
}

/** Whole floors with a slab, from the state (the ground slab is floor 0). */
export const slabs = (state: SiteState): number => Math.floor(state.frameFloors + 1e-9);

/** Everything you can stand on in this state. */
export function surfaces(l: Layout, state: SiteState): Surface[] {
  const out: Surface[] = [];
  const b = l.building;
  const p = l.pit;
  const plot = l.plot;
  // The ground: the plot around the pit; over the pit once it is backfilled.
  if (state.pitDepth > 0) {
    out.push({ ...rect(plot.x0, plot.x1, plot.z0, p.z0), y: 0 });
    out.push({ ...rect(plot.x0, plot.x1, p.z1, plot.z1), y: 0 });
    out.push({ ...rect(plot.x0, p.x0, p.z0, p.z1), y: 0 });
    out.push({ ...rect(p.x1, plot.x1, p.z0, p.z1), y: 0 });
    out.push({ ...p, y: -state.pitDepth });
  } else out.push({ ...plot, y: 0 });
  if (!state.foundation) return out;
  // The ground slab, a step up from the yard.
  const well = stairwell(l);
  const slab = (y: number) => {
    // The slab around the stairwell hole: four strips.
    out.push({ ...rect(b.x0, b.x1, b.z0, well.z0), y });
    out.push({ ...rect(b.x0, b.x1, well.z1, b.z1), y });
    out.push({ ...rect(b.x0, well.x0, well.z0, well.z1), y });
    out.push({ ...rect(well.x1, b.x1, well.z0, well.z1), y });
  };
  out.push({ ...b, y: GROUND_SLAB });
  const s = l.stair;
  for (let k = 0; k < slabs(state); k++) {
    const y = k === 0 ? GROUND_SLAB : k * l.fh;
    const top = (k + 1) * l.fh;
    const mid = (y + top) / 2;
    // Flight A up along +x, the landing, flight B up along −x.
    out.push({ ...rect(s.x, s.x + s.run, s.z, s.z + s.lane), y, y1: mid });
    out.push({ ...rect(s.x + s.run, s.x + s.run + s.landing, s.z, s.z + 2 * s.lane + 0.2), y: mid });
    out.push({ ...rect(s.x, s.x + s.run, s.z + s.lane + 0.2, s.z + 2 * s.lane + 0.2), y: top, y1: mid });
    slab(top);
  }
  return out;
}

/** The ground slab's top. */
export const GROUND_SLAB = 0.25;
/** How high a step you take without noticing. */
export const STEP_UP = 0.55;

/** The surface under (x, z) for someone whose feet are at `y`: the highest one at most a step up. */
export function floorAt(list: readonly Surface[], x: number, z: number, y: number): number {
  let best = Number.NEGATIVE_INFINITY;
  for (const s of list) {
    if (!inside(s, x, z)) continue;
    const h = heightOf(s, x);
    if (h <= y + STEP_UP && h > best) best = h;
  }
  return best;
}

const box = (r: Rect, y0: number, y1: number): Box => ({ ...r, y0, y1 });

/** Everything solid in this state: fence, hut walls, pit barrier, columns, core, rails and facade. */
export function obstacles(l: Layout, state: SiteState): Box[] {
  const out: Box[] = [];
  const t = 0.15;
  const { plot, gate, hut, building: b } = l;
  // The fence, with the gate closed to walkers (trucks and new workers come through it).
  out.push(box(rect(plot.x0 - t, plot.x1 + t, plot.z0 - t, plot.z0), -1, 2.2));
  out.push(box(rect(plot.x0 - t, plot.x0, plot.z0, plot.z1), -1, 2.2));
  out.push(box(rect(plot.x1, plot.x1 + t, plot.z0, plot.z1), -1, 2.2));
  out.push(box(rect(plot.x0 - t, plot.x1 + t, plot.z1, plot.z1 + t), -1, 2.2));
  void gate;
  // The hut: four walls, a door in the +x wall, and the meeting table.
  const h = hut.height;
  out.push(box(rect(hut.x0, hut.x1, hut.z0 - t, hut.z0), 0, h));
  out.push(box(rect(hut.x0, hut.x1, hut.z1, hut.z1 + t), 0, h));
  out.push(box(rect(hut.x0 - t, hut.x0, hut.z0, hut.z1), 0, h));
  out.push(box(rect(hut.x1, hut.x1 + t, hut.z0, hut.doorZ - 0.6), 0, h));
  out.push(box(rect(hut.x1, hut.x1 + t, hut.doorZ + 0.6, hut.z1), 0, h));
  const mid = (hut.z0 + hut.z1) / 2 - 2;
  out.push(box(rect(hut.x0 + 1.1, hut.x1 - 1.1, mid - 1.6, mid + 1.6), 0, 0.8));
  // The excavation's barrier while it is open.
  if (state.pitDepth > 0) {
    const p = l.pit;
    const m = 0.6;
    out.push(box(rect(p.x0 - m - t, p.x1 + m + t, p.z0 - m - t, p.z0 - m), 0, 1.1));
    out.push(box(rect(p.x0 - m - t, p.x1 + m + t, p.z1 + m, p.z1 + m + t), 0, 1.1));
    out.push(box(rect(p.x0 - m - t, p.x0 - m, p.z0 - m, p.z1 + m), 0, 1.1));
    out.push(box(rect(p.x1 + m, p.x1 + m + t, p.z0 - m, p.z1 + m), 0, 1.1));
  }
  if (state.crane) {
    const c = l.crane;
    out.push(box(rect(c.x - 1.5, c.x + 1.5, c.z - 1.5, c.z + 1.5), 0, c.height));
  }
  if (!state.foundation) return out;
  const n = slabs(state);
  const fh = l.fh;
  const reach = Math.min(l.floors, Math.ceil(state.frameFloors - 1e-9));
  // Columns rise with the floor being built; the lift shaft and the wall between the flights with each floor.
  for (const [x, z] of l.columns) out.push(box(rect(x - 0.2, x + 0.2, z - 0.2, z + 0.2), 0, reach * fh));
  if (n > 0) {
    out.push(box(l.lift, 0, n * fh));
    const s = l.stair;
    out.push(box(rect(s.x, s.x + s.run, s.z + s.lane, s.z + s.lane + 0.2), 0, n * fh));
    // The stairwell's long walls, so nobody steps sideways off a slab into the hole; the −x ends stay open
    // (that is where you step onto a flight), except flight A's end on the top slab, which has no flight.
    const well = stairwell(l);
    out.push(box(rect(s.x, well.x1, s.z - 0.2, s.z), 0, n * fh + 1.1));
    out.push(box(rect(s.x, well.x1, well.z1, well.z1 + 0.2), 0, n * fh + 1.1));
    out.push(box(rect(s.x - 0.2, s.x, s.z, s.z + s.lane), n * fh, n * fh + 1.1));
  }
  // Partition walls on the floors whose rooms are fitted.
  if (state.roomFloors > 0) {
    const plan = floorPlan(l);
    for (let k = 0; k < state.roomFloors; k++) {
      const y0 = k === 0 ? GROUND_SLAB : k * fh;
      for (const w of plan.walls) out.push(box(w, y0, y0 + fh - 0.3));
    }
  }
  // Each slab: a facade when its floor is closed, otherwise an edge rail (rekkverk); the roof gets a rail.
  for (let k = 0; k <= n; k++) {
    const y0 = k === 0 ? GROUND_SLAB : k * fh;
    const closed = k < state.closedFloors && k < l.floors;
    if (!closed && k === 0) continue; // an open ground floor can be walked into from all sides
    const y1 = closed ? y0 + fh : y0 + 1.1;
    const door = k === 0 ? l.doorWidth / 2 : 0;
    const cx = (b.x0 + b.x1) / 2;
    out.push(box(rect(b.x0 - t, b.x1 + t, b.z0 - t, b.z0), y0, y1));
    out.push(box(rect(b.x0 - t, b.x0, b.z0, b.z1), y0, y1));
    out.push(box(rect(b.x1, b.x1 + t, b.z0, b.z1), y0, y1));
    if (door > 0) {
      out.push(box(rect(b.x0 - t, cx - door, b.z1, b.z1 + t), y0, y1));
      out.push(box(rect(cx + door, b.x1 + t, b.z1, b.z1 + t), y0, y1));
    } else out.push(box(rect(b.x0 - t, b.x1 + t, b.z1, b.z1 + t), y0, y1));
  }
  return out;
}

export const RADIUS = 0.3;
export const EYE = 1.65;

/**
 * Moves a walker from (x, z) by (dx, dz) with feet at y, sliding along whatever blocks the way: x first,
 * then z, each refused if the new spot overlaps a box at the walker's height or has no floor within a step.
 */
export function move(
  boxes: readonly Box[],
  list: readonly Surface[],
  x: number,
  z: number,
  y: number,
  dx: number,
  dz: number,
): [number, number] {
  const free = (px: number, pz: number) => {
    if (floorAt(list, px, pz, y) === Number.NEGATIVE_INFINITY) return false;
    for (const o of boxes) {
      if (o.y1 <= y + 0.05 || o.y0 >= y + EYE) continue;
      if (px + RADIUS > o.x0 && px - RADIUS < o.x1 && pz + RADIUS > o.z0 && pz - RADIUS < o.z1) return false;
    }
    return true;
  };
  let nx = x;
  let nz = z;
  if (free(x + dx, z)) nx = x + dx;
  if (free(nx, z + dz)) nz = z + dz;
  return [nx, nz];
}

/** Where the walker is, in words-ready form: the hut, the yard, the pit edge, a floor or the stairs. */
export type Where =
  | { kind: 'hut' }
  | { kind: 'ground' }
  | { kind: 'pit' }
  | { kind: 'floor'; floor: number }
  | { kind: 'stairs' };

export function whereIs(l: Layout, state: SiteState, x: number, z: number, y: number): Where {
  if (inside(l.hut, x, z)) return { kind: 'hut' };
  if (state.foundation && inside(stairwell(l), x, z) && y > GROUND_SLAB + 0.3) {
    const level = y / l.fh;
    if (Math.abs(level - Math.round(level)) > 0.08) return { kind: 'stairs' };
  }
  if (y > l.fh * 0.9) return { kind: 'floor', floor: Math.round(y / l.fh) + 1 };
  if (state.foundation && inside(l.building, x, z)) return { kind: 'floor', floor: 1 };
  if (state.pitDepth > 0 && inside(l.pit, x, z, 3)) return { kind: 'pit' };
  return { kind: 'ground' };
}

/** Where a walker starts: inside the hut by the door, facing the table and the whiteboard. */
export function startPose(l: Layout): { x: number; z: number; yaw: number } {
  return { x: l.hut.x1 - 0.6, z: l.hut.doorZ + 1.4, yaw: Math.atan2(l.hut.x1 - 0.6 - (l.hut.x0 + 0.1), 1.4) };
}

// ── Workers on the move: routes that take the stairs ────────────────────────────────────────────────

/** A point a worker heads for, and the floor it is on once there: −1 the pit, 0 the ground, k the k-th slab. */
export interface Waypoint {
  readonly x: number;
  readonly z: number;
  readonly level: number;
}

/** The stair core with the lift: the part of a slab no route may cut across. */
export function core(l: Layout): Rect {
  const well = stairwell(l);
  return rect(well.x0 - 0.3, l.lift.x1 + 0.3, well.z0 - 0.3, well.z1 + 0.3);
}

/** The height of a level at (x, z): the pit floor, the yard or the ground slab, or a slab above. */
export function levelY(l: Layout, state: SiteState, level: number, x: number, z: number): number {
  if (level < 0) return -state.pitDepth;
  if (level === 0) return state.foundation && inside(l.building, x, z) ? GROUND_SLAB : 0;
  return level * l.fh;
}

const stairPoints = (l: Layout) => {
  const s = l.stair;
  return {
    /** Just off the slab at the foot of flight A, and at the top of flight B. */
    x: s.x - 0.8,
    laneA: s.z + s.lane / 2,
    laneB: s.z + s.lane + 0.2 + s.lane / 2,
    landing: s.x + s.run + s.landing / 2,
  };
};

/** True when the straight line from a to b passes over the core (sampled every 0.25 m). */
function crossesCore(l: Layout, a: { x: number; z: number }, b: { x: number; z: number }): boolean {
  const c = core(l);
  const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25));
  for (let i = 0; i <= n; i++) {
    if (inside(c, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return true;
  }
  return false;
}

/** From a to b on one slab, going round the core along its long sides (and its −x end) when the straight line would cut it. */
function around(l: Layout, a: { x: number; z: number }, b: Waypoint): Waypoint[] {
  if (!crossesCore(l, a, b)) return [b];
  const c = core(l);
  const mid = (c.z0 + c.z1) / 2;
  const sideOf = (p: { z: number }) => (p.z <= mid ? c.z0 - 0.8 : c.z1 + 0.8);
  const sa = sideOf(a);
  const sb = sideOf(b);
  const end = c.x0 - 0.8;
  const via: Waypoint[] =
    sa === sb
      ? [
          { x: a.x, z: sa, level: b.level },
          { x: b.x, z: sa, level: b.level },
        ]
      : [
          { x: a.x, z: sa, level: b.level },
          { x: end, z: sa, level: b.level },
          { x: end, z: sb, level: b.level },
          { x: b.x, z: sb, level: b.level },
        ];
  return [...via, b];
}

/** The ground floor's front door, outside and inside, when the facade is closed. */
function door(l: Layout): [Waypoint, Waypoint] {
  const cx = (l.building.x0 + l.building.x1) / 2;
  return [
    { x: cx, z: l.building.z1 + 1.2, level: 0 },
    { x: cx, z: l.building.z1 - 1.2, level: 0 },
  ];
}

/** Where a point is on a fitted floor: in a room (its index), in the corridor, or in the stair lobby. */
function zoneOf(plan: Plan, p: { x: number; z: number }): number | 'corridor' | 'lobby' {
  const i = plan.rooms.findIndex(r => inside(r, p.x, p.z));
  if (i >= 0) return i;
  return inside(plan.lobby, p.x, p.z) ? 'lobby' : 'corridor';
}

/** From a to b on a floor with rooms: out of a's room by its door, along the corridor, into b's room by its door. */
function roomPath(l: Layout, a: { x: number; z: number }, b: Waypoint): Waypoint[] {
  const plan = floorPlan(l);
  const level = b.level;
  const mid = (plan.corridor.z0 + plan.corridor.z1) / 2;
  const lobbyX = (plan.lobby.x0 + core(l).x0) / 2;
  const za = zoneOf(plan, a);
  const zb = zoneOf(plan, b);
  if (za === zb) return za === 'lobby' ? around(l, a, b) : [b];
  const doorway = (zone: number | 'lobby'): Waypoint[] => {
    if (zone === 'lobby')
      return [
        { x: lobbyX, z: plan.corridor.z0 - 0.7, level },
        { x: lobbyX, z: mid, level },
      ];
    const r = plan.rooms[zone];
    const inner = r.side === 'N' ? plan.corridor.z0 - 0.7 : plan.corridor.z1 + 0.7;
    return [
      { x: r.doorX, z: inner, level },
      { x: r.doorX, z: mid, level },
    ];
  };
  const out: Waypoint[] = [];
  if (za !== 'corridor') {
    const exit = doorway(za);
    out.push(...(za === 'lobby' ? around(l, a, exit[0]) : [exit[0]]), exit[1]);
  }
  if (zb === 'corridor') out.push(b);
  else {
    const entry = doorway(zb);
    out.push({ x: entry[1].x, z: mid, level }, entry[0]);
    out.push(...(zb === 'lobby' ? around(l, entry[0], b) : [b]));
  }
  return out.filter((p, i, all) => i === 0 || Math.hypot(p.x - all[i - 1].x, p.z - all[i - 1].z) > 0.01);
}

/**
 * A worker's way from `from` to `to`: across a slab round the core, in and out through the front door when
 * the ground floor is closed, and up or down the stairs one flight pair at a time. The pit is reached by
 * ladder, so a route into or out of it is just the end point.
 */
export function route(l: Layout, state: SiteState, from: Waypoint, to: Waypoint): Waypoint[] {
  if (from.level < 0 || to.level < 0) return [to];
  const p = stairPoints(l);
  const doorClosed = state.closedFloors > 0;
  const out: Waypoint[] = [];
  let here: { x: number; z: number } = from;
  const go = (points: Waypoint[]) => {
    for (const w of points) {
      out.push(w);
      here = w;
    }
  };
  /** On the ground: through the door if the facade is closed and the move crosses it. */
  /** Across one floor: through the room doors and the corridor when the rooms are fitted, else round the core. */
  const across = (target: Waypoint): Waypoint[] => {
    const level = target.level;
    if (level >= state.roomFloors || !inside(l.building, here.x, here.z) || !inside(l.building, target.x, target.z))
      return around(l, here, target);
    return roomPath(l, here, target);
  };
  const groundTo = (target: Waypoint) => {
    const inA = inside(l.building, here.x, here.z);
    const inB = inside(l.building, target.x, target.z);
    if (doorClosed && inA !== inB) {
      const [outside, inner] = door(l);
      if (inA) go([...across(inner), outside]);
      else go([outside, inner]);
    }
    go(across(target));
  };
  const onLevel = (level: number, target: Waypoint) => (level === 0 ? groundTo(target) : go(across(target)));
  let level = from.level;
  if (level !== to.level && from.level >= 0) {
    const up = to.level > level;
    onLevel(level, { x: p.x, z: up ? p.laneA : p.laneB, level });
    while (level !== to.level) {
      if (up) {
        go([
          { x: p.landing, z: p.laneA, level },
          { x: p.landing, z: p.laneB, level },
          { x: p.x, z: p.laneB, level: level + 1 },
        ]);
        level++;
        if (level !== to.level) go([{ x: p.x, z: p.laneA, level }]);
      } else {
        go([
          { x: p.landing, z: p.laneB, level },
          { x: p.landing, z: p.laneA, level },
          { x: p.x, z: p.laneA, level: level - 1 },
        ]);
        level--;
        if (level !== to.level) go([{ x: p.x, z: p.laneB, level }]);
      }
    }
  }
  onLevel(level, to);
  return out;
}

/** A worker in motion: where it is, which level it stands on, and the waypoints still ahead. */
export interface Mover {
  x: number;
  z: number;
  y: number;
  level: number;
  path: Waypoint[];
}

/**
 * Moves a worker `dist` metres along its path. Its feet follow the stairs inside the stairwell and its
 * level's height elsewhere, so it climbs and descends flight by flight. Returns whether it moved.
 */
export function stepMover(l: Layout, state: SiteState, list: readonly Surface[], m: Mover, dist: number): boolean {
  let left = dist;
  let moved = false;
  while (left > 1e-6 && m.path.length > 0) {
    const next = m.path[0];
    const d = Math.hypot(next.x - m.x, next.z - m.z);
    if (d <= left) {
      m.x = next.x;
      m.z = next.z;
      m.level = next.level;
      m.path.shift();
      left -= d;
    } else {
      m.x += ((next.x - m.x) / d) * left;
      m.z += ((next.z - m.z) / d) * left;
      left = 0;
    }
    moved = true;
  }
  if (state.foundation && inside(stairwell(l), m.x, m.z) && m.level >= 0) {
    const y = floorAt(list, m.x, m.z, m.y);
    if (Number.isFinite(y)) m.y = y;
  } else {
    // Just off a flight, the worker is on the floor the stairs brought it to.
    if (m.level >= 0 && state.foundation && inside(l.building, m.x, m.z)) m.level = Math.round(m.y / l.fh);
    m.y = levelY(l, state, m.level, m.x, m.z);
  }
  return moved;
}

export type { Durations };
