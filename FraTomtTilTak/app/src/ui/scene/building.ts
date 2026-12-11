// The parametric building and its site for the 3D card (story 2.4). Everything is drawn from the
// SceneState: footprint, floors, plot and the height limit. Materials come from materials.ts; the
// facade differs per structural system, and punched windows are geometry, not texture.

import * as THREE from 'three';
import { params, type System } from '../../engine/data/params';
import { FACADE, type Materials, metricBox, metricPlane, SURFACE } from './materials';
import type { SceneState } from './sceneState';

/** Colours from DESIGN.md's on-frame status tokens (the 3D card is dark, story 2.11): warning-on-frame for the
 * limit line, bad-on-frame for floors over it. */
const WARNING = 0xe9b949;
const BAD = 0xff8a7a;

/** The whole site (S10) as a rectangle of the same aspect as the plots, metres. */
export function siteSize(): [number, number] {
  const width = Math.sqrt(params.S10.value * 1.7);
  return [width, params.S10.value / width];
}

/** Ground, street and neighbouring blocks: built once, they do not depend on the concept. */
export function createSurroundings(mats: Materials): THREE.Group {
  const group = new THREE.Group();
  const [siteW, siteD] = siteSize();
  const flat = (geometry: THREE.PlaneGeometry, material: THREE.Material, y: number, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  flat(metricPlane(600, 600, SURFACE.grass), mats.get(SURFACE.grass), 0);
  flat(metricPlane(600, 14, SURFACE.street), mats.get(SURFACE.street), 0.02, siteD / 2 + 10);
  // Neighbours beside and behind the site, out of the camera's line to the building.
  const blocks: [typeof SURFACE.brick | typeof SURFACE.glassBlock, number, number, number, number, number][] = [
    [SURFACE.brick, 26, 16, 22, -siteW / 2 - 28, -8],
    [SURFACE.glassBlock, 22, 18, 30, siteW / 2 + 34, -34],
    [SURFACE.brick, 40, 14, 18, -18, -siteD / 2 - 30],
    [SURFACE.glassBlock, 30, 16, 26, 32, -siteD / 2 - 34],
    [SURFACE.brick, 30, 14, 16, -siteW / 2 - 40, siteD / 2 + 30],
  ];
  for (const [tile, w, d, h, x, z] of blocks) {
    const facade = mats.get(tile);
    const roof = new THREE.MeshStandardMaterial({ color: 0x7b7d80, roughness: 0.9 });
    const block = new THREE.Mesh(metricBox(w, h, d, tile), [facade, facade, roof, roof, facade, facade]);
    block.position.set(x, h / 2, z);
    block.castShadow = block.receiveShadow = true;
    group.add(block);
  }
  return group;
}

/** How far a window pane's centre sits out from the wall, in metres: just in front of the 0.12 m frame. */
const PANE_Z = 0.15;

/** Punched windows per system: width, height and bay, in metres. Steel has none (curtain wall). */
const WINDOWS: Partial<Record<System, { w: number; h: number; bay: number }>> = {
  cast: { w: 1.7, h: 2.3, bay: 3.0 },
  precast: { w: 1.7, h: 2.0, bay: 3.0 },
  clt: { w: 1.9, h: 2.4, bay: 2.6 },
};

/**
 * Whether the room behind a window is lit (story 2.12): about a third are, in a fixed pattern per
 * side, floor and bay, so the same building always shows the same rooms lit.
 */
export function isLit(side: number, floor: number, bay: number, share = 1): boolean {
  const h = Math.sin(side * 127.1 + floor * 311.7 + bay * 74.7) * 43_758.5453;
  // Story 4.10: while the fit-out runs, `share` of those rooms are lit, the same ones every time.
  return h - Math.floor(h) < 0.32 * share;
}

/** A dashed rectangle at the height limit, red when the building breaks it. */
function limitLine(width: number, depth: number, y: number, over: boolean): THREE.Line {
  const pts = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ].map(([x, z]) => new THREE.Vector3((x * width) / 2, y, (z * depth) / 2));
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineDashedMaterial({ color: over ? BAD : WARNING, dashSize: 1.2, gapSize: 0.8 }),
  );
  line.computeLineDistances();
  return line;
}

/** The plot: gravel inside a white edge. */
function plot(mats: Materials, width: number, depth: number): THREE.Group {
  const group = new THREE.Group();
  const gravel = new THREE.Mesh(metricPlane(width, depth, SURFACE.plot), mats.get(SURFACE.plot));
  gravel.rotation.x = -Math.PI / 2;
  gravel.position.y = 0.03;
  gravel.receiveShadow = true;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, z]) => new THREE.Vector3((x * width) / 2, 0.06, (z * depth) / 2));
  group.add(
    gravel,
    new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(corners),
      new THREE.LineBasicMaterial({ color: 0xffffff }),
    ),
  );
  return group;
}

/** The name of the building's own group inside a scene group, so the view can wipe it (story 2.14). */
export const BUILDING = 'building';

/**
 * The building, plot and limit line for one state. The building itself sits in a child group named
 * BUILDING. The caller disposes the old group's geometry.
 */
export function buildScene(state: SceneState, mats: Materials): THREE.Group {
  const site = new THREE.Group();
  site.add(plot(mats, state.plotWidthM, state.plotDepthM));
  if (state.kind === 'empty') {
    site.add(limitLine(state.plotWidthM, state.plotDepthM, state.heightLimitM, false));
    return site;
  }
  const group = new THREE.Group();
  group.name = BUILDING;
  site.add(group);
  const { widthM: W, depthM: D, floors, floorHeightM: FH, system } = state;
  const height = floors * FH;
  if (state.look === 'outline') {
    addOutline(group, W, D, floors, FH);
    addOverLimit(group, state.floorsOverLimit, height, FH, W, D);
    site.add(limitLine(W + 2.4, D + 2.4, state.heightLimitM, state.floorsOverLimit > 0));
    return site;
  }
  // Story 4.10: in stage 2 the building is drawn as far as it has come; without progress it is finished.
  const progress = state.progress;
  const closed = progress ? progress.closed : floors;
  const skeleton = progress ? Math.max(progress.skeleton, closed) : floors;
  const lit = progress ? progress.lit : 1;
  if (progress) {
    addGround(group, progress.ground, W, D);
    addSkeleton(group, system, W, D, FH, closed, skeleton);
    if (skeleton < floors) addOutline(group, W, D, floors, FH, skeleton);
  }
  if (closed > 0) addEnvelope(group, mats, system, W, D, FH, closed, lit);
  if (closed === floors) addRoof(group, W, D, height);

  addOverLimit(group, state.floorsOverLimit, height, FH, W, D);
  site.add(limitLine(W + 2.4, D + 2.4, state.heightLimitM, state.floorsOverLimit > 0));
  return site;
}

/** Names of the parts of a building in progress, so tests and the view can find them (story 4.10). */
export const PART_NAMES = {
  pit: 'pit',
  foundation: 'foundation',
  skeletonFloor: 'skeleton-floor',
  facade: 'facade',
} as const;

/** The structure's colour per system: primed steel, grey concrete, light timber. */
const STRUCTURE: Record<System, number> = { steel: 0x7d5a4a, cast: 0xa8a39a, precast: 0xb6b1a8, clt: 0xc89b62 };

/** Story 4.10: the excavation (a dark pit with a heap of spoil) or the foundation and ground slab. */
function addGround(group: THREE.Group, ground: 'none' | 'pit' | 'foundation', W: number, D: number): void {
  if (ground === 'none') return;
  if (ground === 'pit') {
    const pit = new THREE.Mesh(
      new THREE.BoxGeometry(W + 4, 0.1, D + 4),
      new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 1 }),
    );
    pit.name = PART_NAMES.pit;
    pit.position.y = 0.06;
    pit.receiveShadow = true;
    const heap = new THREE.Mesh(
      new THREE.ConeGeometry(4, 3, 12),
      new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 }),
    );
    heap.position.set(W / 2 + 6, 1.5, -D / 4);
    heap.castShadow = heap.receiveShadow = true;
    group.add(pit, heap);
    return;
  }
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(W + 1, 0.5, D + 1),
    new THREE.MeshStandardMaterial({ color: 0x9d9990, roughness: 0.9 }),
  );
  slab.name = PART_NAMES.foundation;
  slab.position.y = 0.25;
  slab.castShadow = slab.receiveShadow = true;
  group.add(slab);
}

/**
 * Story 4.10: the bare load-bearing structure of floors `from`–`to` (from the bottom, 0-based): a slab,
 * columns on a grid of about 6 m, edge beams, and a stair and lift core. No facade, no windows.
 */
function addSkeleton(
  group: THREE.Group,
  system: System,
  W: number,
  D: number,
  FH: number,
  from: number,
  to: number,
): void {
  if (to <= from) return;
  const material = new THREE.MeshStandardMaterial({ color: STRUCTURE[system], roughness: 0.8 });
  const column = system === 'steel' ? 0.3 : 0.45;
  const nx = Math.max(2, Math.round(W / 6) + 1);
  const nz = Math.max(2, Math.round(D / 6) + 1);
  for (let f = from; f < to; f++) {
    const floor = new THREE.Group();
    floor.name = PART_NAMES.skeletonFloor;
    floor.position.y = f * FH;
    const at: THREE.Matrix4[] = [];
    for (let i = 0; i < nx; i++) {
      for (let k = 0; k < nz; k++) {
        const x = -W / 2 + (i * W) / (nx - 1);
        const z = -D / 2 + (k * D) / (nz - 1);
        at.push(new THREE.Matrix4().makeTranslation(x, FH / 2, z));
      }
    }
    const columns = new THREE.InstancedMesh(new THREE.BoxGeometry(column, FH, column), material, at.length);
    at.forEach((m, i) => {
      columns.setMatrixAt(i, m);
    });
    columns.castShadow = true;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, D), material);
    slab.position.y = FH - 0.15;
    slab.castShadow = slab.receiveShadow = true;
    const core = new THREE.Mesh(new THREE.BoxGeometry(W * 0.16, FH, D * 0.3), material);
    core.position.set(W * 0.12, FH / 2, 0);
    core.castShadow = true;
    floor.add(columns, slab, core);
    for (const [w, d, x, z] of [
      [W, 0.4, 0, D / 2],
      [W, 0.4, 0, -D / 2],
      [0.4, D, W / 2, 0],
      [0.4, D, -W / 2, 0],
    ]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), material);
      beam.position.set(x, FH - 0.55, z);
      floor.add(beam);
    }
    group.add(floor);
  }
}

/**
 * The facade, slab edges and punched windows of the bottom `floors` floors. `lit` is the share of the
 * lit rooms that are lit (story 4.10); 1 in stage 1.
 */
function addEnvelope(
  group: THREE.Group,
  mats: Materials,
  system: System,
  W: number,
  D: number,
  FH: number,
  floors: number,
  lit: number,
): void {
  const height = floors * FH;
  const facadeTile = FACADE[system];
  const facade = mats.get(facadeTile);
  const slabTile = SURFACE.roof;
  const slab = mats.get(slabTile);

  // The envelope as one tall box, so a facade texture runs continuously up the building.
  const walls = new THREE.Mesh(metricBox(W, height, D, facadeTile), [facade, facade, slab, slab, facade, facade]);
  walls.name = PART_NAMES.facade;
  walls.position.y = height / 2;
  walls.castShadow = walls.receiveShadow = true;
  group.add(walls);

  // Slab edges mark each floor; thin on a curtain wall, deeper on the others.
  const edge = system === 'steel' ? 0.12 : 0.25;
  for (let f = 1; f <= floors; f++) {
    const s = new THREE.Mesh(metricBox(W + 2 * edge, edge, D + 2 * edge, slabTile), slab);
    s.position.y = f * FH - edge / 2;
    s.castShadow = true;
    group.add(s);
  }

  // Punched windows: a dark frame with glass set into it, on all four sides of every floor.
  const win = WINDOWS[system];
  if (win) {
    const sides: [number, number, number, number][] = [
      [W, 0, 0, D / 2],
      [W, Math.PI, 0, -D / 2],
      [D, Math.PI / 2, W / 2, 0],
      [D, -Math.PI / 2, -W / 2, 0],
    ];
    // Each window: its frame, and its pane as dark glass or as a lit room (story 2.12).
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    const framesAt: THREE.Matrix4[] = [];
    const dark: THREE.Matrix4[] = [];
    const litAt: THREE.Matrix4[] = [];
    sides.forEach(([len, rot, x, z], side) => {
      const n = Math.floor(len / win.bay);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      for (let f = 0; f < floors; f++) {
        for (let k = 0; k < n; k++) {
          const along = -len / 2 + (k + 0.5) * (len / n);
          const local = new THREE.Vector3(along, f * FH + FH / 2, 0.06).applyQuaternion(q);
          framesAt.push(m.compose(new THREE.Vector3(x + local.x, local.y, z + local.z), q, one).clone());
          // The pane sits in front of the frame (frame 0–0.12 m, pane 0.13–0.17 m): a coplanar front face made
          // the two fight for the same pixels, so the windows flickered when the camera moved.
          const pane = new THREE.Vector3(along, f * FH + FH / 2, PANE_Z).applyQuaternion(q);
          (isLit(side, f, k, lit) ? litAt : dark).push(
            m.compose(new THREE.Vector3(x + pane.x, pane.y, z + pane.z), q, one).clone(),
          );
        }
      }
    });
    const instanced = (geometry: THREE.BufferGeometry, material: THREE.Material, at: THREE.Matrix4[]) => {
      const mesh = new THREE.InstancedMesh(geometry, material, at.length);
      at.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix);
      });
      return mesh;
    };
    const frames = instanced(
      new THREE.BoxGeometry(win.w + 0.14, win.h + 0.14, 0.12),
      new THREE.MeshStandardMaterial({ color: system === 'clt' ? 0x3b3f42 : 0x5c6166, metalness: 0.6, roughness: 0.4 }),
      framesAt,
    );
    const pane = new THREE.BoxGeometry(win.w, win.h, 0.04);
    const glass = instanced(
      pane,
      // Clear blue glass with a soft reflection: the mirror-like clearcoat glared at most angles.
      new THREE.MeshPhysicalMaterial({
        color: 0x4a7fae,
        metalness: 0,
        roughness: 0.18,
        envMapIntensity: 0.5,
      }),
      dark,
    );
    // A lit room: warm light behind the glass, still with the glass's reflection on top.
    const rooms = instanced(
      pane.clone(),
      new THREE.MeshPhysicalMaterial({
        color: 0x3d3529,
        emissive: 0xffc070,
        emissiveIntensity: 0.16,
        roughness: 0.25,
        envMapIntensity: 0.3,
      }),
      litAt,
    );
    frames.castShadow = true;
    group.add(frames, glass, rooms);
  }
}

/** The roof on a closed building: parapet and a plant room. */
function addRoof(group: THREE.Group, W: number, D: number, height: number): void {
  const parapet = new THREE.MeshStandardMaterial({ color: 0x5c6166, metalness: 0.5, roughness: 0.45 });
  for (const [w, d, x, z] of [
    [W, 0.25, 0, D / 2],
    [W, 0.25, 0, -D / 2],
    [0.25, D, W / 2, 0],
    [0.25, D, -W / 2, 0],
  ]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), parapet);
    p.position.set(x, height + 0.55, z);
    p.castShadow = true;
    group.add(p);
  }
  const plant = new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, 2, D * 0.35), parapet);
  plant.position.set(-W * 0.18, height + 1, 0);
  plant.castShadow = true;
  group.add(plant);
}

/** Floors over the limit in red. */
function addOverLimit(group: THREE.Group, over: number, height: number, FH: number, W: number, D: number): void {
  if (over <= 0) return;
  const overHeight = over * FH;
  const tint = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.6, overHeight, D + 0.6),
    new THREE.MeshStandardMaterial({ color: BAD, transparent: true, opacity: 0.45 }),
  );
  tint.position.y = height - overHeight / 2;
  group.add(tint);
}

/** The outline colour: the cream of DESIGN.md's text on the dark frame. */
const OUTLINE = 0xede6da;

/**
 * Story 2.14: the building before a system is chosen, one thin translucent slab and the edges of each
 * floor, with no facade, windows or material, so the floors and the height are what show. Story 4.10:
 * in stage 2 only the floors from `from` up, the ones not yet raised.
 */
function addOutline(group: THREE.Group, W: number, D: number, floors: number, FH: number, from = 0): void {
  const slabMaterial = new THREE.MeshStandardMaterial({
    color: OUTLINE,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const edgeMaterial = new THREE.LineBasicMaterial({ color: OUTLINE });
  const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(W, FH, D));
  for (let f = from; f <= floors; f++) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), slabMaterial);
    slab.position.y = f * FH + 0.06;
    group.add(slab);
  }
  for (let f = from; f < floors; f++) {
    const floor = new THREE.LineSegments(f === from ? edges : edges.clone(), edgeMaterial);
    floor.position.y = f * FH + FH / 2;
    group.add(floor);
  }
}

/** Frees the geometry and the per-state materials of a group from buildScene (shared textures stay). */
export function disposeScene(group: THREE.Group, mats: Materials): void {
  group.traverse(o => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Line) {
      o.geometry.dispose();
      for (const m of [o.material].flat()) if (!mats.owns(m)) m.dispose();
    }
  });
}
