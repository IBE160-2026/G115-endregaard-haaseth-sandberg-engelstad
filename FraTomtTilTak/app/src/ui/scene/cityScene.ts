// The city block in three.js (story 2.12): ground, streets, raised pavements, neighbouring buildings,
// street lights and trees, drawn from the plain layout in city.ts. It is loaded after the plain scene
// of story 2.4 and replaces that scene's surroundings once every file has arrived.
// Assets (CC0, see assets/textures/SOURCES.md): paving stones, bark and leaves from ambientCG, the
// street light from Poly Haven; trees are built here from a trunk and leaf cards.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { type CityLayout, KERB, type NeighbourFacade } from './city';
import { FACADE, type Materials, metricBox, metricPlane, SURFACE } from './materials';

const NEIGHBOUR_FACADE: Record<NeighbourFacade, (typeof SURFACE)[keyof typeof SURFACE] | typeof FACADE.steel> = {
  brick: SURFACE.brick,
  glassBlock: SURFACE.glassBlock,
  curtain: FACADE.steel,
};

/** Leaf cards per tree and their size, metres. */
const CARDS = 130;
const CARD = 0.85;

/** Everything the city needs from the network, loaded together (rejects if one file fails). */
export interface CityAssets {
  readonly lamp: THREE.Object3D;
  readonly bark: THREE.MeshStandardMaterial;
  readonly leaves: THREE.MeshStandardMaterial;
}

export async function loadCityAssets(mats: Materials): Promise<CityAssets> {
  const base = import.meta.env.BASE_URL;
  const [gltf, barkColor, barkNormal, leafColor, leafAlpha, leafNormal] = await Promise.all([
    new GLTFLoader().loadAsync(`${base}models/street_lamp_01/street_lamp_01.gltf`),
    mats.texture('bark014/color.jpg', true),
    mats.texture('bark014/normal.jpg'),
    mats.texture('leafset024/color.jpg', true),
    mats.texture('leafset024/opacity.jpg'),
    mats.texture('leafset024/normal.jpg'),
    mats.preload([SURFACE.pavement]),
  ]);
  for (const t of [barkColor, barkNormal]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 3);
  }
  gltf.scene.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
  });
  return {
    lamp: gltf.scene,
    bark: new THREE.MeshStandardMaterial({ map: barkColor, normalMap: barkNormal, roughness: 0.95 }),
    leaves: new THREE.MeshStandardMaterial({
      map: leafColor,
      alphaMap: leafAlpha,
      normalMap: leafNormal,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.8,
    }),
  };
}

/** A small deterministic random stream from a seed in [0, 1). */
function stream(seed: number): () => number {
  let s = Math.floor(seed * 2 ** 31) || 1;
  return () => {
    s = (s * 48_271) % 2_147_483_647;
    return s / 2_147_483_647;
  };
}

/** Builds the block. The caller frees it with building.ts's disposeScene. */
export function createCity(layout: CityLayout, mats: Materials, assets: CityAssets): THREE.Group {
  const group = new THREE.Group();
  group.name = 'city';
  const ground = new THREE.Mesh(metricPlane(600, 600, SURFACE.grass), mats.get(SURFACE.grass));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  for (const s of layout.streets) {
    const street = new THREE.Mesh(metricPlane(s.w, s.d, SURFACE.street), mats.get(SURFACE.street));
    street.rotation.x = -Math.PI / 2;
    street.position.set(s.x, 0.02, s.z);
    street.receiveShadow = true;
    group.add(street);
  }

  // Pavements as low boxes, so their sides are the kerbs.
  const paving = mats.get(SURFACE.pavement);
  for (const p of layout.pavements) {
    const pavement = new THREE.Mesh(metricBox(p.w, KERB, p.d, SURFACE.pavement), paving);
    pavement.position.set(p.x, KERB / 2, p.z);
    pavement.receiveShadow = true;
    group.add(pavement);
  }

  const roof = new THREE.MeshStandardMaterial({ color: 0x6f7276, roughness: 0.9 });
  const parapet = new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.7, metalness: 0.3 });
  for (const n of layout.neighbours) {
    const tile = NEIGHBOUR_FACADE[n.facade];
    const facade = mats.get(tile);
    const block = new THREE.Mesh(metricBox(n.w, n.h, n.d, tile), [facade, facade, roof, roof, facade, facade]);
    block.position.set(n.x, n.h / 2, n.z);
    block.castShadow = block.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(n.w + 0.3, 0.9, n.d + 0.3), parapet);
    rim.position.set(n.x, n.h + 0.45, n.z);
    rim.castShadow = true;
    group.add(block, rim);
  }

  for (const l of layout.lamps) {
    const lamp = assets.lamp.clone();
    lamp.position.set(l.x, KERB, l.z);
    lamp.rotation.y = l.rotY;
    group.add(lamp);
  }

  // Trees: one instanced trunk and one instanced set of leaf cards for the whole block.
  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.26, 1, 9),
    assets.bark,
    layout.trees.length,
  );
  const cards = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(CARD, CARD),
    assets.leaves,
    layout.trees.length * CARDS,
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const tint = new THREE.Color();
  layout.trees.forEach((t, i) => {
    const rnd = stream(t.seed);
    const trunkH = t.crownY - t.crown * 0.3;
    m.compose(new THREE.Vector3(t.x, KERB + trunkH / 2, t.z), q.identity(), new THREE.Vector3(1, trunkH, 1));
    trunks.setMatrixAt(i, m);
    for (let k = 0; k < CARDS; k++) {
      // A point in an upright ellipsoid crown, denser towards the outside so the crown reads as full.
      const u = rnd() * 2 * Math.PI;
      const v = Math.acos(2 * rnd() - 1);
      const r = t.crown * (0.55 + 0.45 * Math.cbrt(rnd()));
      const p = new THREE.Vector3(
        t.x + r * Math.sin(v) * Math.cos(u),
        KERB + t.crownY + r * 1.15 * Math.cos(v),
        t.z + r * Math.sin(v) * Math.sin(u),
      );
      e.set(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI);
      const s = 0.8 + rnd() * 0.5;
      m.compose(p, q.setFromEuler(e), new THREE.Vector3(s, s, s));
      cards.setMatrixAt(i * CARDS + k, m);
      cards.setColorAt(i * CARDS + k, tint.setHSL(0.26 + rnd() * 0.05, 0.35 + t.seed * 0.2, 0.55 + rnd() * 0.15));
    }
  });
  // Shadows follow the leaf cut-out, not the square card.
  cards.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    alphaMap: assets.leaves.alphaMap,
    alphaTest: 0.5,
  });
  trunks.castShadow = cards.castShadow = true;
  cards.receiveShadow = true;
  group.add(trunks, cards);
  return group;
}
