import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BUILDING, buildScene, isLit, PART_NAMES } from './building';
import type { Materials } from './materials';
import { type BuildProgress, sceneState } from './sceneState';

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

describe('window panes (R1 follow-up: flicker in the windows)', () => {
  it('every pane stands clear in front of its frame, so no two faces share a plane', () => {
    const facts = { floors: 5, system: 'cast', footprintM2: 329, plotM2: 548, look: 'material' } as const;
    const building = buildScene(sceneState(facts), mats).getObjectByName(BUILDING)!;
    const [frames, glass, rooms] = building.children.filter(
      o => o instanceof THREE.InstancedMesh,
    ) as THREE.InstancedMesh[];
    const front = (mesh: THREE.InstancedMesh) => {
      mesh.computeBoundingBox();
      return mesh.boundingBox!.max.z;
    };
    // The front side faces +z: its frames' front face, and the panes' front and back faces.
    const frameFront = front(frames);
    for (const pane of [glass, rooms]) {
      const depth = (pane.geometry as THREE.BoxGeometry).parameters.depth;
      expect(front(pane) - depth).toBeGreaterThan(frameFront);
    }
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

describe('the building in progress (story 4.10)', () => {
  const facts = { floors: 7, system: 'cast', footprintM2: 329, plotM2: 548 } as const;
  const progress = (p: Partial<BuildProgress>): BuildProgress => ({
    week: 0,
    step: 'permit',
    percent: 0,
    ground: 'none',
    skeleton: 0,
    closed: 0,
    lit: 0,
    event: null,
    ...p,
  });
  const drawn = (p: Partial<BuildProgress>) => {
    const building = buildScene(sceneState({ ...facts, progress: progress(p) }), mats).getObjectByName(BUILDING)!;
    const named = (name: string) => {
      const found: THREE.Object3D[] = [];
      building.traverse(o => {
        if (o.name === name) found.push(o);
      });
      return found;
    };
    const facade = named(PART_NAMES.facade)[0] as THREE.Mesh | undefined;
    facade?.geometry.computeBoundingBox();
    return {
      outlineFloors: building.children.filter(o => o instanceof THREE.LineSegments).length,
      skeletonFloors: named(PART_NAMES.skeletonFloor).length,
      facadeHeight: facade ? facade.geometry.boundingBox!.max.y - facade.geometry.boundingBox!.min.y : 0,
      pit: named(PART_NAMES.pit).length,
      foundation: named(PART_NAMES.foundation).length,
      windows: building.children.filter(o => o instanceof THREE.InstancedMesh).length,
    };
  };

  it('week 0: only the outline of all 7 floors, nothing built', () => {
    expect(drawn({})).toEqual({
      outlineFloors: 7,
      skeletonFloors: 0,
      facadeHeight: 0,
      pit: 0,
      foundation: 0,
      windows: 0,
    });
  });

  it('groundworks: the pit, then the foundation, under the outline', () => {
    expect(drawn({ step: 'ground', ground: 'pit' })).toMatchObject({ pit: 1, foundation: 0, outlineFloors: 7 });
    expect(drawn({ step: 'ground', ground: 'foundation' })).toMatchObject({ pit: 0, foundation: 1 });
  });

  it('frame: 5 skeleton floors and 2 in outline, with no facade or windows', () => {
    expect(drawn({ step: 'frame', ground: 'foundation', skeleton: 5 })).toMatchObject({
      outlineFloors: 2,
      skeletonFloors: 5,
      facadeHeight: 0,
      windows: 0,
    });
  });

  it('envelope: the facade closes 3 floors (12 m) from the bottom, the skeleton stands above', () => {
    expect(drawn({ step: 'envelope', ground: 'foundation', skeleton: 7, closed: 3 })).toMatchObject({
      outlineFloors: 0,
      skeletonFloors: 4,
      facadeHeight: 12,
    });
  });

  it('fit-out: the whole facade, and the lit rooms grow with the share', () => {
    const whole = drawn({ step: 'interior', ground: 'foundation', skeleton: 7, closed: 7, lit: 0.5 });
    expect([whole.skeletonFloors, whole.facadeHeight]).toEqual([0, 28]);
    const lit = (share: number) => {
      const building = buildScene(
        sceneState({ ...facts, progress: progress({ step: 'interior', skeleton: 7, closed: 7, lit: share }) }),
        mats,
      ).getObjectByName(BUILDING)!;
      return (building.children.filter(o => o instanceof THREE.InstancedMesh) as THREE.InstancedMesh[])[2].count;
    };
    expect(lit(0)).toBe(0);
    expect(lit(0.5)).toBeGreaterThan(0);
    expect(lit(0.5)).toBeLessThan(lit(1));
  });

  it('without progress (stage 1) the building is finished, as before', () => {
    const building = buildScene(sceneState(facts), mats).getObjectByName(BUILDING)!;
    expect(building.getObjectByName(PART_NAMES.skeletonFloor)).toBeUndefined();
    expect(building.getObjectByName(PART_NAMES.facade)).toBeDefined();
  });
});

describe('the limit and the windows (deferred from story 2.4, done in 4.11)', () => {
  const facts = { floors: 8, system: 'cast', footprintM2: 288, plotM2: 479 } as const;
  const limitLines = (floors: number) =>
    buildScene(sceneState({ ...facts, floors }), mats).children.filter(
      (o): o is THREE.Line => o instanceof THREE.Line && !(o instanceof THREE.LineLoop),
    );

  it('8 floors cast: one red tint over the floor above the 28 m limit, one floor high', () => {
    const building = buildScene(sceneState(facts), mats).getObjectByName(BUILDING)!;
    const tints = building.children.filter(
      (o): o is THREE.Mesh =>
        o instanceof THREE.Mesh &&
        (o.material as THREE.MeshStandardMaterial).transparent &&
        (o.material as THREE.MeshStandardMaterial).color?.getHex() === 0xff8a7a,
    );
    expect(tints).toHaveLength(1);
    tints[0].geometry.computeBoundingBox();
    const box = tints[0].geometry.boundingBox!;
    expect(box.max.y - box.min.y).toBeCloseTo(4, 6);
    expect(tints[0].position.y).toBeCloseTo(32 - 2, 6);
  });

  it('the limit line is the warning colour within the limit and the bad colour over it', () => {
    const colour = (floors: number) => (limitLines(floors)[0].material as THREE.LineDashedMaterial).color.getHex();
    expect(colour(7)).toBe(0xe9b949);
    expect(colour(8)).toBe(0xff8a7a);
  });

  it('punched windows: one per bay on every side and floor (cast 3.0 m bays), none on a steel curtain wall', () => {
    const state = sceneState({ ...facts, floors: 7 });
    if (state.kind !== 'building') throw new Error('expected a building');
    const perFloor = 2 * Math.floor(state.widthM / 3.0) + 2 * Math.floor(state.depthM / 3.0);
    const building = buildScene(state, mats).getObjectByName(BUILDING)!;
    const [frames] = building.children.filter((o): o is THREE.InstancedMesh => o instanceof THREE.InstancedMesh);
    expect(frames.count).toBe(perFloor * 7);
    const steel = buildScene(sceneState({ ...facts, floors: 7, system: 'steel' }), mats).getObjectByName(BUILDING)!;
    expect(steel.children.some(o => o instanceof THREE.InstancedMesh)).toBe(false);
  });
});
