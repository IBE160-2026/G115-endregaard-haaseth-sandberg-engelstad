import { describe, expect, it } from 'vitest';
import { footprint, plotArea } from '../../engine/concept';
import { params, type System } from '../../engine/data/params';
import {
  type Block,
  cameraAt,
  cityLayout,
  frameTop,
  framing,
  OVERVIEW_FOV,
  pathLength,
  positionAt,
  ROOF_M,
  SWAY,
  swayAngle,
} from './city';
import { sceneState } from './sceneState';

// The site as building.ts draws it: S10 as a 1.7 rectangle centred on the origin.
const siteW = Math.sqrt(params.S10.value * 1.7);
const siteD = params.S10.value / siteW;
const city = cityLayout(siteW, siteD);
const onSite = (x: number, z: number, margin = 0) =>
  Math.abs(x) < siteW / 2 + margin && Math.abs(z) < siteD / 2 + margin;

type Vec = [number, number, number];

/** True when the segment a→b passes through the box (slab method). */
function hitsBox(a: Vec, b: Vec, box: Block): boolean {
  const min = [box.x - box.w / 2, 0, box.z - box.d / 2];
  const max = [box.x + box.w / 2, box.h, box.z + box.d / 2];
  let t0 = 0;
  let t1 = 1;
  for (let i = 0; i < 3; i++) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) {
      if (a[i] < min[i] || a[i] > max[i]) return false;
      continue;
    }
    let lo = (min[i] - a[i]) / d;
    let hi = (max[i] - a[i]) / d;
    if (lo > hi) [lo, hi] = [hi, lo];
    t0 = Math.max(t0, lo);
    t1 = Math.min(t1, hi);
    if (t0 > t1) return false;
  }
  return true;
}

/** True when the segment a→b comes within `r` of the point c. */
function hitsSphere(a: Vec, b: Vec, c: Vec, r: number): boolean {
  const ab = b.map((v, i) => v - a[i]);
  const ac = c.map((v, i) => v - a[i]);
  const t = Math.max(
    0,
    Math.min(1, (ac[0] * ab[0] + ac[1] * ab[1] + ac[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)),
  );
  return Math.hypot(...a.map((v, i) => v + ab[i] * t - c[i])) < r;
}

type Framing = ReturnType<typeof framing>;
const LIMIT = params.S9.value;
const SYSTEMS: readonly System[] = ['cast', 'precast', 'steel', 'clt'];
/** A point counts as inside when it is within this share of the half-picture from the centre. */
const INSIDE = 0.95;
/** The narrowest 3D card in use, width ÷ height: stage 3 at 1024 × 900 px (about 328 × 316 px). */
const NARROWEST = 1;

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec): Vec => a.map(v => v / Math.hypot(...a)) as Vec;

/** Where p lands in the picture of a camera at cam looking at target through the overview lens, −1 to 1 each way. */
function project(cam: Vec, target: Vec, p: Vec, aspect: number): [number, number] {
  const forward = unit(sub(target, cam));
  const right = unit([-forward[2], 0, forward[0]]);
  const up: Vec = [
    right[1] * forward[2] - right[2] * forward[1],
    right[2] * forward[0] - right[0] * forward[2],
    right[0] * forward[1] - right[1] * forward[0],
  ];
  const v = sub(p, cam);
  const half = Math.tan((OVERVIEW_FOV * Math.PI) / 360);
  const depth = dot(v, forward);
  return [dot(v, right) / (depth * half * aspect), dot(v, up) / (depth * half)];
}

/** The four top corners of a w × d box centred on the origin, at height y. */
const topCorners = (w: number, d: number, y: number): Vec[] =>
  [-1, 1].flatMap(sx => [-1, 1].map(sz => [(sx * w) / 2, y, (sz * d) / 2] as Vec));

// Every plot the game can show (from the smallest 3-floor plot to the whole empty site) and every height.
const plots = [300, 400, 479, 548, 767, 1_000, 1_400, 2_000].map(m2 => {
  const w = Math.sqrt(m2 * 1.7);
  return [w, m2 / w] as const;
});
const heights = [12, 16, 20, 24, 28, 32];
const angles = Array.from({ length: 13 }, (_, i) => SWAY.centre - SWAY.amplitude + (i * 2 * SWAY.amplitude) / 12);

describe('city block layout (story 2.12)', () => {
  it('puts no building, tree or street light on the site', () => {
    for (const n of city.neighbours) {
      const clear = Math.abs(n.x) - n.w / 2 >= siteW / 2 || Math.abs(n.z) - n.d / 2 >= siteD / 2;
      expect(clear, `neighbour at ${n.x}, ${n.z}`).toBe(true);
    }
    for (const t of city.trees) expect(onSite(t.x, t.z, t.crown), `tree at ${t.x}, ${t.z}`).toBe(false);
    for (const l of city.lamps) expect(onSite(l.x, l.z), `lamp at ${l.x}, ${l.z}`).toBe(false);
  });

  it('keeps every path for people and cars off the site', () => {
    for (const p of [...city.walks, ...city.drives]) {
      for (let s = 0; s < 400; s += 2) {
        const { x, z } = positionAt(p, s);
        expect(onSite(x, z, 1), `path point ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(false);
      }
    }
  });

  it('leaves the building and the limit line in clear view from every camera angle, for every concept', () => {
    const blocked: string[] = [];
    for (const [pw, pd] of plots) {
      for (const h of heights) {
        const f = framing(h, pw, pd, frameTop(h, LIMIT));
        for (const angle of angles) {
          const cam = cameraAt(angle, f);
          // The building's centre, its foot on the street side and the four top corners (a building is never wider than its plot).
          const points: Vec[] = [
            [0, h / 2, 0],
            [0, 0, pd / 2],
            ...[-1, 1].flatMap(sx => [-1, 1].map(sz => [(sx * pw) / 2, h, (sz * pd) / 2] as Vec)),
          ];
          for (const p of points) {
            for (const n of city.neighbours)
              if (hitsBox(cam, p, n)) blocked.push(`neighbour ${n.x},${n.z} ${pw.toFixed(0)}×${h}`);
            for (const t of city.trees)
              if (hitsSphere(cam, p, [t.x, t.crownY, t.z], t.crown)) blocked.push(`tree ${t.x},${t.z}`);
          }
        }
      }
    }
    expect([...new Set(blocked)]).toEqual([]);
  });

  it('keeps the roof and the limit line inside the picture, with a margin, from every camera angle', () => {
    const outside: string[] = [];
    const check = (what: string, f: Framing, corners: Vec[], aspect: number | null) => {
      for (const angle of angles) {
        const cam = cameraAt(angle, f);
        for (const p of corners) {
          const [x, y] = project(cam, [0, f.targetY, 0], p, aspect ?? 1);
          if (y > INSIDE || y < -1 || (aspect !== null && Math.abs(x) > INSIDE))
            outside.push(`${what} at ${angle.toFixed(2)}: ${x.toFixed(2)}, ${y.toFixed(2)}`);
        }
      }
    };
    // Every concept the game can draw, in every system: its roof's and limit line's top corners, both ways.
    for (const system of SYSTEMS) {
      for (const floors of [3, 4, 5, 6, 7, 8]) {
        const concept = { floors, system };
        const s = sceneState({ ...concept, footprintM2: footprint(concept), plotM2: plotArea(concept) });
        if (s.kind !== 'building') throw new Error('expected a building');
        const f = framing(s.heightM, s.plotWidthM, s.plotDepthM, frameTop(s.heightM, s.heightLimitM));
        check(`${floors} floors ${system} roof`, f, topCorners(s.widthM, s.depthM, s.heightM + ROOF_M), NARROWEST);
        check(`${floors} floors ${system} limit`, f, topCorners(s.widthM + 2.4, s.depthM + 2.4, LIMIT), NARROWEST);
      }
    }
    // Every plot and height in the loops above, up and down only: the building as wide as its plot.
    for (const [pw, pd] of plots) {
      for (const h of heights) {
        const f = framing(h, pw, pd, frameTop(h, LIMIT));
        check(`${pw.toFixed(0)}×${h} roof`, f, topCorners(pw, pd, h + ROOF_M), null);
        check(`${pw.toFixed(0)}×${h} limit`, f, topCorners(pw, pd, LIMIT), null);
      }
    }
    // The empty site is framed on the limit line, as before this fix (its corners may leave a narrow card's sides).
    const empty = framing(LIMIT, siteW, siteD, frameTop(null, LIMIT));
    expect(empty).toEqual({ targetY: LIMIT * 0.42, distance: siteW * 1.45 + 24 });
    check('empty limit', empty, topCorners(siteW, siteD, LIMIT), null);
    expect(outside).toEqual([]);
  });

  it('has streets, pavements, neighbours of several heights and facades, lights, trees and routes', () => {
    expect(city.streets.length).toBeGreaterThanOrEqual(2);
    expect(city.pavements.every(p => p.h > 0)).toBe(true);
    expect(new Set(city.neighbours.map(n => n.facade)).size).toBe(3);
    expect(new Set(city.neighbours.map(n => n.h)).size).toBeGreaterThan(4);
    expect(city.lamps.length).toBeGreaterThan(10);
    expect(city.trees.length).toBeGreaterThan(10);
    expect(city.walks.length).toBeGreaterThan(3);
    expect(city.drives.length).toBeGreaterThan(1);
  });

  it('is the same every time', () => {
    expect(cityLayout(siteW, siteD)).toEqual(city);
  });
});

describe('positionAt', () => {
  const path = {
    points: [
      [0, 0],
      [10, 0],
    ],
  } as const;
  const corner = {
    points: [
      [0, 0],
      [0, 10],
      [5, 10],
    ],
  } as const;

  it('moves along the path and wraps at the end', () => {
    expect(positionAt(path, 2.5)).toMatchObject({ x: 2.5, z: 0 });
    expect(positionAt(path, 12.5).x).toBeCloseTo(2.5);
    expect(positionAt(path, 0).x).toBe(0);
  });

  it('faces along the path', () => {
    expect(positionAt(path, 1).heading).toBeCloseTo(Math.PI / 2);
    expect(
      positionAt(
        {
          points: [
            [0, 10],
            [0, 0],
          ],
        },
        1,
      ).heading,
    ).toBeCloseTo(Math.PI);
  });

  it('turns at a corner and keeps going', () => {
    expect(pathLength(corner)).toBe(15);
    expect(positionAt(corner, 12)).toMatchObject({ x: 2, z: 10 });
    expect(positionAt(corner, 12).heading).toBeCloseTo(Math.PI / 2);
    expect(positionAt(corner, 4).heading).toBeCloseTo(0);
  });
});

it('starts and ends every route far from the site, so the wrap is never in view', () => {
  for (const p of [...city.walks, ...city.drives]) {
    for (const [x, z] of [p.points[0], p.points[p.points.length - 1]])
      expect(Math.hypot(x, z), `end at ${x}, ${z}`).toBeGreaterThan(80);
  }
});

describe('camera sway', () => {
  it('stays on the street side, within the tested angles', () => {
    for (let s = 0; s < 400; s += 5) {
      const a = swayAngle(s);
      expect(a).toBeGreaterThanOrEqual(SWAY.centre - SWAY.amplitude - 1e-9);
      expect(a).toBeLessThanOrEqual(SWAY.centre + SWAY.amplitude + 1e-9);
    }
    expect(swayAngle(0)).toBe(SWAY.centre);
  });
});
