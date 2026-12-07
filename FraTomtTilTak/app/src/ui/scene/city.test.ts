import { describe, expect, it } from 'vitest';
import { params } from '../../engine/data/params';
import { type Block, cameraAt, cityLayout, framing, pathLength, positionAt, SWAY, swayAngle } from './city';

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
        const f = framing(h, pw, pd);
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
