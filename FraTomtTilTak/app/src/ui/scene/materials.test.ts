import { describe, expect, it } from 'vitest';
import { FACADE, metricBox, metricPlane } from './materials';

/** The largest U and V on one face of a box (four vertices from `face × 4`). */
function faceExtent(uv: { getX(i: number): number; getY(i: number): number }, face: number): [number, number] {
  const idx = [0, 1, 2, 3].map(i => face * 4 + i);
  // UVs are 32-bit floats: compare to 4 decimals.
  const r = (x: number) => Math.round(x * 1e4) / 1e4;
  return [r(Math.max(...idx.map(i => uv.getX(i)))), r(Math.max(...idx.map(i => uv.getY(i))))];
}

describe('UVs in metres (story 2.4)', () => {
  it('each box face runs over its own width and height in tiles, so a tile keeps its real size', () => {
    const tile = FACADE.precast; // 6 m × 6 m
    const g = metricBox(24, 28, 12, tile);
    const uv = g.getAttribute('uv');
    // +x / −x faces: depth × height; ±y: width × depth; ±z: width × height.
    expect(faceExtent(uv, 0)).toEqual([2, 4.6667]);
    expect(faceExtent(uv, 1)).toEqual([2, 4.6667]);
    expect(faceExtent(uv, 2)).toEqual([4, 2]);
    expect(faceExtent(uv, 4)).toEqual([4, 4.6667]);
  });

  it('a ground plane runs over its width and depth in tiles', () => {
    const g = metricPlane(40, 20, { folder: 'x', widthM: 4, heightM: 5 });
    const uv = g.getAttribute('uv');
    const us = Array.from({ length: uv.count }, (_, i) => uv.getX(i));
    const vs = Array.from({ length: uv.count }, (_, i) => uv.getY(i));
    expect([Math.max(...us), Math.max(...vs)]).toEqual([10, 4]);
  });
});
