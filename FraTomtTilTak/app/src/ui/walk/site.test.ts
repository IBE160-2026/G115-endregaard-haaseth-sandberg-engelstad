import { describe, expect, it } from 'vitest';
import { params } from '../../engine/data/params';
import {
  CONCEPT,
  core,
  floorPlan,
  levelY,
  type Mover,
  route,
  stepMover,
  floorAt,
  GROUND_SLAB,
  inside,
  move,
  obstacles,
  planDurations,
  siteAt,
  siteLayout,
  slabs,
  startPose,
  stairwell,
  surfaces,
  timeline,
  whereIs,
} from './site';

const l = siteLayout();
const t = timeline(planDurations());
const at = (part: string, share: number) => {
  const p = t.phases.find(ph => ph.part === part);
  if (!p) throw new Error(part);
  return siteAt(t, p.from + share * (p.to - p.from), CONCEPT.floors);
};

/** Walks from (x, z) in `steps` steps of (dx, dz), following floors up and down; returns the end. */
function walk(
  state: ReturnType<typeof siteAt>,
  x: number,
  z: number,
  y: number,
  dx: number,
  dz: number,
  steps: number,
) {
  const list = surfaces(l, state);
  const boxes = obstacles(l, state);
  let px = x;
  let pz = z;
  let py = y;
  for (let i = 0; i < steps; i++) {
    [px, pz] = move(boxes, list, px, pz, py, dx, dz);
    py = floorAt(list, px, pz, py);
  }
  return { x: px, z: pz, y: py };
}

describe('the walk-around site (story 4.12 prototype)', () => {
  it('lays the building, pit, hut and gate inside the plot', () => {
    for (const r of [l.building, l.pit, l.hut]) {
      expect(r.x0).toBeGreaterThan(l.plot.x0);
      expect(r.x1).toBeLessThan(l.plot.x1);
      expect(r.z0).toBeGreaterThan(l.plot.z0);
      expect(r.z1).toBeLessThan(l.plot.z1);
    }
    expect(inside(l.building, ...l.columns[0])).toBe(true);
    expect(l.fh).toBe(params.S4.value);
  });

  // Plan (c) (7 floors, steel) put the front row's middle column in the door; the manual check (2026-12-13) found it.
  it.each(
    [1, 3, 5, 7, 8].flatMap(floors =>
      (['cast', 'precast', 'steel', 'clt'] as const).map(system => ({ floors, system })),
    ),
  )('leaves the front door free of columns ($floors floors, $system)', concept => {
    const s = siteLayout(concept);
    const cx = (s.building.x0 + s.building.x1) / 2;
    const door = {
      x0: cx - s.doorWidth / 2 - 0.2,
      x1: cx + s.doorWidth / 2 + 0.2,
      z0: s.building.z1 - 1,
      z1: s.building.z1,
    };
    expect(s.columns.filter(([x, z]) => inside(door, x, z))).toEqual([]);
    expect(s.columns.length).toBeGreaterThan(0);
  });

  it('runs the five construction parts back to back after the permit phase', () => {
    const d = planDurations();
    expect(t.start).toBe(d.permit);
    expect(t.end).toBe(d.permit + d.ground + d.frame + d.envelope + d.interior + d.handover);
    expect(t.phases.map(p => p.part)).toEqual(['ground', 'frame', 'envelope', 'interior', 'handover']);
  });

  it('digs, then casts the foundation, then raises the skeleton, closes it and lights it', () => {
    const start = siteAt(t, t.start, CONCEPT.floors);
    expect(start).toMatchObject({ part: 'ground', pitDepth: 0, foundation: false, frameFloors: 0, excavator: true });
    expect(at('ground', 0.3).pitDepth).toBeGreaterThan(0);
    expect(at('ground', 0.8)).toMatchObject({ foundation: true, pitDepth: 0, excavator: false });
    expect(at('frame', 0.5).frameFloors).toBeCloseTo(2.5);
    expect(at('frame', 0.5)).toMatchObject({ crane: true, closedFloors: 0 });
    expect(at('envelope', 0.5).closedFloors).toBe(2);
    expect(at('interior', 0.5).lit).toBeGreaterThan(0);
    const done = siteAt(t, t.end, CONCEPT.floors);
    expect(done).toMatchObject({ part: 'done', closedFloors: 5, lit: 1, crane: false, frameFloors: 5 });
  });

  it('starts in the hut and lets you walk out of its door, but not through its walls', () => {
    const state = siteAt(t, t.start, CONCEPT.floors);
    const p = startPose(l);
    expect(whereIs(l, state, p.x, p.z, 0).kind).toBe('hut');
    // Straight ahead is the wall beside the door; along the wall to the door, then out.
    expect(walk(state, p.x, p.z, 0, 0.1, 0, 80).x).toBeLessThan(l.hut.x1);
    const atDoor = walk(state, p.x, p.z, 0, 0, -0.05, Math.round((p.z - l.hut.doorZ) / 0.05));
    const out = walk(state, atDoor.x, atDoor.z, 0, 0.1, 0, 80);
    expect(out.x).toBeGreaterThan(l.hut.x1);
    const wall = walk(state, p.x, p.z, 0, 0, 0.1, 200);
    expect(wall.z).toBeLessThan(l.hut.z1);
  });

  it('keeps you out of the open excavation behind its barrier', () => {
    const state = at('ground', 0.3);
    const front = l.pit.z1 + 4;
    const cx = (l.pit.x0 + l.pit.x1) / 2;
    const end = walk(state, cx, front, 0, 0, -0.1, 100);
    expect(end.z).toBeGreaterThan(l.pit.z1);
    expect(end.y).toBe(0);
  });

  it('takes you up the stairs to the top slab and back down, with the slab edge railed', () => {
    const state = siteAt(t, t.phases[1].to, CONCEPT.floors); // the whole skeleton stands
    expect(slabs(state)).toBe(5);
    const s = l.stair;
    // Into flight A from the ground slab, up both flights, five times.
    let p = { x: s.x - 1, z: s.z + s.lane / 2, y: GROUND_SLAB };
    for (let floor = 1; floor <= 5; floor++) {
      p = walk(state, p.x, p.z, p.y, 0.05, 0, 140); // up flight A to the landing wall
      p = walk(state, p.x, p.z, p.y, 0, 0.05, 40); // across the landing to lane B
      p = walk(state, p.x, p.z, p.y, -0.05, 0, 140); // up flight B onto the slab
      expect(p.y).toBeCloseTo(floor * l.fh, 5);
      expect(whereIs(l, state, p.x, p.z, p.y)).toEqual({ kind: 'floor', floor: floor + 1 });
      p = walk(state, p.x, p.z, p.y, 0, -0.05, 40); // back into lane A of the next flight
    }
    // The roof: walking towards the edge stops at the rail.
    const edge = walk(state, p.x, p.z, p.y, -0.1, 0, 400);
    expect(edge.x).toBeGreaterThan(l.building.x0);
    expect(edge.y).toBeCloseTo(5 * l.fh, 5);
  });

  it('closes the facade with one door on the ground floor', () => {
    const state = siteAt(t, t.phases[2].to, CONCEPT.floors);
    const cx = (l.building.x0 + l.building.x1) / 2;
    const throughDoor = walk(state, cx, l.building.z1 + 3, 0, 0, -0.1, 60);
    expect(throughDoor.z).toBeLessThan(l.building.z1);
    const beside = walk(state, cx + 6, l.building.z1 + 3, 0, 0, -0.1, 60);
    expect(beside.z).toBeGreaterThan(l.building.z1);
  });

  it('never lets the stairwell open into a slab sideways', () => {
    const state = siteAt(t, t.phases[1].to, CONCEPT.floors);
    const well = stairwell(l);
    const p = walk(state, well.x0 + 1, well.z0 - 2, 2 * l.fh, 0, 0.1, 60);
    expect(p.z).toBeLessThan(well.z0);
    expect(p.y).toBe(2 * l.fh);
  });

  describe('workers take the stairs', () => {
    /** Follows a route in 5 cm steps; checks at every step that the worker stands on something real. */
    function follow(state: ReturnType<typeof siteAt>, m: Mover) {
      const list = surfaces(l, state);
      const well = stairwell(l);
      const c = core(l);
      const walls = floorPlan(l).walls;
      let steps = 0;
      while (m.path.length > 0 && steps < 20_000) {
        stepMover(l, state, list, m, 0.05);
        steps++;
        if (inside(well, m.x, m.z)) continue;
        // Off the stairs: on its level's height, never inside the core, and inside the building above the ground.
        expect(m.y).toBeCloseTo(levelY(l, state, m.level, m.x, m.z), 5);
        // (the strip in front of the flights is the way in, so it is allowed)
        const entrance = m.x < well.x0 && m.z > well.z0 && m.z < well.z1;
        if (!entrance) expect(inside(c, m.x, m.z, -0.05)).toBe(false);
        if (m.level > 0) expect(inside(l.building, m.x, m.z)).toBe(true);
        // Never through a partition wall on a fitted floor.
        if (m.level < state.roomFloors) for (const w of walls) expect(inside(w, m.x, m.z, -0.02)).toBe(false);
      }
      expect(m.path).toEqual([]);
      return m;
    }

    it('walks from the yard up to the top slab and down again, flight by flight', () => {
      const state = siteAt(t, t.phases[1].to, CONCEPT.floors);
      const yard = { x: (l.building.x0 + l.building.x1) / 2, z: l.building.z1 + 4, level: 0 };
      const top = { x: l.building.x1 - 2, z: l.building.z0 + 2, level: 5 };
      const m: Mover = { ...yard, y: 0, path: route(l, state, yard, top) };
      const ys: number[] = [];
      const list = surfaces(l, state);
      while (m.path.length) {
        stepMover(l, state, list, m, 0.05);
        ys.push(m.y);
      }
      expect(m.y).toBeCloseTo(5 * l.fh, 5);
      // It climbs: no jump between two steps is more than a stair step.
      for (let i = 1; i < ys.length; i++) expect(Math.abs(ys[i] - ys[i - 1])).toBeLessThan(0.3);
      follow(state, Object.assign(m, { path: route(l, state, m, yard) }));
      expect(m.y).toBeCloseTo(0, 5);
    });

    it('goes in and out through the front door once the ground floor is closed', () => {
      const state = siteAt(t, t.phases[2].to, CONCEPT.floors);
      const yard = { x: l.building.x0 + 3, z: l.building.z1 + 4, level: 0 };
      const third = { x: l.building.x0 + 3, z: l.building.z1 - 3, level: 2 };
      const path = route(l, state, yard, third);
      const cx = (l.building.x0 + l.building.x1) / 2;
      expect(path[0]).toEqual({ x: cx, z: l.building.z1 + 1.2, level: 0 });
      expect(path[1]).toEqual({ x: cx, z: l.building.z1 - 1.2, level: 0 });
      follow(state, { ...yard, y: 0, path });
    });

    it('goes round the core on a slab instead of across the stairwell', () => {
      const state = siteAt(t, t.phases[1].to, CONCEPT.floors);
      const c = core(l);
      const mid = (c.z0 + c.z1) / 2;
      const a = { x: c.x0 - 3, z: mid, level: 3 };
      const b = { x: c.x1 + 3, z: mid, level: 3 };
      const m = follow(state, { ...a, y: 3 * l.fh, path: route(l, state, a, b) });
      expect(m.x).toBeCloseTo(b.x, 5);
    });

    it('walks through the doors and the corridor once the rooms are fitted', () => {
      const state = siteAt(t, t.end, CONCEPT.floors);
      expect(state.roomFloors).toBe(5);
      const plan = floorPlan(l);
      const ne = plan.rooms.filter(r => r.side === 'N').at(-1);
      const sw = plan.rooms.find(r => r.side === 'S');
      if (!ne || !sw) throw new Error('no rooms');
      const yard = { x: l.building.x0 + 2, z: l.building.z1 + 4, level: 0 };
      const inNe = { x: (ne.x0 + ne.x1) / 2, z: (ne.z0 + ne.z1) / 2, level: 3 };
      const inSw = { x: (sw.x0 + sw.x1) / 2, z: (sw.z0 + sw.z1) / 2, level: 0 };
      const m = follow(state, { ...yard, y: 0, path: route(l, state, yard, inNe) });
      expect(m.y).toBeCloseTo(3 * l.fh, 5);
      follow(state, Object.assign(m, { path: route(l, state, m, inSw) }));
      expect(m.level).toBe(0);
    });

    it('lays out rooms on both sides of the corridor, each with a door', () => {
      const plan = floorPlan(l);
      expect(plan.rooms.filter(r => r.side === 'N').length).toBeGreaterThan(1);
      expect(plan.rooms.filter(r => r.side === 'S').length).toBeGreaterThan(2);
      for (const r of plan.rooms) {
        const doorZ = r.side === 'N' ? plan.corridor.z0 : plan.corridor.z1;
        expect(plan.walls.some(w => inside(w, r.doorX, doorZ))).toBe(false);
      }
    });
  });
});
