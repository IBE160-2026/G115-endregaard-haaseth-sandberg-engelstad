import { describe, expect, it } from 'vitest';
import { params } from '../../engine/data/params';
import {
  CONCEPT,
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
});
