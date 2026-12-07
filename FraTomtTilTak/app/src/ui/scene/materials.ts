// Photo-scanned CC0 materials for the 3D card (story 2.4, decision 1). Sources and licences are in
// assets/textures/SOURCES.md. Each material is loaded once and shared; geometry carries UVs in
// metres (metricBox), so a texture tile always has its real size whatever the building's size.
// Story 2.12: the city's pavement, bark and leaves, and 2K colour and normal maps for the four facades
// on the high quality step (assets/textures/2k).

import * as THREE from 'three';
import type { System } from '../../engine/data/params';

/** A material folder under assets/textures, and the real size one texture tile covers, metres. */
interface Tile {
  readonly folder: string;
  readonly widthM: number;
  readonly heightM: number;
  readonly metal?: boolean;
}

/** The facade of each structural system (story 2.4, decision 1). */
export const FACADE: Record<System, Tile> = {
  // A glass-and-metal curtain wall: the texture holds 8 storeys of 4 m and 13 bays.
  steel: { folder: 'facade006', widthM: 20, heightM: 32, metal: true },
  // Precast concrete panels: punched windows are added as geometry.
  precast: { folder: 'concrete034', widthM: 6, heightM: 6 },
  // Cast-in-place, rendered.
  cast: { folder: 'plaster001', widthM: 5, heightM: 5 },
  // CLT behind vertical timber cladding.
  clt: { folder: 'woodsiding008', widthM: 3, heightM: 3 },
};

export const SURFACE = {
  roof: { folder: 'concrete034', widthM: 6, heightM: 6 },
  plot: { folder: 'gravel043', widthM: 4, heightM: 4 },
  grass: { folder: 'grass004', widthM: 5, heightM: 5 },
  street: { folder: 'asphalt031', widthM: 6, heightM: 6 },
  brick: { folder: 'facade018a', widthM: 16, heightM: 26, metal: true },
  glassBlock: { folder: 'facade001', widthM: 16, heightM: 28, metal: true },
  // Story 2.12: grey concrete paving stones on the pavements.
  pavement: { folder: 'pavingstones138', widthM: 2, heightM: 2 },
} as const satisfies Record<string, Tile>;

/** The tiles the plain scene of story 2.4 needs; the pavement comes with the city (story 2.12). */
const PLAIN: readonly Tile[] = [
  ...Object.values(FACADE),
  ...Object.values(SURFACE).filter(t => t !== SURFACE.pavement),
];

/** Facade folders that have 2K colour and normal maps for the high quality step (story 2.12). */
const HIGH_RES = new Set(Object.values(FACADE).map(t => t.folder));

/** Loads and caches the materials. One instance per view; `dispose` frees the GPU memory. */
export class Materials {
  private readonly loader = new THREE.TextureLoader();
  private readonly cache = new Map<string, THREE.MeshStandardMaterial>();
  private readonly loaded = new Map<string, THREE.Texture>();
  private readonly base = `${import.meta.env.BASE_URL}textures/`;
  /** 2K maps by their 1K url, once loaded; used while `high` is on. */
  private readonly highMaps = new Map<string, THREE.Texture>();
  private high = false;

  constructor(private readonly anisotropy: number) {}

  /** The maps a tile uses. */
  private static maps(tile: Tile): string[] {
    return ['color', 'normal', 'roughness', ...(tile.metal ? ['metalness'] : [])];
  }

  /**
   * Loads every map of the plain scene's materials; rejects if one file is missing or broken,
   * so the view can fail as a whole and the card shows its drawing instead (story 2.4).
   */
  preloadAll(): Promise<void> {
    return this.preload(PLAIN);
  }

  /** Loads every map of `tiles` (story 2.12 loads the city's this way, after the plain scene). */
  async preload(tiles: readonly Tile[]): Promise<void> {
    const urls = [...new Set(tiles.flatMap(t => Materials.maps(t).map(m => `${this.base}${t.folder}/${m}.jpg`)))];
    const textures = await Promise.all(urls.map(url => this.loader.loadAsync(url)));
    urls.forEach((url, i) => {
      this.loaded.set(url, textures[i]);
    });
  }

  /** A single texture under assets/textures (bark, leaves), loaded once and freed with the rest. */
  async texture(path: string, srgb = false): Promise<THREE.Texture> {
    const url = `${this.base}${path}`;
    const cached = this.loaded.get(url);
    if (cached) return cached;
    const t = await this.loader.loadAsync(url);
    t.anisotropy = this.anisotropy;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    this.loaded.set(url, t);
    return t;
  }

  /** Loads the 2K colour and normal maps of the four facades (story 2.12, high step only). */
  async preloadHigh(): Promise<void> {
    const urls = [...HIGH_RES].flatMap(folder => ['color', 'normal'].map(m => `${folder}/${m}.jpg`));
    const textures = await Promise.all(urls.map(u => this.loader.loadAsync(`${this.base}2k/${u}`)));
    urls.forEach((u, i) => {
      const t = textures[i];
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = this.anisotropy;
      if (u.endsWith('color.jpg')) t.colorSpace = THREE.SRGBColorSpace;
      this.highMaps.set(`${this.base}${u}`, t);
    });
  }

  /** Switches the facades between their 2K maps (when loaded) and the 1K ones. */
  useHigh(on: boolean): void {
    this.high = on;
    for (const [folder, m] of this.cache) {
      if (!HIGH_RES.has(folder)) continue;
      const pick = (name: string) => {
        const url = `${this.base}${folder}/${name}.jpg`;
        return (on && this.highMaps.get(url)) || this.loaded.get(url) || null;
      };
      m.map = pick('color');
      m.normalMap = pick('normal');
      m.needsUpdate = true;
    }
  }

  /** The material of a tile; textures repeat across geometry whose UVs are in tiles (metricBox). */
  get(tile: Tile): THREE.MeshStandardMaterial {
    const cached = this.cache.get(tile.folder);
    if (cached) return cached;
    const map = (name: string, srgb = false) => {
      const url = `${this.base}${tile.folder}/${name}.jpg`;
      const t = (this.high && this.highMaps.get(url)) || this.loaded.get(url) || this.loader.load(url);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = this.anisotropy;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const material = new THREE.MeshStandardMaterial({
      map: map('color', true),
      normalMap: map('normal'),
      roughnessMap: map('roughness'),
      ...(tile.metal ? { metalnessMap: map('metalness'), metalness: 1 } : {}),
    });
    this.cache.set(tile.folder, material);
    return material;
  }

  /** True for a shared material from this cache (the caller must not dispose it). */
  owns(material: THREE.Material): boolean {
    return [...this.cache.values()].includes(material as THREE.MeshStandardMaterial);
  }

  dispose(): void {
    for (const m of this.cache.values()) {
      for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap]) t?.dispose();
      m.dispose();
    }
    for (const t of this.loaded.values()) t.dispose();
    for (const t of this.highMaps.values()) t.dispose();
    this.cache.clear();
    this.loaded.clear();
    this.highMaps.clear();
  }
}

/**
 * A box whose UVs are in tiles of `tile`: each face's U runs over its width and V over its height in
 * metres ÷ the tile size, so one texture tile always covers its real size. Box face order is
 * +x, −x, +y, −y, +z, −z (four vertices each).
 */
export function metricBox(width: number, height: number, depth: number, tile: Tile): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(width, height, depth);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  // [face width, face height] in metres, per face.
  const faces: [number, number][] = [
    [depth, height],
    [depth, height],
    [width, depth],
    [width, depth],
    [width, height],
    [width, height],
  ];
  faces.forEach(([fw, fh], face) => {
    for (let v = face * 4; v < face * 4 + 4; v++)
      uv.setXY(v, (uv.getX(v) * fw) / tile.widthM, (uv.getY(v) * fh) / tile.heightM);
  });
  uv.needsUpdate = true;
  return g;
}

/** A flat ground patch, UVs in tiles. */
export function metricPlane(width: number, depth: number, tile: Tile): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(width, depth);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let v = 0; v < uv.count; v++)
    uv.setXY(v, (uv.getX(v) * width) / tile.widthM, (uv.getY(v) * depth) / tile.heightM);
  uv.needsUpdate = true;
  return g;
}
