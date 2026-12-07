// The walk-around prototype's 3D world (story 4.12): the plot and its neighbours, the fence, the site hut
// with its meeting room, and the building as it stands in a SiteState (pit, foundation, skeleton with
// stairs, rails, facade, lit rooms). Plus the crane, the excavator and the people, which move every frame.
// Every solid thing here matches a box in site.ts's `obstacles`, so what you see is what stops you.

import * as THREE from 'three';
import { FACADE, type Materials, metricBox, metricPlane, SURFACE } from '../scene/materials';
import { GROUND_SLAB, type Layout, type Rect, type SiteState, slabs, stairwell, type Timeline } from './site';

/** The prototype's own colours; one instance per world, disposed with it. */
export class Palette {
  readonly earth = new THREE.MeshStandardMaterial({ color: 0x6b5236, roughness: 1 });
  readonly earthWall = new THREE.MeshStandardMaterial({ color: 0x584330, roughness: 1, side: THREE.DoubleSide });
  readonly fresh = new THREE.MeshStandardMaterial({ color: 0xb9b5ab, roughness: 0.85 });
  readonly rail = new THREE.MeshStandardMaterial({ color: 0xe9b949, roughness: 0.6 });
  readonly red = new THREE.MeshStandardMaterial({ color: 0xc8372d, roughness: 0.7 });
  readonly white = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.7 });
  readonly fence = new THREE.MeshStandardMaterial({
    color: 0xa9b0b5,
    roughness: 0.5,
    metalness: 0.6,
    transparent: true,
    opacity: 0.45,
  });
  readonly post = new THREE.MeshStandardMaterial({ color: 0x7d8489, roughness: 0.5, metalness: 0.5 });
  readonly container = new THREE.MeshStandardMaterial({ color: 0x2f5d8a, roughness: 0.6, metalness: 0.2 });
  readonly inner = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.9 });
  readonly floor = new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 0.9 });
  readonly wood = new THREE.MeshStandardMaterial({ color: 0xa47b4f, roughness: 0.7 });
  readonly glass = new THREE.MeshPhysicalMaterial({ color: 0x223040, roughness: 0.05, metalness: 0.1, clearcoat: 1 });
  readonly room = new THREE.MeshStandardMaterial({ color: 0x3d3529, emissive: 0xffc070, emissiveIntensity: 0.9 });
  readonly frame = new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.4, metalness: 0.6 });
  readonly crane = new THREE.MeshStandardMaterial({ color: 0xf2b632, roughness: 0.5, metalness: 0.3 });
  readonly machine = new THREE.MeshStandardMaterial({ color: 0xf2b632, roughness: 0.5 });
  readonly dark = new THREE.MeshStandardMaterial({ color: 0x2b2b2a, roughness: 0.8 });
  readonly cable = new THREE.LineBasicMaterial({ color: 0x222222 });
  // People.
  readonly skin = new THREE.MeshStandardMaterial({ color: 0xe0b48a, roughness: 0.8 });
  readonly vest = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.7 });
  readonly stripe = new THREE.MeshStandardMaterial({
    color: 0xe8edf2,
    roughness: 0.3,
    metalness: 0.4,
    emissive: 0x404850,
  });
  readonly pants = new THREE.MeshStandardMaterial({ color: 0x2f3a4a, roughness: 0.8 });
  readonly hatYellow = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.4 });
  readonly hatWhite = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.4 });
  readonly coat = new THREE.MeshStandardMaterial({ color: 0x2f3f5c, roughness: 0.8 });
  readonly board: THREE.CanvasTexture;
  readonly boardMaterial: THREE.MeshStandardMaterial;
  readonly boardCanvas: HTMLCanvasElement;

  constructor() {
    this.boardCanvas = document.createElement('canvas');
    this.boardCanvas.width = 1024;
    this.boardCanvas.height = 512;
    this.board = new THREE.CanvasTexture(this.boardCanvas);
    this.board.colorSpace = THREE.SRGBColorSpace;
    this.boardMaterial = new THREE.MeshStandardMaterial({
      map: this.board,
      roughness: 0.4,
      emissive: 0xffffff,
      emissiveMap: this.board,
      emissiveIntensity: 0.35,
    });
  }

  dispose(): void {
    for (const value of Object.values(this)) if (value instanceof THREE.Material) value.dispose();
    this.board.dispose();
  }
}

// ── Small helpers ───────────────────────────────────────────────────────────────────────────────────

const BOX = new THREE.BoxGeometry(1, 1, 1);

/** A box from x0..x1, y0..y1, z0..z1 (a scaled shared unit box). */
function block(
  m: THREE.Material,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  shadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(BOX, m);
  mesh.scale.set(Math.max(0.001, x1 - x0), Math.max(0.001, y1 - y0), Math.max(0.001, z1 - z0));
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

/** A box over a rect between y0 and y1. */
const over = (m: THREE.Material, r: Rect, y0: number, y1: number, shadow = true) =>
  block(m, r.x0, r.x1, y0, y1, r.z0, r.z1, shadow);

/** A textured flat patch over a rect at y. */
function patch(mats: Materials, tile: Parameters<Materials['get']>[0], r: Rect, y: number): THREE.Mesh {
  const mesh = new THREE.Mesh(metricPlane(r.x1 - r.x0, r.z1 - r.z0, tile), mats.get(tile));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2);
  mesh.receiveShadow = true;
  return mesh;
}

/** Frees the geometry of a group (materials are shared: the palette's and the Materials cache's). */
export function disposeGeometry(group: THREE.Object3D): void {
  group.traverse(o => {
    if ((o instanceof THREE.Mesh || o instanceof THREE.Line) && o.geometry !== BOX) o.geometry.dispose();
  });
}

/** A rail along a line from (x0, z0) to (x1, z1) at height y: posts every 2.4 m, a top and a mid rail. */
function railLine(
  group: THREE.Group,
  m: THREE.Material,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
): void {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 2.4));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const z = z0 + ((z1 - z0) * i) / n;
    group.add(block(m, x - 0.04, x + 0.04, y, y + 1.1, z - 0.04, z + 0.04, false));
  }
  for (const h of [0.55, 1.1]) {
    const rail = block(m, -len / 2, len / 2, -0.03, 0.03, -0.03, 0.03, false);
    rail.position.set((x0 + x1) / 2, y + h, (z0 + z1) / 2);
    rail.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    group.add(rail);
  }
}

// ── The static world: neighbours, plot edge, fence, hut ─────────────────────────────────────────────

export interface StaticWorld {
  readonly group: THREE.Group;
  /** The whiteboard in the hut, redrawn by `drawBoard`. */
  readonly board: THREE.Mesh;
}

export function buildStatic(l: Layout, mats: Materials, pal: Palette): StaticWorld {
  const group = new THREE.Group();
  const p = l.plot;
  // Grass around the plot (not under it: the excavation has to be open), the street in front.
  const far = 300;
  group.add(
    patch(mats, SURFACE.grass, { x0: -far, x1: far, z0: -far, z1: p.z0 }, 0),
    patch(mats, SURFACE.grass, { x0: -far, x1: far, z0: p.z1 + 18, z1: far }, 0),
    patch(mats, SURFACE.grass, { x0: -far, x1: p.x0, z0: p.z0, z1: p.z1 + 18 }, 0),
    patch(mats, SURFACE.grass, { x0: p.x1, x1: far, z0: p.z0, z1: p.z1 + 18 }, 0),
    patch(mats, SURFACE.street, { x0: p.x0 - 4, x1: p.x1 + 4, z0: p.z1 + 3, z1: p.z1 + 17 }, 0.02),
    patch(mats, SURFACE.pavement, { x0: p.x0 - 4, x1: p.x1 + 4, z0: p.z1, z1: p.z1 + 3 }, 0.04),
  );
  // Neighbouring blocks, as on the 3D card.
  const blocks: [typeof SURFACE.brick | typeof SURFACE.glassBlock, number, number, number, number, number][] = [
    [SURFACE.brick, 24, 16, 22, p.x0 - 18, -4],
    [SURFACE.glassBlock, 22, 18, 30, p.x1 + 18, -8],
    [SURFACE.brick, 40, 14, 18, -14, p.z0 - 12],
    [SURFACE.glassBlock, 30, 16, 26, 24, p.z0 - 14],
    [SURFACE.brick, 34, 14, 16, -10, p.z1 + 32],
    [SURFACE.glassBlock, 28, 16, 24, 26, p.z1 + 32],
  ];
  const roof = new THREE.MeshStandardMaterial({ color: 0x7b7d80, roughness: 0.9 });
  for (const [tile, w, d, h, x, z] of blocks) {
    const facade = mats.get(tile);
    const mesh = new THREE.Mesh(metricBox(w, h, d, tile), [facade, facade, roof, roof, facade, facade]);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  // The construction fence: mesh panels on posts, with the gate standing open.
  const fenceSide = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 3.5));
    for (let i = 0; i < n; i++) {
      const a = i / n;
      const b = (i + 1) / n;
      const panel = block(
        pal.fence,
        -((b - a) * len) / 2 + 0.05,
        ((b - a) * len) / 2 - 0.05,
        0.1,
        2.1,
        -0.02,
        0.02,
        false,
      );
      panel.position.set(x0 + (x1 - x0) * ((a + b) / 2), 1.1, z0 + (z1 - z0) * ((a + b) / 2));
      panel.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      group.add(panel);
      const px = x0 + (x1 - x0) * a;
      const pz = z0 + (z1 - z0) * a;
      group.add(block(pal.post, px - 0.04, px + 0.04, 0, 2.2, pz - 0.04, pz + 0.04, false));
      group.add(block(pal.dark, px - 0.3, px + 0.3, 0, 0.14, pz - 0.15, pz + 0.15, false));
    }
  };
  const g = l.gate;
  fenceSide(p.x0, p.z0, p.x1, p.z0);
  fenceSide(p.x0, p.z0, p.x0, p.z1);
  fenceSide(p.x1, p.z0, p.x1, p.z1);
  fenceSide(p.x0, p.z1, g.x - g.width / 2, p.z1);
  fenceSide(g.x + g.width / 2, p.z1, p.x1, p.z1);
  // The open gate leaves, swung inwards on their hinges.
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(g.x + (side * g.width) / 2, 0, p.z1);
    hinge.add(block(pal.fence, side < 0 ? 0 : -g.width / 2, side < 0 ? g.width / 2 : 0, 0.1, 2.1, -0.02, 0.02, false));
    hinge.rotation.y = side < 0 ? 1.1 : -1.1;
    group.add(hinge);
  }
  const board = buildHut(group, l, pal);
  return { group, board };
}

/** The site hut: blue containers with a meeting room inside, a door towards the building, and windows. */
function buildHut(group: THREE.Group, l: Layout, pal: Palette): THREE.Mesh {
  const h = l.hut;
  const t = 0.15;
  const H = h.height;
  // Walls as in `obstacles`, blue outside and light inside (two thin layers).
  const wall = (x0: number, x1: number, z0: number, z1: number) => {
    group.add(block(pal.container, x0, x1, 0, H, z0, z1));
  };
  wall(h.x0, h.x1, h.z0 - t, h.z0);
  wall(h.x0, h.x1, h.z1, h.z1 + t);
  wall(h.x0 - t, h.x0, h.z0, h.z1);
  wall(h.x1, h.x1 + t, h.z0, h.doorZ - 0.6);
  wall(h.x1, h.x1 + t, h.doorZ + 0.6, h.z1);
  group.add(block(pal.container, h.x1, h.x1 + t, 2.1, H, h.doorZ - 0.6, h.doorZ + 0.6));
  // Light inner lining, floor and ceiling.
  group.add(block(pal.inner, h.x0, h.x0 + 0.02, 0, H, h.z0, h.z1, false));
  group.add(block(pal.inner, h.x0, h.x1, 0, H, h.z0, h.z0 + 0.02, false));
  group.add(block(pal.inner, h.x0, h.x1, 0, H, h.z1 - 0.02, h.z1, false));
  group.add(block(pal.inner, h.x1 - 0.02, h.x1, 0, H, h.z0, h.doorZ - 0.6, false));
  group.add(block(pal.inner, h.x1 - 0.02, h.x1, 0, H, h.doorZ + 0.6, h.z1, false));
  group.add(block(pal.inner, h.x1 - 0.02, h.x1, 2.1, H, h.doorZ - 0.6, h.doorZ + 0.6, false));
  group.add(block(pal.inner, h.x0, h.x1, H - 0.02, H, h.z0, h.z1, false));
  group.add(block(pal.floor, h.x0, h.x1, 0, 0.03, h.z0, h.z1, false));
  group.add(block(pal.container, h.x0 - 0.3, h.x1 + 0.3, H, H + 0.25, h.z0 - 0.3, h.z1 + 0.3));
  // Container seams outside, every 3 m along the long side.
  for (let z = h.z0 + 3; z < h.z1; z += 3)
    if (Math.abs(z - h.doorZ) > 1)
      group.add(block(pal.dark, h.x1 + t, h.x1 + t + 0.03, 0, H, z - 0.03, z + 0.03, false));
  // Windows in the +x wall beside the door.
  for (const z of [h.z0 + 2, h.z0 + 5.5])
    group.add(block(pal.glass, h.x1 + t, h.x1 + t + 0.02, 1.1, 2.1, z - 0.8, z + 0.8, false));
  // The meeting table, chairs and the whiteboard on the −x wall.
  const mid = (h.z0 + h.z1) / 2 - 2;
  group.add(block(pal.wood, h.x0 + 1.1, h.x1 - 1.1, 0.74, 0.8, mid - 1.6, mid + 1.6));
  for (const [x0, x1] of [
    [h.x0 + 1.2, h.x0 + 1.3],
    [h.x1 - 1.3, h.x1 - 1.2],
  ]) {
    for (const z of [mid - 1.5, mid + 1.5]) group.add(block(pal.dark, x0, x1, 0, 0.74, z - 0.05, z + 0.05, false));
  }
  for (const z of [mid - 1.1, mid, mid + 1.1]) {
    for (const x of [h.x0 + 0.65, h.x1 - 0.65]) {
      group.add(block(pal.dark, x - 0.22, x + 0.22, 0.42, 0.48, z - 0.22, z + 0.22, false));
      group.add(block(pal.dark, x - 0.03, x + 0.03, 0, 0.42, z - 0.03, z + 0.03, false));
    }
  }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), pal.boardMaterial);
  board.position.set(h.x0 + 0.07, 1.6, h.doorZ);
  board.rotation.y = Math.PI / 2;
  group.add(board);
  group.add(block(pal.frame, h.x0 + 0.02, h.x0 + 0.05, 0.92, 2.28, h.doorZ - 1.35, h.doorZ + 1.35, false));
  // A ceiling lamp, so the room reads as inside.
  const lamp = new THREE.PointLight(0xfff1dc, 6, 12, 1.5);
  lamp.position.set((h.x0 + h.x1) / 2, H - 0.3, (h.z0 + h.z1) / 2);
  group.add(lamp);
  return board;
}

/** The whiteboard: the schedule as bars, the week as a line, with the given texts. */
export function drawBoard(
  pal: Palette,
  t: Timeline,
  week: number,
  title: string,
  names: (part: Timeline['phases'][number]['part']) => string,
): void {
  const c = pal.boardCanvas.getContext('2d');
  if (!c) return;
  const W = pal.boardCanvas.width;
  const H = pal.boardCanvas.height;
  c.fillStyle = '#f7f6f1';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#1d2433';
  c.font = '600 44px Inter, system-ui, sans-serif';
  c.fillText(title, 40, 70);
  const x0 = 360;
  const x1 = W - 40;
  const scale = (w: number) => x0 + ((w - t.start) / (t.end - t.start)) * (x1 - x0);
  t.phases.forEach((p, i) => {
    const y = 120 + i * 70;
    c.fillStyle = '#3d3830';
    c.font = '32px Inter, system-ui, sans-serif';
    c.fillText(names(p.part), 40, y + 36);
    c.fillStyle = week >= p.to ? '#8a6a2f' : '#c8a96a';
    c.fillRect(scale(p.from), y + 8, scale(p.to) - scale(p.from), 36);
  });
  const x = scale(Math.min(Math.max(week, t.start), t.end));
  c.strokeStyle = '#b3261a';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(x, 100);
  c.lineTo(x, H - 20);
  c.stroke();
  pal.board.needsUpdate = true;
}

// ── The building as it stands ───────────────────────────────────────────────────────────────────────

/** Changes in this key are what makes the building group worth rebuilding. */
export function siteKey(s: SiteState): string {
  return [
    s.pitDepth.toFixed(1),
    s.foundation,
    Math.floor(s.frameFloors * 6),
    s.closedFloors,
    Math.round(s.lit * 12),
  ].join('|');
}

export function buildSite(l: Layout, s: SiteState, mats: Materials, pal: Palette): THREE.Group {
  const group = new THREE.Group();
  const p = l.plot;
  const pit = l.pit;
  // The plot's gravel; with a hole while the excavation is open.
  if (s.pitDepth > 0) {
    const d = s.pitDepth;
    group.add(
      patch(mats, SURFACE.plot, { x0: p.x0, x1: p.x1, z0: p.z0, z1: pit.z0 }, 0.03),
      patch(mats, SURFACE.plot, { x0: p.x0, x1: p.x1, z0: pit.z1, z1: p.z1 }, 0.03),
      patch(mats, SURFACE.plot, { x0: p.x0, x1: pit.x0, z0: pit.z0, z1: pit.z1 }, 0.03),
      patch(mats, SURFACE.plot, { x0: pit.x1, x1: p.x1, z0: pit.z0, z1: pit.z1 }, 0.03),
    );
    group.add(over(pal.earth, pit, -d - 0.2, -d, false));
    const wall = (x0: number, x1: number, z0: number, z1: number) =>
      group.add(block(pal.earthWall, x0, x1, -d, 0.03, z0, z1, false));
    wall(pit.x0 - 0.05, pit.x0, pit.z0, pit.z1);
    wall(pit.x1, pit.x1 + 0.05, pit.z0, pit.z1);
    wall(pit.x0, pit.x1, pit.z0 - 0.05, pit.z0);
    wall(pit.x0, pit.x1, pit.z1, pit.z1 + 0.05);
    // The barrier: red and white boards on posts, 0.6 m back from the edge.
    const m = 0.6;
    const r = { x0: pit.x0 - m, x1: pit.x1 + m, z0: pit.z0 - m, z1: pit.z1 + m };
    const barrier = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.max(1, Math.round(len / 2));
      for (let i = 0; i < n; i++) {
        const cx = x0 + ((x1 - x0) * (i + 0.5)) / n;
        const cz = z0 + ((z1 - z0) * (i + 0.5)) / n;
        const along = len / n - 0.1;
        for (const [y, mat] of [
          [1.0, i % 2 ? pal.red : pal.white],
          [0.55, i % 2 ? pal.white : pal.red],
        ] as const) {
          const board = block(mat, -along / 2, along / 2, -0.07, 0.07, -0.015, 0.015, false);
          board.position.set(cx, y, cz);
          board.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
          group.add(board);
        }
        const px = x0 + ((x1 - x0) * i) / n;
        const pz = z0 + ((z1 - z0) * i) / n;
        group.add(block(pal.white, px - 0.04, px + 0.04, 0, 1.1, pz - 0.04, pz + 0.04, false));
      }
    };
    barrier(r.x0, r.z0, r.x1, r.z0);
    barrier(r.x0, r.z1, r.x1, r.z1);
    barrier(r.x0, r.z0, r.x0, r.z1);
    barrier(r.x1, r.z0, r.x1, r.z1);
  } else group.add(patch(mats, SURFACE.plot, p, 0.03));
  if (!s.foundation) return group;

  const b = l.building;
  const fh = l.fh;
  const concrete = mats.get(SURFACE.roof);
  const n = slabs(s);
  const well = stairwell(l);
  // The ground slab and its edge.
  group.add(over(concrete, b, 0, GROUND_SLAB));
  // Columns of every floor that has started; the top one grows with the floor.
  const reach = Math.ceil(s.frameFloors - 1e-9);
  for (let k = 0; k < Math.min(reach, l.floors); k++) {
    const y0 = k === 0 ? GROUND_SLAB : k * fh;
    const grown = Math.min(1, s.frameFloors - k);
    const top = y0 + (fh - (k === 0 ? GROUND_SLAB : 0) - 0.3) * grown;
    for (const [x, z] of l.columns) group.add(block(pal.fresh, x - 0.2, x + 0.2, y0, top, z - 0.2, z + 0.2));
  }
  // Slabs with the stairwell hole, the lift shaft and the stairs, floor by floor.
  const s2 = l.stair;
  for (let k = 0; k < n; k++) {
    const y0 = k === 0 ? GROUND_SLAB : k * fh;
    const top = (k + 1) * fh;
    const mid = (y0 + top) / 2;
    const slab = (r: Rect) => group.add(over(concrete, r, top - 0.3, top));
    slab({ x0: b.x0, x1: b.x1, z0: b.z0, z1: well.z0 });
    slab({ x0: b.x0, x1: b.x1, z0: well.z1, z1: b.z1 });
    slab({ x0: b.x0, x1: well.x0, z0: well.z0, z1: well.z1 });
    slab({ x0: well.x1, x1: b.x1, z0: well.z0, z1: well.z1 });
    group.add(over(pal.fresh, l.lift, y0, top));
    // Flight A rises along +x, flight B back along −x; steps of about 17 cm.
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const xa = s2.x + (i * s2.run) / steps;
      group.add(
        block(concrete, xa, xa + s2.run / steps, y0, y0 + ((i + 1) * (mid - y0)) / steps, s2.z, s2.z + s2.lane, false),
      );
      const xb = s2.x + s2.run - ((i + 1) * s2.run) / steps;
      group.add(
        block(
          concrete,
          xb,
          xb + s2.run / steps,
          mid,
          mid + ((i + 1) * (top - mid)) / steps,
          s2.z + s2.lane + 0.2,
          s2.z + 2 * s2.lane + 0.2,
          false,
        ),
      );
    }
    group.add(block(concrete, s2.x + s2.run, well.x1, mid - 0.25, mid, s2.z, well.z1, false));
    group.add(block(pal.fresh, s2.x, s2.x + s2.run, y0, top, s2.z + s2.lane, s2.z + s2.lane + 0.2));
  }
  if (n > 0) {
    // The stairwell's long walls (as in `obstacles`), and the rail at the top flight's open end.
    group.add(block(pal.fresh, s2.x, well.x1, 0, n * fh + 1.1, s2.z - 0.2, s2.z));
    group.add(block(pal.fresh, s2.x, well.x1, 0, n * fh + 1.1, well.z1, well.z1 + 0.2));
    const rails = new THREE.Group();
    railLine(rails, pal.rail, s2.x - 0.1, s2.z, s2.x - 0.1, s2.z + s2.lane, n * fh);
    group.add(rails);
  }
  // Each slab above the ground: the facade when closed, otherwise edge rails; the roof always has rails.
  const t = 0.15;
  const facade = mats.get(FACADE.cast);
  const cx = (b.x0 + b.x1) / 2;
  const door = l.doorWidth / 2;
  for (let k = 0; k <= n; k++) {
    const y0 = k === 0 ? GROUND_SLAB : k * fh;
    const closed = k < s.closedFloors && k < l.floors;
    if (closed) {
      const y1 = (k + 1) * fh;
      const panel = (x0: number, x1: number, z0: number, z1: number) => {
        const mesh = new THREE.Mesh(metricBox(x1 - x0, y1 - y0, z1 - z0, FACADE.cast), facade);
        mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      };
      panel(b.x0 - t, b.x1 + t, b.z0 - t, b.z0);
      panel(b.x0 - t, b.x0, b.z0, b.z1);
      panel(b.x1, b.x1 + t, b.z0, b.z1);
      if (k === 0) {
        panel(b.x0 - t, cx - door, b.z1, b.z1 + t);
        panel(cx + door, b.x1 + t, b.z1, b.z1 + t);
        group.add(block(pal.frame, cx - door, cx + door, 2.4, y1, b.z1, b.z1 + t));
      } else panel(b.x0 - t, b.x1 + t, b.z1, b.z1 + t);
      windows(group, l, pal, k, s.lit);
    } else if (k > 0) {
      const rails = new THREE.Group();
      railLine(rails, pal.rail, b.x0, b.z0, b.x1, b.z0, y0);
      railLine(rails, pal.rail, b.x1, b.z0, b.x1, b.z1, y0);
      railLine(rails, pal.rail, b.x1, b.z1, b.x0, b.z1, y0);
      railLine(rails, pal.rail, b.x0, b.z1, b.x0, b.z0, y0);
      group.add(rails);
    }
  }
  return group;
}

/** A fixed 0–1 rank per window, so rooms light up in the same order every time (as isLit on the 3D card). */
const rank = (side: number, floor: number, bay: number) => {
  const h = Math.sin(side * 127.1 + floor * 311.7 + bay * 74.7) * 43_758.5453;
  return h - Math.floor(h);
};

/** Punched windows on all four sides of one closed floor; a share `lit` of the rooms are lit. */
function windows(group: THREE.Group, l: Layout, pal: Palette, floor: number, lit: number): void {
  const b = l.building;
  const t = 0.16;
  const y = floor * l.fh + l.fh / 2;
  const cx = (b.x0 + b.x1) / 2;
  const sides: [number, number, number, boolean][] = [
    [b.x0, b.x1, b.z1 + t, false],
    [b.x0, b.x1, b.z0 - t, false],
    [b.z0, b.z1, b.x1 + t, true],
    [b.z0, b.z1, b.x0 - t, true],
  ];
  sides.forEach(([a0, a1, at, alongZ], side) => {
    const n = Math.floor((a1 - a0) / 3);
    for (let i = 0; i < n; i++) {
      const c = a0 + ((i + 0.5) * (a1 - a0)) / n;
      if (floor === 0 && side === 0 && Math.abs(c - cx) < 2.2) continue; // the front door
      const pane = rank(side, floor, i) < lit ? pal.room : pal.glass;
      if (alongZ) group.add(block(pane, at - 0.02, at + 0.02, y - 1.15, y + 1.15, c - 0.85, c + 0.85, false));
      else group.add(block(pane, c - 0.85, c + 0.85, y - 1.15, y + 1.15, at - 0.02, at + 0.02, false));
    }
  });
}

// ── Things that move ────────────────────────────────────────────────────────────────────────────────

export interface Crane {
  readonly group: THREE.Group;
  update(dt: number): void;
}

/** A tower crane: lattice-ish mast, jib and counter-jib, a cab and a hook that swings over the building. */
export function createCrane(l: Layout, pal: Palette): Crane {
  const c = l.crane;
  const group = new THREE.Group();
  group.position.set(c.x, 0, c.z);
  group.add(block(pal.dark, -1.5, 1.5, 0, 0.6, -1.5, 1.5));
  for (const [x, z] of [
    [-0.8, -0.8],
    [0.8, -0.8],
    [0.8, 0.8],
    [-0.8, 0.8],
  ])
    group.add(block(pal.crane, x - 0.1, x + 0.1, 0.6, c.height, z - 0.1, z + 0.1));
  for (let y = 2; y < c.height; y += 2.5) {
    group.add(block(pal.crane, -0.8, 0.8, y, y + 0.08, -0.85, -0.75, false));
    group.add(block(pal.crane, -0.8, 0.8, y, y + 0.08, 0.75, 0.85, false));
    group.add(block(pal.crane, -0.85, -0.75, y + 1.2, y + 1.28, -0.8, 0.8, false));
    group.add(block(pal.crane, 0.75, 0.85, y + 1.2, y + 1.28, -0.8, 0.8, false));
  }
  const top = new THREE.Group();
  top.position.y = c.height;
  top.add(block(pal.crane, -c.jib, 0, 0, 1.2, -0.5, 0.5));
  top.add(block(pal.crane, 0, 9, 0, 1.2, -0.5, 0.5));
  top.add(block(pal.dark, 5, 9, -1.4, 0, -0.9, 0.9));
  top.add(block(pal.white, -0.8, 0.8, -2.4, 0, 0.6, 2.2));
  top.add(block(pal.crane, -0.4, 0.4, 1.2, 5, -0.4, 0.4));
  const trolley = new THREE.Group();
  trolley.position.x = -c.jib * 0.6;
  const hookY = -(c.height - 9);
  trolley.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, hookY, 0)]),
      pal.cable,
    ),
  );
  trolley.add(block(pal.dark, -0.3, 0.3, hookY - 0.5, hookY, -0.3, 0.3));
  trolley.add(block(pal.wood, -1.2, 1.2, hookY - 1.1, hookY - 0.6, -0.6, 0.6));
  top.add(trolley);
  // Face the building at rest.
  top.rotation.y =
    Math.atan2(c.z - (l.building.z0 + l.building.z1) / 2, (l.building.x0 + l.building.x1) / 2 - c.x) * -1 + Math.PI;
  group.add(top);
  let time = 0;
  const rest = top.rotation.y;
  return {
    group,
    update(dt) {
      time += dt;
      top.rotation.y = rest + Math.sin(time * 0.12) * 0.55;
      trolley.position.x = -c.jib * (0.45 + 0.25 * Math.sin(time * 0.21));
    },
  };
}

export interface Excavator {
  readonly group: THREE.Group;
  update(dt: number): void;
}

/** A tracked excavator that digs: the arm swings down and up while the house turns a little. */
export function createExcavator(pal: Palette): Excavator {
  const group = new THREE.Group();
  group.add(block(pal.dark, -1.6, 1.6, 0, 0.7, -1.3, -0.5));
  group.add(block(pal.dark, -1.6, 1.6, 0, 0.7, 0.5, 1.3));
  const house = new THREE.Group();
  house.position.y = 0.7;
  house.add(block(pal.machine, -1.3, 1.3, 0, 1.0, -1.1, 1.1));
  house.add(block(pal.machine, -0.2, 1.0, 1.0, 2.4, 0.1, 1.1));
  house.add(block(pal.glass, 0.98, 1.02, 1.3, 2.2, 0.2, 1.0, false));
  const boom = new THREE.Group();
  boom.position.set(1.0, 1.0, -0.4);
  boom.add(block(pal.machine, 0, 3.6, -0.2, 0.2, -0.2, 0.2));
  const stick = new THREE.Group();
  stick.position.x = 3.6;
  stick.add(block(pal.machine, -0.15, 0.15, -2.6, 0, -0.15, 0.15));
  stick.add(block(pal.dark, -0.5, 0.5, -3.1, -2.5, -0.45, 0.45));
  boom.add(stick);
  house.add(boom);
  group.add(house);
  let time = 0;
  return {
    group,
    update(dt) {
      time += dt;
      const cycle = (Math.sin(time * 0.9) + 1) / 2;
      boom.rotation.z = 0.15 + cycle * 0.45;
      stick.rotation.z = -0.2 - cycle * 0.6;
      house.rotation.y = Math.sin(time * 0.3) * 0.6;
    },
  };
}

export type FigureKind = 'worker' | 'lead' | 'client';

export interface Figure {
  readonly group: THREE.Group;
  /** Head height above the feet, for the speech bubble. */
  readonly headY: number;
  /** speed in m/s; working swings the arms in place. */
  animate(dt: number, speed: number, working: boolean): void;
}

const HEAD = new THREE.SphereGeometry(0.13, 12, 10);
const HAT = new THREE.SphereGeometry(0.155, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);

/** A person: hi-vis vest and hard hat for workers (white hat for the site manager), a dark coat for the client. */
export function createFigure(pal: Palette, kind: FigureKind): Figure {
  const group = new THREE.Group();
  const top = kind === 'client' ? pal.coat : pal.vest;
  const limb = (m: THREE.Material, x: number, y: number, len: number, w: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    pivot.add(block(m, -w / 2, w / 2, -len, 0, -w / 2, w / 2, false));
    group.add(pivot);
    return pivot;
  };
  const legL = limb(pal.pants, -0.1, 0.9, 0.9, 0.15);
  const legR = limb(pal.pants, 0.1, 0.9, 0.9, 0.15);
  group.add(block(top, -0.22, 0.22, 0.88, 1.48, -0.13, 0.13));
  if (kind !== 'client') {
    group.add(block(pal.stripe, -0.225, 0.225, 1.05, 1.1, -0.135, 0.135, false));
    group.add(block(pal.stripe, -0.225, 0.225, 1.25, 1.3, -0.135, 0.135, false));
  }
  const armL = limb(top, -0.29, 1.44, 0.62, 0.11);
  const armR = limb(top, 0.29, 1.44, 0.62, 0.11);
  const head = new THREE.Mesh(HEAD, pal.skin);
  head.position.y = 1.62;
  group.add(head);
  if (kind !== 'client') {
    const hat = new THREE.Mesh(HAT, kind === 'lead' ? pal.hatWhite : pal.hatYellow);
    hat.position.y = 1.65;
    group.add(hat);
  }
  group.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  let phase = Math.random() * 10;
  return {
    group,
    headY: 1.85,
    animate(dt, speed, working) {
      phase += dt * (speed > 0.05 ? speed * 4.2 : working ? 3 : 0);
      const swing = speed > 0.05 ? Math.sin(phase) * 0.6 : 0;
      legL.rotation.x = swing;
      legR.rotation.x = -swing;
      armL.rotation.x = speed > 0.05 ? -swing * 0.8 : working ? -0.9 + Math.sin(phase) * 0.5 : 0;
      armR.rotation.x = speed > 0.05 ? swing * 0.8 : working ? -0.9 - Math.sin(phase) * 0.5 : 0;
    },
  };
}

/** Raises one arm, for the person calling out (the bubble shows what they say). */
export function raiseArm(f: Figure): void {
  const arm = f.group.children.find(
    (c, i) => i > 0 && c instanceof THREE.Group && c.position.x > 0.25 && c.position.y > 1.4,
  );
  if (arm) arm.rotation.z = 2.6;
}

export function lowerArm(f: Figure): void {
  const arm = f.group.children.find(
    (c, i) => i > 0 && c instanceof THREE.Group && c.position.x > 0.25 && c.position.y > 1.4,
  );
  if (arm) arm.rotation.z = 0;
}
