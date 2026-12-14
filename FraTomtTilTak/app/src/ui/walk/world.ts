// The walk-around prototype's 3D world (story 4.12): the plot and its neighbours, the fence, the site hut
// with its meeting room, and the building as it stands in a SiteState (pit, foundation, skeleton with
// stairs, rails, facade, lit rooms). Plus the crane, the excavator and the people, which move every frame.
// Every solid thing here matches a box in site.ts's `obstacles`, so what you see is what stops you.

import * as THREE from 'three';
import { FACADE, type Materials, metricBox, metricPlane, SURFACE } from '../scene/materials';
import { type Body, createBody, type PeopleAssets, type Pose } from './people';
import {
  floorPlan,
  GROUND_SLAB,
  type Layout,
  type Rect,
  type SiteState,
  slabs,
  stairwell,
  type Timeline,
} from './site';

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
  // Clear blue glass with a soft reflection, as on the building in the 3D card (a mirror clearcoat glared).
  readonly glass = new THREE.MeshPhysicalMaterial({
    color: 0x4a7fae,
    roughness: 0.18,
    metalness: 0,
    envMapIntensity: 0.5,
  });
  readonly room = new THREE.MeshStandardMaterial({ color: 0x3d3529, emissive: 0xffc070, emissiveIntensity: 0.9 });
  readonly frame = new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.4, metalness: 0.6 });
  readonly crane = new THREE.MeshStandardMaterial({ color: 0xf2b632, roughness: 0.5, metalness: 0.3 });
  readonly machine = new THREE.MeshStandardMaterial({ color: 0xf2b632, roughness: 0.5 });
  readonly dark = new THREE.MeshStandardMaterial({ color: 0x2b2b2a, roughness: 0.8 });
  readonly cable = new THREE.LineBasicMaterial({ color: 0x222222 });
  readonly parquet = new THREE.MeshStandardMaterial({ color: 0xb48a5c, roughness: 0.55 });
  readonly lino = new THREE.MeshStandardMaterial({ color: 0x8e908b, roughness: 0.4 });
  readonly panelOn = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 1.6 });
  readonly panelOff = new THREE.MeshStandardMaterial({ color: 0xd9d6cf, roughness: 0.6 });
  readonly seat = new THREE.MeshStandardMaterial({ color: 0x3f5d7a, roughness: 0.7 });
  readonly rust = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.8, metalness: 0.4 });
  readonly toiletBlue = new THREE.MeshStandardMaterial({ color: 0x2f6fb0, roughness: 0.6 });
  readonly toiletGreen = new THREE.MeshStandardMaterial({ color: 0x3f8a4a, roughness: 0.6 });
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
  /** Interior wall paint, slightly uneven. */
  readonly wall = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  readonly board: THREE.CanvasTexture;
  /** Canvas textures made here (no downloads): grime on paint, container ribs, parquet, lino, wall paint, earth. */
  private readonly made: THREE.Texture[] = [];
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
    const grime = this.texture(256, paintGrime);
    for (const m of [this.machine, this.crane]) {
      m.map = grime;
      m.roughnessMap = this.texture(256, roughSpeckle, false);
      m.color.setHex(0xffc23a);
    }
    this.container.map = this.texture(256, containerRibs);
    this.container.color.setHex(0xffffff);
    this.parquet.map = this.texture(512, parquetPlanks);
    this.parquet.color.setHex(0xffffff);
    this.lino.map = this.texture(256, linoSpeckle);
    this.lino.color.setHex(0xffffff);
    this.wall.map = this.texture(256, wallPaint);
    this.inner.map = this.wall.map;
    this.inner.color.setHex(0xffffff);
    this.earth.map = this.texture(256, earthClods);
    this.earth.color.setHex(0xffffff);
    this.earthWall.map = this.earth.map;
    this.earthWall.color.setHex(0xd8d0c4);
    for (const m of [
      this.machine,
      this.crane,
      this.container,
      this.parquet,
      this.lino,
      this.wall,
      this.inner,
      this.earth,
      this.earthWall,
    ])
      m.needsUpdate = true;
  }

  private texture(
    size: number,
    draw: (c: CanvasRenderingContext2D, n: number) => void,
    srgb = true,
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const c = canvas.getContext('2d');
    if (c) draw(c, size);
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    this.made.push(t);
    return t;
  }

  dispose(): void {
    for (const value of Object.values(this)) if (value instanceof THREE.Material) value.dispose();
    this.board.dispose();
    for (const t of this.made) t.dispose();
  }
}

// ── Procedural surfaces: drawn once on canvases, seeded so they look the same every time ────────────

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1_103_515_245 + 12_345) % 2_147_483_648;
    return s / 2_147_483_648;
  };
}

/** Yellow machine paint: near white (the material colour gives the yellow), with mud rising from the bottom, scuffs and rust. */
function paintGrime(c: CanvasRenderingContext2D, n: number): void {
  const r = seeded(7);
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, n, n);
  // Canvas y grows down; box faces map v = 0 (bottom of the face) to canvas y = n.
  const mud = c.createLinearGradient(0, n, 0, n * 0.55);
  mud.addColorStop(0, 'rgba(92,70,44,0.85)');
  mud.addColorStop(1, 'rgba(92,70,44,0)');
  c.fillStyle = mud;
  c.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) {
    const a = r() * 0.18;
    c.fillStyle = r() < 0.5 ? `rgba(60,50,40,${a})` : `rgba(255,255,255,${a})`;
    c.fillRect(r() * n, r() * n, 1 + r() * 3, 1 + r() * 3);
  }
  for (let i = 0; i < 14; i++) {
    c.strokeStyle = `rgba(120,70,30,${0.15 + r() * 0.2})`;
    c.lineWidth = 1 + r() * 2;
    const x = r() * n;
    const y = r() * n * 0.6;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (r() - 0.5) * 6, y + 10 + r() * 50);
    c.stroke();
  }
}

/** Roughness: mostly satin with rougher worn patches. */
function roughSpeckle(c: CanvasRenderingContext2D, n: number): void {
  const r = seeded(11);
  c.fillStyle = '#8a8a8a';
  c.fillRect(0, 0, n, n);
  for (let i = 0; i < 600; i++) {
    const v = 120 + Math.floor(r() * 120);
    c.fillStyle = `rgb(${v},${v},${v})`;
    c.fillRect(r() * n, r() * n, 2 + r() * 8, 2 + r() * 8);
  }
}

/** A blue site container: corrugated ribs, dirt at the foot and a few dents. */
function containerRibs(c: CanvasRenderingContext2D, n: number): void {
  const r = seeded(3);
  c.fillStyle = '#2f5d8a';
  c.fillRect(0, 0, n, n);
  for (let x = 0; x < n; x += 16) {
    c.fillStyle = 'rgba(255,255,255,0.10)';
    c.fillRect(x, 0, 5, n);
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.fillRect(x + 9, 0, 4, n);
  }
  const dirt = c.createLinearGradient(0, n, 0, n * 0.75);
  dirt.addColorStop(0, 'rgba(80,64,44,0.7)');
  dirt.addColorStop(1, 'rgba(80,64,44,0)');
  c.fillStyle = dirt;
  c.fillRect(0, 0, n, n);
  for (let i = 0; i < 300; i++) {
    c.fillStyle = `rgba(20,30,40,${r() * 0.15})`;
    c.fillRect(r() * n, r() * n, 2, 2 + r() * 6);
  }
}

/** Oak parquet: rows of planks of random length and tone, with thin dark joints. */
function parquetPlanks(c: CanvasRenderingContext2D, n: number): void {
  const r = seeded(5);
  const rows = 8;
  const h = n / rows;
  for (let row = 0; row < rows; row++) {
    let x = -r() * n * 0.4;
    while (x < n) {
      const w = n * (0.3 + r() * 0.35);
      const tone = 150 + Math.floor(r() * 40);
      c.fillStyle = `rgb(${tone + 30},${tone},${tone - 45})`;
      c.fillRect(x, row * h, w, h);
      for (let g = 0; g < 10; g++) {
        c.fillStyle = `rgba(90,60,30,${0.05 + r() * 0.08})`;
        c.fillRect(x, row * h + r() * h, w, 1);
      }
      c.fillStyle = 'rgba(60,40,20,0.6)';
      c.fillRect(x, row * h, 1.5, h);
      x += w;
    }
    c.fillStyle = 'rgba(60,40,20,0.5)';
    c.fillRect(0, row * h, n, 1.5);
  }
}

/** Grey sheet lino with fine flecks. */
function linoSpeckle(c: CanvasRenderingContext2D, n: number): void {
  const r = seeded(9);
  c.fillStyle = '#9a9c97';
  c.fillRect(0, 0, n, n);
  for (let i = 0; i < 2_500; i++) {
    const v = 110 + Math.floor(r() * 90);
    c.fillStyle = `rgba(${v},${v},${v - 5},0.5)`;
    c.fillRect(r() * n, r() * n, 1.5, 1.5);
  }
}

/** Off-white wall paint with a faint roller texture. */
function wallPaint(c: CanvasRenderingContext2D, n: number): void {
  const r = seeded(13);
  c.fillStyle = '#ece8e0';
  c.fillRect(0, 0, n, n);
  for (let i = 0; i < 1_500; i++) {
    c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(150,140,120,0.08)';
    c.fillRect(r() * n, r() * n, 3 + r() * 6, 1 + r() * 2);
  }
}

/** Dug clay and gravel: browns with clods and stones. */
function earthClods(c: CanvasRenderingContext2D, n: number): void {
  const r = seeded(17);
  c.fillStyle = '#6b5236';
  c.fillRect(0, 0, n, n);
  for (let i = 0; i < 1_400; i++) {
    const v = r();
    c.fillStyle = v < 0.4 ? 'rgba(90,68,44,0.6)' : v < 0.75 ? 'rgba(130,104,74,0.5)' : 'rgba(160,150,135,0.7)';
    const s = 1 + r() * (v > 0.75 ? 4 : 7);
    c.beginPath();
    c.arc(r() * n, r() * n, s, 0, Math.PI * 2);
    c.fill();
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
  // Thin parts that cast no shadow receive none either: shadow maps stripe them (acne) at this size.
  mesh.receiveShadow = shadow || Math.min(x1 - x0, y1 - y0, z1 - z0) > 0.2;
  return mesh;
}

/** A box whose texture repeats every `size` metres (UVs in tiles), for concrete, floors, walls and earth. */
function tiled(
  m: THREE.Material,
  size: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  shadow = true,
): THREE.Mesh {
  const w = Math.max(0.001, x1 - x0);
  const h = Math.max(0.001, y1 - y0);
  const d = Math.max(0.001, z1 - z0);
  const mesh = new THREE.Mesh(metricBox(w, h, d, { folder: '', widthM: size, heightM: size }), m);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

const tiledOver = (m: THREE.Material, size: number, r: Rect, y0: number, y1: number, shadow = true) =>
  tiled(m, size, r.x0, r.x1, y0, y1, r.z0, r.z1, shadow);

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
  group.add(buildFence(l, pal));
  const board = buildHut(group, l, pal);
  return { group, board };
}

/** The construction fence: mesh panels on posts, with the gate standing open (the 3D card uses it too, story 4.11). */
export function buildFence(l: Layout, pal: Palette): THREE.Group {
  const group = new THREE.Group();
  const p = l.plot;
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
  return group;
}

/** The site hut: blue containers with a meeting room inside, a door towards the building, and windows. */
export function buildHut(group: THREE.Group, l: Layout, pal: Palette): THREE.Mesh {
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
  const lamp = new THREE.PointLight(0xfff1dc, 3, 12, 1.5);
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
    s.part,
    s.roomFloors,
    s.part === 'frame' && s.progress > 0.7,
    s.pitDepth.toFixed(1),
    s.foundation,
    Math.floor(s.frameFloors * 6),
    s.closedFloors,
    Math.round(s.lit * 12),
  ].join('|');
}

/**
 * Story 4.13: what the game's walking mode changes. `ground: false` leaves out the plot's gravel and the pit (the
 * 3D card has its own ground); `facade` is the chosen system's facade, as on the card. The defaults are the
 * prototype's (/byggeplass.html).
 */
export interface SiteOptions {
  readonly ground?: boolean;
  readonly facade?: (typeof FACADE)[keyof typeof FACADE];
}

export function buildSite(
  l: Layout,
  s: SiteState,
  mats: Materials,
  pal: Palette,
  { ground = true, facade: facadeTile = FACADE.cast }: SiteOptions = {},
): THREE.Group {
  const group = new THREE.Group();
  const p = l.plot;
  const pit = l.pit;
  // The plot's gravel; with a hole while the excavation is open.
  if (!ground) {
    // Story 4.13: the card draws its own ground.
  } else if (s.pitDepth > 0) {
    const d = s.pitDepth;
    group.add(
      patch(mats, SURFACE.plot, { x0: p.x0, x1: p.x1, z0: p.z0, z1: pit.z0 }, 0.03),
      patch(mats, SURFACE.plot, { x0: p.x0, x1: p.x1, z0: pit.z1, z1: p.z1 }, 0.03),
      patch(mats, SURFACE.plot, { x0: p.x0, x1: pit.x0, z0: pit.z0, z1: pit.z1 }, 0.03),
      patch(mats, SURFACE.plot, { x0: pit.x1, x1: p.x1, z0: pit.z0, z1: pit.z1 }, 0.03),
    );
    group.add(tiledOver(pal.earth, 4, pit, -d - 0.2, -d, false));
    const wall = (x0: number, x1: number, z0: number, z1: number) =>
      group.add(tiled(pal.earthWall, 3, x0, x1, -d, 0.03, z0, z1, false));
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
  group.add(tiledOver(concrete, 6, b, 0, GROUND_SLAB));
  // Columns of every floor that has started; the top one grows with the floor.
  const reach = Math.ceil(s.frameFloors - 1e-9);
  for (let k = 0; k < Math.min(reach, l.floors); k++) {
    const y0 = k === 0 ? GROUND_SLAB : k * fh;
    const grown = Math.min(1, s.frameFloors - k);
    const top = y0 + (fh - (k === 0 ? GROUND_SLAB : 0) - 0.3) * grown;
    for (const [x, z] of l.columns) group.add(tiled(concrete, 2, x - 0.2, x + 0.2, y0, top, z - 0.2, z + 0.2));
  }
  // Slabs with the stairwell hole, the lift shaft and the stairs, floor by floor.
  const s2 = l.stair;
  for (let k = 0; k < n; k++) {
    const y0 = k === 0 ? GROUND_SLAB : k * fh;
    const top = (k + 1) * fh;
    const mid = (y0 + top) / 2;
    const slab = (r: Rect) => group.add(tiledOver(concrete, 6, r, top - 0.3, top));
    slab({ x0: b.x0, x1: b.x1, z0: b.z0, z1: well.z0 });
    slab({ x0: b.x0, x1: b.x1, z0: well.z1, z1: b.z1 });
    slab({ x0: b.x0, x1: well.x0, z0: well.z0, z1: well.z1 });
    slab({ x0: well.x1, x1: b.x1, z0: well.z0, z1: well.z1 });
    group.add(tiledOver(concrete, 3, l.lift, y0, top));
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
    group.add(tiled(concrete, 3, s2.x, s2.x + s2.run, y0, top, s2.z + s2.lane, s2.z + s2.lane + 0.2));
  }
  if (n > 0) {
    // The stairwell's long walls (as in `obstacles`), and the rail at the top flight's open end.
    group.add(tiled(concrete, 3, s2.x, well.x1, 0, n * fh + 1.1, s2.z - 0.2, s2.z));
    group.add(tiled(concrete, 3, s2.x, well.x1, 0, n * fh + 1.1, well.z1, well.z1 + 0.2));
    const rails = new THREE.Group();
    railLine(rails, pal.rail, s2.x - 0.1, s2.z, s2.x - 0.1, s2.z + s2.lane, n * fh);
    group.add(rails);
  }
  // Each slab above the ground: the facade when closed, otherwise edge rails; the roof always has rails.
  const t = 0.15;
  const facade = mats.get(facadeTile);
  const cx = (b.x0 + b.x1) / 2;
  const door = l.doorWidth / 2;
  for (let k = 0; k <= n; k++) {
    const y0 = k === 0 ? GROUND_SLAB : k * fh;
    const closed = k < s.closedFloors && k < l.floors;
    if (closed) {
      const y1 = (k + 1) * fh;
      const panel = (x0: number, x1: number, z0: number, z1: number) => {
        const mesh = new THREE.Mesh(metricBox(x1 - x0, y1 - y0, z1 - z0, facadeTile), facade);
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
  if (s.roomFloors > 0) rooms(group, l, s, pal);
  return group;
}

/**
 * The fitted floors: partition walls with door openings, parquet in the rooms and lino in the corridor,
 * ceiling lights that come on in the same order as the windows, and desks once the building is handed over.
 */
function rooms(group: THREE.Group, l: Layout, s: SiteState, pal: Palette): void {
  const plan = floorPlan(l);
  const furnished = s.part === 'handover' || s.part === 'done';
  for (let k = 0; k < Math.min(s.roomFloors, l.floors); k++) {
    const y0 = k === 0 ? GROUND_SLAB : k * l.fh;
    const top = (k + 1) * l.fh - 0.3;
    for (const w of plan.walls) group.add(tiledOver(pal.wall, 2.5, w, y0, top));
    for (const r of plan.rooms) {
      const z = r.side === 'N' ? plan.corridor.z0 : plan.corridor.z1;
      group.add(block(pal.inner, r.doorX - 0.5, r.doorX + 0.5, y0 + 2.1, top, z - 0.055, z + 0.055, false));
      group.add(block(pal.frame, r.doorX - 0.5, r.doorX - 0.45, y0, y0 + 2.1, z - 0.07, z + 0.07, false));
      group.add(block(pal.frame, r.doorX + 0.45, r.doorX + 0.5, y0, y0 + 2.1, z - 0.07, z + 0.07, false));
      group.add(tiledOver(pal.parquet, 2.4, r, y0, y0 + 0.012, false));
    }
    group.add(tiledOver(pal.lino, 2, plan.corridor, y0, y0 + 0.012, false));
    plan.rooms.forEach((r, i) => {
      const cx = (r.x0 + r.x1) / 2;
      const cz = (r.z0 + r.z1) / 2;
      const on = rank(7 + (r.side === 'N' ? 0 : 1), k, i) < s.lit;
      group.add(block(on ? pal.panelOn : pal.panelOff, cx - 0.6, cx + 0.6, top - 0.04, top, cz - 0.3, cz + 0.3, false));
      if (!furnished) return;
      // Two desks with chairs, facing the window.
      const north = r.side === 'N';
      const deskZ = north ? r.z0 + 1.4 : r.z1 - 1.4;
      const chairZ = north ? deskZ + 0.8 : deskZ - 0.8;
      const back = north ? chairZ + 0.22 : chairZ - 0.22;
      for (const dx of [-1.1, 1.1]) {
        const x = cx + dx;
        group.add(block(pal.wood, x - 0.7, x + 0.7, y0 + 0.72, y0 + 0.76, deskZ - 0.4, deskZ + 0.4, false));
        group.add(block(pal.dark, x - 0.65, x - 0.6, y0, y0 + 0.72, deskZ - 0.35, deskZ + 0.35, false));
        group.add(block(pal.dark, x + 0.6, x + 0.65, y0, y0 + 0.72, deskZ - 0.35, deskZ + 0.35, false));
        group.add(block(pal.seat, x - 0.25, x + 0.25, y0 + 0.42, y0 + 0.5, chairZ - 0.25, chairZ + 0.25, false));
        group.add(block(pal.seat, x - 0.25, x + 0.25, y0 + 0.5, y0 + 1.0, back - 0.03, back + 0.03, false));
        group.add(block(pal.dark, x - 0.03, x + 0.03, y0, y0 + 0.42, chairZ - 0.03, chairZ + 0.03, false));
      }
    });
    // A row of lights down the corridor.
    const c = plan.corridor;
    const mid = (c.z0 + c.z1) / 2;
    for (let x = c.x0 + 2; x < c.x1 - 1; x += 4)
      group.add(
        block(
          s.lit > 0.2 ? pal.panelOn : pal.panelOff,
          x - 0.5,
          x + 0.5,
          top - 0.04,
          top,
          mid - 0.15,
          mid + 0.15,
          false,
        ),
      );
  }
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
  /** Runs the lift cycle; `slabTop` is the height of the slab the loads go to. */
  update(dt: number, slabTop?: number): void;
  /** Stops lifting in high wind: the hook goes up and the jib swings free with the wind (it weathervanes). */
  setStopped(on: boolean): void;
  /** Where the cab is, for a call-out from the crane driver. */
  cabPosition(): THREE.Vector3;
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
  top.add(block(pal.white, -0.8, 0.8, -2.4, -1.9, 0.6, 2.2));
  top.add(block(pal.glass, -0.8, 0.8, -1.9, 0, 0.6, 2.2, false));
  const craneDriver = createFigure(pal, 'worker');
  craneDriver.sit();
  craneDriver.group.position.set(0, -1.9, 1.4);
  craneDriver.group.rotation.y = -Math.PI / 2;
  top.add(craneDriver.group);
  top.add(block(pal.crane, -0.4, 0.4, 1.2, 5, -0.4, 0.4));
  // The trolley runs along the jib; the hook hangs from it on a cable that pays out and in.
  const trolley = new THREE.Group();
  top.add(trolley);
  trolley.add(block(pal.dark, -0.6, 0.6, -0.3, 0, -0.5, 0.5, false));
  const cable = block(pal.dark, -0.02, 0.02, -0.5, 0.5, -0.02, 0.02, false);
  trolley.add(cable);
  const hook = new THREE.Group();
  trolley.add(hook);
  hook.add(block(pal.machine, -0.3, 0.3, -0.5, 0, -0.3, 0.3));
  // The load: a bundle of formwork panels on two slings.
  const load = new THREE.Group();
  load.add(block(pal.wood, -1.3, 1.3, -1.6, -1.1, -0.7, 0.7));
  load.add(block(pal.inner, -1.25, 1.25, -1.1, -0.95, -0.65, 0.65, false));
  load.add(block(pal.dark, -0.02, 0.02, -1.1, -0.5, -0.5, -0.46, false));
  load.add(block(pal.dark, -0.02, 0.02, -1.1, -0.5, 0.46, 0.5, false));
  hook.add(load);
  // Where it picks up (the laydown area in the yard) and where it sets down (the slab being built).
  const pick = { x: l.building.x1 - 2, z: l.building.z1 + 5 };
  const drop = { x: (l.building.x0 + l.building.x1) / 2 + 3, z: (l.building.z0 + l.building.z1) / 2 + 3 };
  const aim = (p: { x: number; z: number }) => ({
    angle: Math.atan2(p.z - c.z, -(p.x - c.x)),
    reach: Math.min(c.jib - 1, Math.max(4, Math.hypot(p.x - c.x, p.z - c.z))),
  });
  const A = aim(pick);
  const B = aim(drop);
  const high = c.height - 6;
  const lerp = (u: number, v: number, t: number) => u + (v - u) * Math.min(1, Math.max(0, t));
  const ease = (t: number) => {
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
  };
  const turn = (u: number, v: number, t: number) => u + Math.atan2(Math.sin(v - u), Math.cos(v - u)) * ease(t);
  // One lift: swing to the store, lower, hook on, hoist, swing to the slab, lower, unhook, hoist. Seconds.
  const CYCLE = 34;
  let time = 0;
  let dropY = 0;
  const pose = (t: number) => {
    if (t < 6)
      return {
        angle: turn(B.angle, A.angle, t / 6),
        reach: lerp(B.reach, A.reach, ease(t / 6)),
        y: high,
        loaded: false,
      };
    if (t < 10) return { angle: A.angle, reach: A.reach, y: lerp(high, 1.7, ease((t - 6) / 4)), loaded: false };
    if (t < 12) return { angle: A.angle, reach: A.reach, y: 1.7, loaded: t > 11 };
    if (t < 16) return { angle: A.angle, reach: A.reach, y: lerp(1.7, high, ease((t - 12) / 4)), loaded: true };
    if (t < 23)
      return {
        angle: turn(A.angle, B.angle, (t - 16) / 7),
        reach: lerp(A.reach, B.reach, ease((t - 16) / 7)),
        y: high,
        loaded: true,
      };
    if (t < 27) return { angle: B.angle, reach: B.reach, y: lerp(high, dropY + 1.7, ease((t - 23) / 4)), loaded: true };
    if (t < 29) return { angle: B.angle, reach: B.reach, y: dropY + 1.7, loaded: t < 28 };
    return { angle: B.angle, reach: B.reach, y: lerp(dropY + 1.7, high, ease((t - 29) / 5)), loaded: false };
  };
  const place = () => {
    const p = pose(time % CYCLE);
    top.rotation.y = p.angle;
    trolley.position.x = -p.reach;
    const drop = c.height - p.y;
    hook.position.y = -drop;
    cable.scale.y = drop;
    cable.position.y = -drop / 2;
    load.visible = p.loaded;
  };
  place();
  group.add(top);
  let stopped = false;
  /** Downwind (the wind blows towards +x): the jib, which points along its local −x, turns to angle π. */
  const downwind = Math.PI;
  return {
    group,
    update(dt, slabTop = 0) {
      dropY = slabTop;
      craneDriver.animate(dt, 0, false);
      if (!stopped) {
        time += dt;
        place();
        return;
      }
      // Slewing free: the jib drifts downwind and swings a little in the gusts; the hook is up and empty.
      const gust = Math.sin(performance.now() / 1_700) * 0.12;
      top.rotation.y +=
        Math.atan2(Math.sin(downwind + gust - top.rotation.y), Math.cos(downwind + gust - top.rotation.y)) *
        Math.min(1, dt * 0.4);
      const up = c.height - high;
      hook.position.y += (-up - hook.position.y) * Math.min(1, dt * 0.8);
      cable.scale.y = -hook.position.y;
      cable.position.y = hook.position.y / 2;
      load.visible = false;
    },
    setStopped(on) {
      stopped = on;
    },
    cabPosition() {
      return new THREE.Vector3(0, -1.2, 1.4).applyMatrix4(top.matrixWorld);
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
  const operator = createFigure(pal, 'worker');
  operator.sit();
  operator.group.position.set(0.35, 0.95, 0.6);
  operator.group.rotation.y = Math.PI / 2;
  operator.group.scale.setScalar(0.9);
  house.add(operator.group);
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
      operator.animate(dt, 0, false);
      const cycle = (Math.sin(time * 0.9) + 1) / 2;
      boom.rotation.z = 0.15 + cycle * 0.45;
      stick.rotation.z = -0.2 - cycle * 0.6;
      house.rotation.y = Math.sin(time * 0.3) * 0.6;
    },
  };
}

export type FigureKind = 'worker' | 'lead' | 'client' | 'civilian';

export interface Figure {
  readonly group: THREE.Group;
  /** Head height above the feet, for the speech bubble. */
  readonly headY: number;
  /** speed in m/s; working swings a hammer or a trowel in place. */
  animate(dt: number, speed: number, working: boolean): void;
  /** Raises the right arm to call out, or lowers it again. */
  callOut(on: boolean): void;
  /** Sits the figure down, hands forward (a driver or operator). */
  sit(): void;
  /** Kneels to work at the ground (the archaeologists). */
  kneel(): void;
  /**
   * R1 follow-up F12: how a seated person in the closing meeting takes the result. `bad` slumps with the head
   * down, and with `hand` a hand to the head; `good` sits up straight; null as at the start. A static pose:
   * it shows at the next `animate`.
   */
  mood(mood: FigureMood | null, hand?: boolean): void;
}

export type FigureMood = 'good' | 'bad';

/** The body's own sideways and forward axes, for the mood's bone turns (F12). */
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

// Shared geometry for people: capsules for limbs and body, a sphere head, a shell helmet with a brim.
const LIMB = new THREE.CapsuleGeometry(0.06, 0.32, 4, 10).translate(0, -0.22, 0);
const SHIN = new THREE.CapsuleGeometry(0.055, 0.34, 4, 10).translate(0, -0.22, 0);
const UPPER_ARM = new THREE.CapsuleGeometry(0.048, 0.22, 4, 8).translate(0, -0.16, 0);
const FOREARM = new THREE.CapsuleGeometry(0.042, 0.2, 4, 8).translate(0, -0.15, 0);
const TORSO = new THREE.CapsuleGeometry(0.16, 0.3, 6, 14);
const VEST = new THREE.CapsuleGeometry(0.172, 0.26, 6, 14);
const HEAD = new THREE.SphereGeometry(0.105, 16, 12);
const NOSE = new THREE.SphereGeometry(0.022, 6, 5);
const HAND = new THREE.SphereGeometry(0.045, 8, 6);
const BOOT = new THREE.BoxGeometry(0.12, 0.1, 0.27).translate(0, 0, 0.04);
const SHELL = new THREE.SphereGeometry(0.128, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
const BRIM = new THREE.CylinderGeometry(0.15, 0.15, 0.015, 18).translate(0, 0, 0.02);
const HAIR = new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
const BAND = new THREE.CylinderGeometry(0.175, 0.175, 0.035, 18, 1, true);
const TOOL = new THREE.BoxGeometry(0.03, 0.03, 0.28).translate(0, 0, 0.1);
const TOOL_HEAD = new THREE.BoxGeometry(0.05, 0.08, 0.06).translate(0, 0, 0.24);

const SKIN = [0xf1c8a4, 0xe0ac84, 0xc68a62, 0x9a6544, 0x6e4630];
const SHIRT = [0x2f4a68, 0x3a3f45, 0x5b6b3a, 0x7a2f2f, 0x2b2b2b];
const PANTS = [0x2f3a4a, 0x3b3a36, 0x22262c, 0x4a4033];
const COATS = [0x2f3f5c, 0x6b2f2f, 0x3f4a3a, 0x8a7a5a, 0x2b2b2b, 0x5a4a6a, 0xa89a80];
const HAIR_COLOURS = [0x2a1d14, 0x5a3a22, 0x8a6a3a, 0x1c1c1c, 0xb9b2a5];
const MATS = new Map<number, THREE.MeshStandardMaterial>();
const mat = (c: number, roughness = 0.75) => {
  const key = c * 10 + Math.round(roughness * 9);
  let m = MATS.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: c, roughness });
    MATS.set(key, m);
  }
  return m;
};

let figureCount = 0;

/** The real bodies, once loaded (prototype only, people.ts); figures made before then are upgraded in place. */
let people: PeopleAssets | null = null;
const waiting: ((a: PeopleAssets) => void)[] = [];

/** Swaps every figure, now and later, from the simple build to a real body. */
export function usePeople(assets: PeopleAssets): void {
  people = assets;
  for (const upgrade of waiting.splice(0)) upgrade(assets);
}

/**
 * A person built from capsules, with hips, knees, shoulders and elbows that bend: hi-vis vest with
 * reflective bands, hard hat with a brim, gloves and boots for workers (white hat for the site manager),
 * a dark coat for the client. Skin, shirt, trousers and height vary from figure to figure.
 */
export function createFigure(pal: Palette, kind: FigureKind): Figure {
  const n = figureCount++;
  const pick = <T>(list: readonly T[], salt: number) => list[(n * 7 + salt * 3) % list.length];
  const height = 0.94 + ((n * 37) % 11) / 100;
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(height);
  group.add(body);
  const skin = mat(pick(SKIN, 1), 0.6);
  const civil = kind === 'client' || kind === 'civilian';
  const coatMat = kind === 'civilian' ? mat(pick(COATS, 5)) : pal.coat;
  const shirt = civil ? coatMat : mat(pick(SHIRT, 2));
  const pants = civil ? mat(pick([0x23262d, 0x3a4a6a, 0x5a5048], 6)) : mat(pick(PANTS, 3), 0.85);
  const glove = civil ? skin : mat(0x6b5a3a, 0.9);
  const boots = mat(civil ? 0x1a1a1a : 0x4a3524, 0.7);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    parent.add(o);
    return o;
  };
  const joint = (parent: THREE.Object3D, x: number, y: number, z = 0) => {
    const j = new THREE.Group();
    j.position.set(x, y, z);
    parent.add(j);
    return j;
  };
  // Legs: hip, knee, boot.
  const legs = [-1, 1].map(side => {
    const hip = joint(body, side * 0.09, 0.92);
    mesh(LIMB, pants, hip);
    const knee = joint(hip, 0, -0.45);
    mesh(SHIN, pants, knee);
    mesh(BOOT, boots, knee, 0, -0.43, 0);
    return { hip, knee };
  });
  // Body: shirt, vest (or coat), neck and head.
  const chest = joint(body, 0, 1.2);
  mesh(TORSO, shirt, chest).scale.set(1, 1, 0.78);
  if (!civil) {
    const vest = mesh(VEST, pal.vest, chest, 0, -0.02, 0);
    vest.scale.set(1.02, 1, 0.86);
    for (const y of [-0.12, 0.02]) {
      const band = mesh(BAND, pal.stripe, chest, 0, y, 0);
      band.scale.set(1.03, 1, 0.88);
    }
  } else {
    const coat = mesh(VEST, coatMat, chest, 0, -0.1, 0);
    coat.scale.set(1.04, 1.35, 0.86);
  }
  const neck = joint(chest, 0, 0.27);
  const head = mesh(HEAD, skin, neck, 0, 0.1, 0);
  mesh(NOSE, skin, head, 0, -0.01, 0.1);
  if (civil) mesh(HAIR, mat(pick(HAIR_COLOURS, 4), 0.9), head, 0, 0.012, -0.005);
  else {
    const hat = kind === 'lead' ? pal.hatWhite : pal.hatYellow;
    mesh(SHELL, hat, head, 0, 0.025, 0);
    mesh(BRIM, hat, head, 0, 0.03, 0);
  }
  // Arms: shoulder, elbow, glove; the right hand holds a tool when working.
  const arms = [-1, 1].map(side => {
    const shoulder = joint(chest, side * 0.22, 0.14);
    mesh(UPPER_ARM, shirt, shoulder);
    const elbow = joint(shoulder, 0, -0.3);
    mesh(FOREARM, shirt, elbow);
    const hand = mesh(HAND, glove, elbow, 0, -0.28, 0);
    return { shoulder, elbow, hand };
  });
  // About a third of the workers carry something when they walk: a plank on the shoulder or a toolbox.
  const carryKind = kind === 'worker' ? (n % 3 === 1 ? 'plank' : n % 5 === 2 ? 'box' : null) : null;
  const carried = new THREE.Group();
  if (carryKind === 'plank') {
    carried.add(block(pal.wood, -0.06, 0.06, -0.025, 0.025, -1.6, 1.4, false));
    carried.position.set(0.17, 0.2, 0);
    chest.add(carried);
  } else if (carryKind === 'box') {
    carried.add(block(pal.red, -0.09, 0.09, -0.07, 0.07, -0.2, 0.2, false));
    carried.add(block(pal.dark, -0.015, 0.015, 0.07, 0.13, -0.08, 0.08, false));
    carried.position.set(0, -0.3, 0);
    arms[0].elbow.add(carried);
  }
  carried.visible = false;
  let seated = false;
  let kneeling = false;
  let tool: THREE.Group | null = null;
  if (kind === 'worker') {
    tool = joint(arms[1].hand, 0, 0, 0);
    mesh(TOOL, pal.wood, tool);
    mesh(TOOL_HEAD, pal.dark, tool);
    tool.rotation.x = -1.3;
    tool.visible = false;
  }
  let phase = (n * 1.7) % 6.28;
  let calling = false;
  let feeling: FigureMood | null = null;
  let handToHead = false;
  const headLook = ((n * 13) % 7) / 7;
  // The real body (people.ts): same colours as the simple figure, a woman now and then, the tools re-hung on its bones.
  let real: Body | null = null;
  const workPose: Pose = (['work', 'kneel', 'pick'] as const)[n % 3];
  const upgrade = (assets: PeopleAssets) => {
    const colour = (m: THREE.Material) => (m as THREE.MeshStandardMaterial).color.getHex();
    const made = createBody(
      assets,
      {
        female: n % 4 === 3,
        skin: colour(skin),
        shirt: colour(shirt),
        pants: colour(pants),
        vest: civil ? null : colour(pal.vest),
        coat: civil ? colour(coatMat) : null,
        gloves: !civil,
        hat: civil ? null : colour(kind === 'lead' ? pal.hatWhite : pal.hatYellow),
        hair: pick(HAIR_COLOURS, 4),
      },
      n,
    );
    made.root.scale.setScalar(height);
    group.add(made.root);
    body.visible = false;
    if (carryKind === 'plank') {
      carried.position.set(0, 0, 0);
      made.attach('spine_03', carried, new THREE.Vector3(-0.2, 1.52, 0));
    } else if (carryKind === 'box') {
      carried.position.set(0, 0, 0);
      made.attach('hand_l', carried, new THREE.Vector3(0.72, 1.3, 0));
    }
    if (tool) {
      tool.position.set(0, 0, 0);
      made.attach('hand_r', tool, new THREE.Vector3(-0.72, 1.45, 0.03));
    }
    real = made;
  };
  if (people) upgrade(people);
  else waiting.push(upgrade);
  return {
    group,
    headY: 1.8 * height,
    animate(dt, speed, working) {
      const walking = speed > 0.05;
      if (real) {
        const pose: Pose = calling
          ? 'talk'
          : seated
            ? kneeling
              ? 'kneel'
              : 'drive'
            : walking
              ? 'walk'
              : working
                ? workPose
                : 'idle';
        // The simple figure's seats were set for its hips; the real body kneels from the ground.
        real.root.position.y = kneeling ? 0.45 : 0;
        real.update(dt, pose, speed);
        // F12: the mood on top of the seated clip, about the body's own axes (+x its left, +z forward).
        if (seated && feeling === 'bad') {
          real.turn('spine_02', X_AXIS, 0.3);
          real.turn('neck_01', X_AXIS, 0.45);
          if (handToHead) {
            real.turn('upperarm_r', X_AXIS, -1.9);
            real.turn('upperarm_r', Z_AXIS, -0.5);
            real.turn('lowerarm_r', X_AXIS, -1.6);
          }
        } else if (seated && feeling === 'good') {
          real.turn('spine_02', X_AXIS, -0.12);
          real.turn('neck_01', X_AXIS, -0.12);
        }
        carried.visible = walking && carryKind !== null && !calling;
        if (tool) tool.visible = working && !walking && !calling && workPose === 'work';
        return;
      }
      phase += dt * (walking ? speed * 5.4 : working ? 5 : 1.2);
      const s = Math.sin(phase);
      // Legs: the swinging leg bends at the knee on its way forward.
      legs[0].hip.rotation.x = walking ? s * 0.55 : 0;
      legs[1].hip.rotation.x = walking ? -s * 0.55 : 0;
      legs[0].knee.rotation.x = walking ? Math.max(0, -Math.cos(phase)) * 0.9 : working ? 0.25 : 0;
      legs[1].knee.rotation.x = walking ? Math.max(0, Math.cos(phase)) * 0.9 : working ? 0.25 : 0;
      body.position.y = walking ? Math.abs(Math.cos(phase)) * 0.035 : working ? -0.04 : 0;
      chest.rotation.x = working ? 0.35 : walking ? 0.06 : 0;
      chest.rotation.y = walking ? s * 0.08 : 0;
      neck.rotation.y = !walking && !working ? Math.sin(phase * 0.35 + headLook * 6) * 0.5 : 0;
      neck.rotation.x = working ? 0.3 : 0;
      // Arms swing against the legs; working, the right arm strikes and the left holds the piece.
      carried.visible = walking && carryKind !== null && !calling;
      if (seated) {
        legs[0].hip.rotation.x = legs[1].hip.rotation.x = -1.45;
        legs[0].knee.rotation.x = legs[1].knee.rotation.x = 1.45;
        body.position.y = 0;
        chest.rotation.x = 0;
        for (const a of arms) {
          a.shoulder.rotation.set(-0.9, 0, 0);
          a.elbow.rotation.set(-0.5, 0, 0);
        }
        neck.rotation.y = Math.sin(phase * 0.3) * 0.4;
        // F12: slumped, head down, perhaps a hand to the head; or sitting up straight.
        if (feeling === 'bad') {
          chest.rotation.x = 0.35;
          neck.rotation.set(0.5, 0, 0);
          if (handToHead) {
            arms[1].shoulder.rotation.set(-2.5, 0, -0.3);
            arms[1].elbow.rotation.set(-1.9, 0, 0);
          }
        } else if (feeling === 'good') {
          chest.rotation.x = -0.08;
          neck.rotation.set(-0.1, 0, 0);
        }
      } else if (calling) {
        arms[1].shoulder.rotation.set(0, 0, 2.7);
        arms[1].elbow.rotation.set(0, 0, 0.3);
        arms[0].shoulder.rotation.set(0, 0, -0.1);
        arms[0].elbow.rotation.set(-0.4, 0, 0);
      } else if (walking && carryKind === 'plank') {
        // The right hand steadies the plank on the shoulder.
        arms[1].shoulder.rotation.set(-0.2, 0, 2.3);
        arms[1].elbow.rotation.set(0, 0, 1.4);
        arms[0].shoulder.rotation.set(-s * 0.5, 0, -0.08);
        arms[0].elbow.rotation.set(-0.3, 0, 0);
      } else if (walking && carryKind === 'box') {
        arms[0].shoulder.rotation.set(0, 0, -0.12);
        arms[0].elbow.rotation.set(0, 0, 0);
        arms[1].shoulder.rotation.set(s * 0.5, 0, 0.08);
        arms[1].elbow.rotation.set(-0.3, 0, 0);
      } else if (walking) {
        arms[0].shoulder.rotation.set(-s * 0.5, 0, -0.08);
        arms[1].shoulder.rotation.set(s * 0.5, 0, 0.08);
        arms[0].elbow.rotation.set(-0.25 - Math.max(0, s) * 0.3, 0, 0);
        arms[1].elbow.rotation.set(-0.25 - Math.max(0, -s) * 0.3, 0, 0);
      } else if (working) {
        const strike = Math.max(0, Math.sin(phase));
        arms[1].shoulder.rotation.set(-1.2 - strike * 0.9, 0, 0.1);
        arms[1].elbow.rotation.set(-0.8 + strike * 0.6, 0, 0);
        arms[0].shoulder.rotation.set(-0.9, 0, -0.15);
        arms[0].elbow.rotation.set(-0.7, 0, 0);
      } else {
        const breathe = Math.sin(phase) * 0.03;
        arms[0].shoulder.rotation.set(breathe, 0, -0.1);
        arms[1].shoulder.rotation.set(breathe, 0, 0.1);
        arms[0].elbow.rotation.set(-0.15, 0, 0);
        arms[1].elbow.rotation.set(-0.15, 0, 0);
      }
      if (tool) tool.visible = working && !walking && !calling;
    },
    callOut(on) {
      calling = on;
    },
    sit() {
      seated = true;
    },
    kneel() {
      kneeling = true;
      seated = true;
    },
    mood(next, hand = false) {
      feeling = next;
      handToHead = hand;
    },
  };
}

/** Raises one arm, for the person calling out (the bubble shows what they say). */
export function raiseArm(f: Figure): void {
  f.callOut(true);
}

export function lowerArm(f: Figure): void {
  f.callOut(false);
}

// ── Site life: trucks, stores and scaffolding ───────────────────────────────────────────────────────

export type TruckKind = 'dump' | 'mixer' | 'flatbed';

export interface Truck {
  readonly group: THREE.Group;
  /** Drives the loop: in through the gate, to `stop`, waits, and out again. */
  update(dt: number): void;
}

const WHEEL = new THREE.CylinderGeometry(0.5, 0.5, 0.4, 16).rotateZ(Math.PI / 2);

/** A truck with its driver in the cab: a tipper, a concrete mixer whose drum turns, or a flatbed with pallets. */
export function createTruck(
  l: Layout,
  pal: Palette,
  kind: TruckKind,
  stop: { x: number; z: number },
  offset: number,
): Truck {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const paint = kind === 'mixer' ? pal.white : kind === 'dump' ? pal.machine : pal.container;
  // Chassis and cab (the truck faces +z in its own frame; the cab is at the front).
  body.add(block(pal.dark, -1.1, 1.1, 0.5, 0.9, -3.4, 3.2));
  body.add(block(paint, -1.2, 1.2, 0.9, 3.0, 1.6, 3.3));
  body.add(block(pal.glass, -1.1, 1.1, 2.0, 2.8, 3.3, 3.32, false));
  for (const side of [-1, 1])
    body.add(block(pal.glass, side * 1.2 - 0.01, side * 1.2 + 0.01, 2.0, 2.7, 1.9, 3.1, false));
  const driver = createFigure(pal, 'worker');
  driver.sit();
  driver.group.position.set(-0.5, 1.05, 2.4);
  driver.group.scale.setScalar(0.95);
  body.add(driver.group);
  let drum: THREE.Mesh | null = null;
  if (kind === 'dump') {
    body.add(block(pal.machine, -1.2, 1.2, 0.9, 2.4, -3.4, 1.4));
    body.add(block(pal.earth, -1.05, 1.05, 2.0, 2.45, -3.2, 1.2, false));
  } else if (kind === 'mixer') {
    drum = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 3.8, 16, 1).rotateX(Math.PI / 2 - 0.18), pal.fresh);
    drum.position.set(0, 2.1, -1.0);
    drum.castShadow = true;
    body.add(drum);
    for (let i = 0; i < 6; i++) {
      const fin = block(pal.crane, -0.05, 0.05, 1.12, 1.2, -0.2, 0.2, false);
      fin.rotation.z = (i * Math.PI) / 3;
      drum.add(fin);
    }
  } else {
    body.add(block(pal.wood, -1.2, 1.2, 0.9, 1.05, -3.4, 1.4));
    for (const [x, z] of [
      [-0.6, -2.4],
      [0.6, -2.4],
      [-0.6, -0.9],
      [0.6, -0.9],
      [0, 0.5],
    ]) {
      body.add(block(pal.wood, x - 0.55, x + 0.55, 1.05, 1.2, z - 0.55, z + 0.55));
      body.add(block(pal.inner, x - 0.5, x + 0.5, 1.2, 1.9, z - 0.5, z + 0.5));
    }
  }
  const wheels: THREE.Mesh[] = [];
  for (const z of [-2.6, -1.4, 2.3]) {
    for (const x of [-1.05, 1.05]) {
      const w = new THREE.Mesh(WHEEL, pal.dark);
      w.position.set(x, 0.5, z);
      w.castShadow = true;
      body.add(w);
      wheels.push(w);
    }
  }
  // The loop: from the street through the gate to the stop, wait, back out and along the street.
  const street = streetLanes(l).near;
  const path = [
    { x: l.plot.x0 - 30, z: street },
    { x: l.gate.x, z: street },
    { x: l.gate.x, z: l.plot.z1 - 4 },
    { x: stop.x, z: stop.z },
  ];
  const legs: number[] = [];
  for (let i = 1; i < path.length; i++) legs.push(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
  const length = legs.reduce((a, b) => a + b, 0);
  const SPEED = 4;
  const WAIT = 14;
  const cycle = (2 * length) / SPEED + WAIT + 10;
  let time = offset * cycle;
  const at = (d: number) => {
    let left = d;
    for (let i = 0; i < legs.length; i++) {
      if (left <= legs[i]) {
        const a = path[i];
        const b = path[i + 1];
        const t = left / legs[i];
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, heading: Math.atan2(b.x - a.x, b.z - a.z) };
      }
      left -= legs[i];
    }
    const a = path[path.length - 2];
    const b = path[path.length - 1];
    return { x: b.x, z: b.z, heading: Math.atan2(b.x - a.x, b.z - a.z) };
  };
  return {
    group,
    update(dt) {
      time = (time + dt) % cycle;
      const inT = length / SPEED;
      let d: number;
      let reverse = false;
      if (time < inT) d = time * SPEED;
      else if (time < inT + WAIT) d = length;
      else if (time < 2 * inT + WAIT) {
        d = length - (time - inT - WAIT) * SPEED;
        reverse = true;
      } else d = -1;
      group.visible = d >= 0;
      if (d < 0) return;
      const p = at(d);
      group.position.set(p.x, 0, p.z);
      group.rotation.y = p.heading;
      const moving = d > 0 && d < length;
      for (const w of wheels) w.rotation.x += (moving ? (reverse ? -1 : 1) : 0) * dt * SPEED * 2;
      if (drum) drum.rotation.z += dt * 1.5;
      driver.animate(dt, 0, false);
    },
  };
}

/** The yard's fixed kit: material stores, toilets, a skip, a sign at the gate and floodlight masts. */
export function buildYard(l: Layout, pal: Palette): THREE.Group {
  const g = new THREE.Group();
  const p = l.plot;
  const b = l.building;
  // Pallets of blocks and stacks of formwork and rebar along the west side of the yard.
  const sx = p.x0 + 9;
  for (let i = 0; i < 4; i++) {
    const z = p.z1 - 3 - i * 2.2;
    g.add(block(pal.wood, sx, sx + 1.2, 0, 0.15, z - 0.5, z + 0.5));
    g.add(block(pal.fresh, sx + 0.05, sx + 1.15, 0.15, 0.95 + (i % 2) * 0.3, z - 0.45, z + 0.45));
    for (let k = 0; k < 3; k++)
      g.add(block(pal.dark, sx + 0.04, sx + 1.16, 0.4 + k * 0.22, 0.41 + k * 0.22, z - 0.46, z + 0.46, false));
  }
  for (let i = 0; i < 5; i++)
    g.add(block(pal.crane, sx + 2, sx + 4.4, i * 0.06, i * 0.06 + 0.05, p.z1 - 12, p.z1 - 10.8, false));
  for (let i = 0; i < 12; i++) {
    const rebar = block(pal.rust, -3, 3, -0.02, 0.02, -0.02, 0.02, false);
    rebar.position.set(sx + 3.3, 0.1 + (i % 3) * 0.05, p.z1 - 7 + i * 0.08);
    rebar.rotation.y = Math.PI / 2;
    g.add(rebar);
  }
  // Two site toilets and a skip by the fence at the back of the yard.
  for (const [i, x] of [p.x0 + 14, p.x0 + 15.3].entries()) {
    g.add(block(i ? pal.toiletBlue : pal.toiletGreen, x - 0.6, x + 0.6, 0, 2.3, p.z1 - 1.8, p.z1 - 0.6));
  }
  g.add(block(pal.machine, b.x1 - 6, b.x1 - 1.5, 0, 1.4, p.z1 - 3.2, p.z1 - 1.0));
  g.add(block(pal.dark, b.x1 - 5.8, b.x1 - 1.7, 1.2, 1.45, p.z1 - 3.0, p.z1 - 1.2, false));
  // The site sign by the gate, and floodlight masts at two corners.
  const sign = block(
    pal.white,
    l.gate.x - l.gate.width / 2 - 3.2,
    l.gate.x - l.gate.width / 2 - 0.4,
    1.0,
    2.6,
    p.z1 + 0.05,
    p.z1 + 0.12,
  );
  g.add(sign);
  g.add(
    block(
      pal.vest,
      l.gate.x - l.gate.width / 2 - 3.2,
      l.gate.x - l.gate.width / 2 - 0.4,
      2.3,
      2.6,
      p.z1 + 0.12,
      p.z1 + 0.14,
      false,
    ),
  );
  for (const [x, z] of [
    [p.x0 + 1, p.z0 + 1],
    [p.x1 - 1, p.z1 - 1],
  ]) {
    g.add(block(pal.post, x - 0.08, x + 0.08, 0, 9, z - 0.08, z + 0.08));
    g.add(block(pal.inner, x - 0.5, x + 0.5, 8.6, 9.2, z - 0.2, z + 0.2, false));
  }
  return g;
}

/** Scaffolding on the facades while the envelope goes on: standards, ledgers and planks at each floor. */
export function buildScaffold(l: Layout, s: SiteState, pal: Palette): THREE.Group {
  const g = new THREE.Group();
  if (s.part !== 'envelope' && !(s.part === 'frame' && s.progress > 0.7)) return g;
  const b = l.building;
  const top = Math.max(1, slabs(s)) * l.fh + 1;
  const off = 1.1;
  const sides: [number, number, number, number][] = [
    [b.x0 - 1, b.z1 + off, b.x1 + 1, b.z1 + off],
    [b.x1 + off, b.z0 - 1, b.x1 + off, b.z1 + 1],
    [b.x0 - off, b.z0 - 1, b.x0 - off, b.z1 + 1],
  ];
  for (const [x0, z0, x1, z1] of sides) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.round(len / 2.5);
    const nx = (z1 - z0) / len;
    const nz = -(x1 - x0) / len;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const z = z0 + ((z1 - z0) * i) / n;
      for (const k of [0, 0.75]) {
        const px = x + nx * k;
        const pz = z + nz * k;
        g.add(block(pal.post, px - 0.03, px + 0.03, 0, top, pz - 0.03, pz + 0.03, false));
      }
    }
    for (let y = 2; y <= top; y += 2) {
      for (const k of [0, 0.75]) {
        const ledger = block(pal.post, -len / 2, len / 2, -0.025, 0.025, -0.025, 0.025, false);
        ledger.position.set((x0 + x1) / 2 + nx * k, y, (z0 + z1) / 2 + nz * k);
        ledger.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
        g.add(ledger);
      }
      const plank = block(pal.wood, -len / 2, len / 2, -0.03, 0.03, -0.35, 0.35, false);
      plank.position.set((x0 + x1) / 2 + nx * 0.375, y - 0.03, (z0 + z1) / 2 + nz * 0.375);
      plank.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      g.add(plank);
    }
  }
  return g;
}

// ── The street, the concrete pump and dust ──────────────────────────────────────────────────────────

/** The two lanes and the pavement in front of the site (the trucks use the near lane too). */
export const streetLanes = (l: Layout) => ({ near: l.plot.z1 + 7.5, far: l.plot.z1 + 12.5, walk: l.plot.z1 + 1.5 });

export interface StreetLife {
  readonly group: THREE.Group;
  update(dt: number): void;
}

const CAR_COLOURS = [0xb3261a, 0x2f4a68, 0xd9d6cf, 0x2b2b2b, 0x6b7a5a, 0x8a8a8a, 0x1f5f8a, 0xc8a96a];

/** Cars in both lanes and people walking on the pavement, all the time, so the site sits in a living city. */
export function createStreetLife(l: Layout, pal: Palette): StreetLife {
  const group = new THREE.Group();
  const lanes = streetLanes(l);
  const span = 160;
  const cars: { g: THREE.Group; dir: number; speed: number; wheels: THREE.Mesh[] }[] = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({
      color: CAR_COLOURS[i % CAR_COLOURS.length],
      roughness: 0.35,
      metalness: 0.5,
    });
    g.add(block(paint, -0.9, 0.9, 0.35, 1.0, -2.2, 2.2));
    g.add(block(paint, -0.85, 0.85, 1.0, 1.5, -1.1, 0.9));
    g.add(block(pal.glass, -0.86, 0.86, 1.02, 1.45, 0.9, 0.92, false));
    g.add(block(pal.glass, -0.87, 0.87, 1.05, 1.42, -1.0, 0.8, false));
    g.add(block(pal.panelOn, -0.75, -0.45, 0.6, 0.75, 2.2, 2.22, false));
    g.add(block(pal.panelOn, 0.45, 0.75, 0.6, 0.75, 2.2, 2.22, false));
    g.add(block(pal.red, -0.75, 0.75, 0.65, 0.75, -2.22, -2.2, false));
    const wheels: THREE.Mesh[] = [];
    for (const z of [-1.4, 1.4]) {
      for (const x of [-0.85, 0.85]) {
        const w = new THREE.Mesh(WHEEL, pal.dark);
        w.scale.setScalar(0.65);
        w.position.set(x, 0.33, z);
        g.add(w);
        wheels.push(w);
      }
    }
    const dir = i % 2 === 0 ? 1 : -1;
    g.position.set(-span / 2 + ((i * 37) % span), 0, dir > 0 ? lanes.near : lanes.far);
    g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(g);
    cars.push({ g, dir, speed: 7 + (i % 3) * 1.5, wheels });
  }
  const people: { f: Figure; dir: number; speed: number; z: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const f = createFigure(pal, 'civilian');
    const dir = i % 2 === 0 ? 1 : -1;
    const z = lanes.walk + (dir > 0 ? -0.5 : 0.5);
    f.group.position.set(-span / 4 + ((i * 23) % (span / 2)), 0.04, z);
    f.group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(f.group);
    people.push({ f, dir, speed: 1.1 + (i % 4) * 0.15, z });
  }
  return {
    group,
    update(dt) {
      for (const c of cars) {
        let x = c.g.position.x + c.dir * c.speed * dt;
        if (x > span / 2) x -= span;
        if (x < -span / 2) x += span;
        c.g.position.x = x;
        for (const w of c.wheels) w.rotation.x += c.speed * dt * 3;
      }
      for (const p of people) {
        let x = p.f.group.position.x + p.dir * p.speed * dt;
        if (x > span / 4) x -= span / 2;
        if (x < -span / 4) x += span / 2;
        p.f.group.position.x = x;
        p.f.animate(dt, p.speed, false);
      }
    },
  };
}

export interface Pump {
  readonly group: THREE.Group;
  /** Reaches the boom over the edge to the slab at `slabTop` and pours; the operator works its remote. */
  update(dt: number, slabTop: number): void;
}

/** A truck-mounted concrete pump at the front of the building, its boom folded out over the slab being cast. */
export function createPump(l: Layout, pal: Palette): Pump {
  const group = new THREE.Group();
  const cx = (l.building.x0 + l.building.x1) / 2;
  const base = { x: cx - 4, z: l.building.z1 + 4.5 };
  group.position.set(base.x, 0, base.z);
  group.add(block(pal.dark, -1.1, 1.1, 0.5, 0.9, -4, 3.2));
  group.add(block(pal.white, -1.2, 1.2, 0.9, 3.0, 1.6, 3.3));
  group.add(block(pal.glass, -1.1, 1.1, 2.0, 2.8, 3.3, 3.32, false));
  group.add(block(pal.machine, -1.2, 1.2, 0.9, 2.0, -4, 1.4));
  // Outriggers on the ground.
  for (const [x, z] of [
    [-3, -3],
    [3, -3],
    [-3, 1],
    [3, 1],
  ]) {
    group.add(block(pal.machine, Math.min(0, x), Math.max(0, x), 0.9, 1.1, z - 0.15, z + 0.15, false));
    group.add(block(pal.dark, x - 0.3, x + 0.3, 0, 0.9, z - 0.3, z + 0.3));
  }
  for (const z of [-2.6, -1.4, 2.3]) {
    for (const x of [-1.05, 1.05]) {
      const w = new THREE.Mesh(WHEEL, pal.dark);
      w.position.set(x, 0.5, z);
      group.add(w);
    }
  }
  // The boom: a turret and three sections, then a hose hanging into the formwork.
  const turret = new THREE.Group();
  turret.position.set(0, 2.1, -1.5);
  group.add(turret);
  turret.add(block(pal.machine, -0.7, 0.7, 0, 0.8, -0.7, 0.7));
  const seg = (parent: THREE.Object3D, len: number) => {
    const j = new THREE.Group();
    parent.add(j);
    j.add(block(pal.machine, -0.18, 0.18, -0.18, 0.18, 0, len));
    j.add(block(pal.dark, 0.18, 0.24, -0.08, 0.08, 0, len, false));
    return j;
  };
  const s1 = seg(turret, 9);
  s1.position.y = 0.8;
  const s2 = seg(s1, 8);
  s2.position.z = 9;
  const s3 = seg(s2, 6);
  s3.position.z = 8;
  const hose = new THREE.Group();
  hose.position.z = 6;
  s3.add(hose);
  const tube = block(pal.dark, -0.1, 0.1, -3, 0, -0.1, 0.1, false);
  hose.add(tube);
  const operator = createFigure(pal, 'worker');
  operator.group.position.set(2.2, 0, 2);
  operator.group.rotation.y = Math.PI;
  group.add(operator.group);
  let time = 0;
  // Aim: over the front edge towards the middle of the slab.
  turret.rotation.y = Math.PI;
  return {
    group,
    update(dt, slabTop) {
      time += dt;
      // Fold the boom so its tip stands about 4 m above the slab, 10 m into the building.
      const rise = Math.max(0, slabTop + 4 - 2.9);
      const reach = 12;
      const a1 = Math.atan2(rise + 6, reach * 0.6);
      s1.rotation.x = -a1;
      s2.rotation.x = a1 * 0.9 + Math.sin(time * 0.4) * 0.03;
      s3.rotation.x = a1 * 0.6 + 0.4 + Math.sin(time * 0.5) * 0.04;
      hose.rotation.x = -(s1.rotation.x + s2.rotation.x + s3.rotation.x);
      turret.rotation.y = Math.PI + Math.sin(time * 0.2) * 0.12;
      operator.animate(dt, 0, true);
    },
  };
}

/** Puffs of dust that rise and fade: from the excavator's bucket and from truck wheels on the gravel. */
export interface Dust {
  readonly group: THREE.Group;
  puff(x: number, y: number, z: number): void;
  /** `wind` in m/s carries the puffs towards +x. */
  update(dt: number, wind?: number): void;
}

const PUFF = new THREE.SphereGeometry(0.5, 8, 6);

export function createDust(): Dust {
  const group = new THREE.Group();
  const pool: { m: THREE.Mesh; mat: THREE.MeshStandardMaterial; age: number; vx: number; vz: number }[] = [];
  for (let i = 0; i < 40; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xb8a58a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      roughness: 1,
    });
    const m = new THREE.Mesh(PUFF, mat);
    m.visible = false;
    group.add(m);
    pool.push({ m, mat, age: 9, vx: 0, vz: 0 });
  }
  let next = 0;
  return {
    group,
    puff(x, y, z) {
      const p = pool[next];
      next = (next + 1) % pool.length;
      p.age = 0;
      p.vx = (Math.random() - 0.5) * 0.6;
      p.vz = (Math.random() - 0.5) * 0.6;
      p.m.position.set(x + (Math.random() - 0.5), y, z + (Math.random() - 0.5));
      p.m.visible = true;
    },
    update(dt, wind = 0) {
      for (const p of pool) {
        if (!p.m.visible) continue;
        p.age += dt;
        const t = p.age / 3;
        if (t >= 1) {
          p.m.visible = false;
          continue;
        }
        p.m.position.x += (p.vx + wind * 0.25) * dt;
        p.m.position.z += p.vz * dt;
        p.m.position.y += 0.5 * dt;
        p.m.scale.setScalar(0.6 + t * 2.2);
        p.mat.opacity = 0.35 * (1 - t);
      }
    },
  };
}

// ── Wind and the archaeological dig ─────────────────────────────────────────────────────────────────

export interface WindGear {
  readonly group: THREE.Group;
  /** Shows the wind: `speed` in m/s, blowing towards +x. */
  update(dt: number, speed: number): void;
}

/** A windsock and a flag on two poles by the gate, so the student sees the wind rise before the crane stops. */
export function createWindGear(l: Layout, pal: Palette): WindGear {
  const group = new THREE.Group();
  const x = l.gate.x - l.gate.width / 2 - 6;
  const z = l.plot.z1 - 1;
  group.add(block(pal.post, x - 0.05, x + 0.05, 0, 6, z - 0.05, z + 0.05));
  const sockPivot = new THREE.Group();
  sockPivot.position.set(x, 6, z);
  group.add(sockPivot);
  const sock = new THREE.Group();
  sockPivot.add(sock);
  // Five rings, red and white, getting narrower: a cone along +x from the pivot.
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3 - i * 0.045, 0.34 - i * 0.045, 0.45, 12, 1, true).rotateZ(Math.PI / 2),
      i % 2 ? pal.white : pal.red,
    );
    (ring.material as THREE.Material).side = THREE.DoubleSide;
    ring.position.x = 0.25 + i * 0.45;
    sock.add(ring);
  }
  const fx = x + 3;
  group.add(block(pal.post, fx - 0.04, fx + 0.04, 0, 7, z - 0.04, z + 0.04));
  const flag = new THREE.Group();
  flag.position.set(fx, 6.6, z);
  group.add(flag);
  const cloth: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const strip = block(i % 2 ? pal.vest : pal.white, i * 0.25, (i + 1) * 0.25, -0.4, 0.4, -0.01, 0.01, false);
    flag.add(strip);
    cloth.push(strip);
  }
  let time = 0;
  return {
    group,
    update(dt, speed) {
      time += dt;
      const fill = Math.min(1, speed / 15);
      // The sock hangs at no wind and stands straight out at 15 m/s; it flutters more as the wind rises.
      sock.rotation.z = -(1 - fill) * 1.3 + Math.sin(time * (3 + speed * 0.4)) * 0.05 * fill;
      sock.rotation.y = Math.sin(time * 1.3) * 0.15 * (1 - fill * 0.5);
      for (const [i, strip] of cloth.entries()) {
        const wave = Math.sin(time * (2 + speed * 0.5) - i * 0.9) * (0.05 + 0.25 * fill);
        strip.position.z = wave * (i / 5);
        strip.position.y = -(1 - fill) * i * 0.18;
      }
    },
  };
}

export interface Dig {
  readonly group: THREE.Group;
  /** Places the dig on the pit floor and works the archaeologists. */
  update(dt: number, pitDepth: number): void;
}

/** The archaeologists' dig in a corner of the pit: medieval wall remains, a grid of pegs and string, a tent and three people with trowels. */
export function createDig(l: Layout, pal: Palette): Dig {
  const group = new THREE.Group();
  // In the far corner from the excavator, which works at the pit's west end.
  const x0 = l.pit.x1 - 10;
  const z0 = l.pit.z0 + 2.5;
  const w = 7;
  const d = 5;
  // Old wall courses showing in the clay.
  const stone = new THREE.MeshStandardMaterial({ color: 0x8c8274, roughness: 1 });
  for (let i = 0; i < 9; i++) {
    const sx = x0 + 1 + i * 0.6;
    group.add(block(stone, sx, sx + 0.5, 0, 0.25 + (i % 3) * 0.08, z0 + 2, z0 + 2.4));
  }
  for (let i = 0; i < 5; i++) {
    const sz = z0 + 0.6 + i * 0.6;
    group.add(block(stone, x0 + 1, x0 + 1.4, 0, 0.2 + (i % 2) * 0.1, sz, sz + 0.5));
  }
  // Pegs and string around the dig.
  for (const [px, pz] of [
    [x0, z0],
    [x0 + w, z0],
    [x0 + w, z0 + d],
    [x0, z0 + d],
  ])
    group.add(block(pal.wood, px - 0.03, px + 0.03, 0, 0.5, pz - 0.03, pz + 0.03, false));
  for (const [ax, az, bx, bz] of [
    [x0, z0, x0 + w, z0],
    [x0 + w, z0, x0 + w, z0 + d],
    [x0, z0 + d, x0 + w, z0 + d],
    [x0, z0, x0, z0 + d],
  ]) {
    const len = Math.hypot(bx - ax, bz - az);
    const line = block(pal.vest, -len / 2, len / 2, -0.008, 0.008, -0.008, 0.008, false);
    line.position.set((ax + bx) / 2, 0.45, (az + bz) / 2);
    line.rotation.y = -Math.atan2(bz - az, bx - ax);
    group.add(line);
  }
  // A white gazebo over part of the dig.
  const tx = x0 + w - 2.2;
  const tz = z0 + 1.6;
  for (const [px, pz] of [
    [-1.5, -1.5],
    [1.5, -1.5],
    [1.5, 1.5],
    [-1.5, 1.5],
  ])
    group.add(block(pal.post, tx + px - 0.04, tx + px + 0.04, 0, 2.3, tz + pz - 0.04, tz + pz + 0.04, false));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.8, 4).rotateY(Math.PI / 4), pal.white);
  roof.position.set(tx, 2.7, tz);
  roof.castShadow = true;
  group.add(roof);
  // Three archaeologists kneeling with trowels, and a sieve on a stand.
  const people: Figure[] = [];
  for (const [px, pz, rot] of [
    [x0 + 2.2, z0 + 1.2, 0.3],
    [x0 + 4.2, z0 + 3.2, 2.6],
    [tx, tz, -1.2],
  ]) {
    const f = createFigure(pal, 'civilian');
    f.kneel();
    f.group.position.set(px, -0.45, pz);
    f.group.rotation.y = rot;
    group.add(f.group);
    people.push(f);
  }
  group.add(block(pal.wood, x0 + w - 1, x0 + w - 0.2, 0.8, 0.9, z0 + d - 1.2, z0 + d - 0.4, false));
  for (const [px, pz] of [
    [x0 + w - 0.95, z0 + d - 1.15],
    [x0 + w - 0.25, z0 + d - 0.45],
  ])
    group.add(block(pal.dark, px - 0.02, px + 0.02, 0, 0.8, pz - 0.02, pz + 0.02, false));
  return {
    group,
    update(dt, pitDepth) {
      group.position.y = -pitDepth;
      for (const f of people) f.animate(dt, 0, true);
    },
  };
}
