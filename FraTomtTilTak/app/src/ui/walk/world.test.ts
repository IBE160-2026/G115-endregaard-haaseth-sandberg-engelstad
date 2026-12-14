// @vitest-environment jsdom
// The prototype's palette draws its signboard on a canvas, so the building builds in jsdom (no WebGL needed).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FACADE, type Materials, SURFACE } from '../scene/materials';
import { type SiteState, siteLayout } from './site';
import { buildSite, Palette } from './world';

/** A stand-in for the texture cache: one plain material per tile, so a test can see which tile a mesh uses. */
function stubMaterials() {
  const made = new Map<unknown, THREE.MeshStandardMaterial>();
  const get = (tile: unknown) => {
    if (!made.has(tile)) made.set(tile, new THREE.MeshStandardMaterial());
    return made.get(tile) as THREE.MeshStandardMaterial;
  };
  return { mats: { get, owns: () => false } as unknown as Materials, get };
}

const state = (over: Partial<SiteState>): SiteState => ({
  week: 10,
  part: 'ground',
  progress: 0.3,
  pitDepth: 0,
  foundation: false,
  frameFloors: 0,
  closedFloors: 0,
  lit: 0,
  roomFloors: 0,
  crane: false,
  excavator: false,
  ...over,
});

/** Every material used by a mesh in `group`. */
function materialsIn(group: THREE.Object3D): Set<THREE.Material> {
  const used = new Set<THREE.Material>();
  group.traverse(o => {
    if (o instanceof THREE.Mesh) for (const m of [o.material].flat()) used.add(m);
  });
  return used;
}

describe("buildSite's options for the game's walking mode (story 4.13)", () => {
  const l = siteLayout({ floors: 7, system: 'cast' });
  const pal = new Palette();

  it('draws the plot and the pit by default, and leaves both out with ground: false', () => {
    const digging = state({ pitDepth: 2 });
    const { mats, get } = stubMaterials();
    const own = buildSite(l, digging, mats, pal);
    expect(materialsIn(own).has(get(SURFACE.plot))).toBe(true);
    expect(materialsIn(own).has(pal.earth)).toBe(true);
    expect(buildSite(l, digging, mats, pal, { ground: false }).children).toHaveLength(0);
  });

  it('puts the chosen facade on the closed floors; the prototype keeps cast by default', () => {
    const closed = state({ part: 'interior', foundation: true, frameFloors: 7, closedFloors: 7 });
    const { mats, get } = stubMaterials();
    const steel = materialsIn(buildSite(l, closed, mats, pal, { ground: false, facade: FACADE.steel }));
    expect(steel.has(get(FACADE.steel))).toBe(true);
    expect(steel.has(get(FACADE.cast))).toBe(false);
    expect(materialsIn(buildSite(l, closed, mats, pal)).has(get(FACADE.cast))).toBe(true);
  });
});
