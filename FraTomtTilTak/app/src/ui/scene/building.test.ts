import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BUILDING, buildScene, isLit } from './building';
import type { Materials } from './materials';
import { sceneState } from './sceneState';

/** A stand-in for the texture cache: plain materials, so the scene builds without loading anything. */
const mats = { get: () => new THREE.MeshStandardMaterial(), owns: () => false } as unknown as Materials;

describe('lit rooms (story 2.12)', () => {
  const windows = Array.from({ length: 4 }, (_, side) =>
    Array.from({ length: 8 }, (_, floor) => Array.from({ length: 12 }, (_, bay) => isLit(side, floor, bay))),
  ).flat(2);

  it('lights about a third of the windows', () => {
    const share = windows.filter(Boolean).length / windows.length;
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.45);
  });

  it('keeps the same pattern every time, so rooms do not flicker when the concept changes', () => {
    expect(isLit(2, 3, 5)).toBe(isLit(2, 3, 5));
    const again = Array.from({ length: 4 }, (_, side) =>
      Array.from({ length: 8 }, (_, floor) => Array.from({ length: 12 }, (_, bay) => isLit(side, floor, bay))),
    ).flat(2);
    expect(again).toEqual(windows);
  });
});

describe('the outline (story 2.14)', () => {
  const facts = { floors: 7, system: 'steel', footprintM2: 329, plotM2: 548 } as const;
  const parts = (look: 'outline' | 'material', floors = 7) => {
    const group = buildScene(sceneState({ ...facts, floors, look }), mats);
    const building = group.getObjectByName(BUILDING)!;
    const all: THREE.Object3D[] = [];
    building.traverse(o => {
      if (o !== building) all.push(o);
    });
    return { group, building, all };
  };

  it('one slab per floor level and the edges of each floor, no facade, windows or roof', () => {
    const { all } = parts('outline');
    expect(all.filter(o => o instanceof THREE.LineSegments)).toHaveLength(7);
    expect(all.filter(o => o instanceof THREE.Mesh)).toHaveLength(8);
    expect(all.some(o => o instanceof THREE.InstancedMesh)).toBe(false);
  });

  it('over the limit: the red tint stays, and the limit line is outside the building group', () => {
    const { group, all } = parts('outline', 8);
    expect(all.filter(o => o instanceof THREE.Mesh)).toHaveLength(10);
    expect(group.children.some(o => o instanceof THREE.Line && o.name !== BUILDING)).toBe(true);
  });

  it('the material look keeps the facade and windows', () => {
    const { all } = parts('material');
    expect(all.some(o => o instanceof THREE.LineSegments)).toBe(false);
    expect(all.length).toBeGreaterThan(10);
  });
});
