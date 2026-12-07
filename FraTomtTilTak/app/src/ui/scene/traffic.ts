// People and cars in the street (story 2.12, Oskar's choice A): built in code as correctly proportioned
// shapes with real materials, seen from the card's 80–130 m. They move along the fixed paths in city.ts,
// which never cross the plot, and stand still under reduced motion (the caller then never calls update).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { type CityLayout, KERB, type Path, pathLength, positionAt } from './city';

/** People per pavement route and cars per lane, and their speeds, m/s. */
const PEOPLE_PER_WALK = 3;
const CARS_PER_DRIVE = 3;
const WALK = 1.35;
/** Every car drives at the same speed, so cars sharing a lane never pass through each other. */
const DRIVE = 9;

const COATS = [0x2f4a3a, 0x2b3550, 0x5a3a2a, 0x6b6b6b, 0x1f1f22, 0x8a2f2f, 0xb8a27a];
const TROUSERS = [0x23272f, 0x2b3140, 0x3b3328, 0x4a4a4a];
const SKIN = [0xe0b494, 0xc89878, 0x8d5a3c, 0x5c3a24];
const PAINT = [0x1d3c5a, 0xe8e8e8, 0x9aa0a6, 0x141414, 0x7a1e1e, 0x2e4a3a, 0x3a3f46];

interface Mover {
  readonly object: THREE.Object3D;
  readonly path: Path;
  readonly speed: number;
  distance: number;
  /** The legs to swing (people only). */
  readonly legs?: readonly THREE.Object3D[];
}

export interface Traffic {
  readonly group: THREE.Group;
  /** Moves everyone `dt` seconds on. */
  update(dt: number): void;
}

/** Shared geometry and materials, so 18 people and 12 cars cost little. */
class Kit {
  readonly leg = new THREE.CapsuleGeometry(0.075, 0.72, 4, 8);
  readonly shoe = new RoundedBoxGeometry(0.11, 0.08, 0.27, 2, 0.03);
  readonly torso = new THREE.CapsuleGeometry(0.19, 0.5, 4, 12);
  readonly arm = new THREE.CapsuleGeometry(0.055, 0.58, 4, 8);
  readonly head = new THREE.SphereGeometry(0.11, 16, 12);
  readonly hair = new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  readonly body = new RoundedBoxGeometry(1.78, 0.7, 4.3, 4, 0.26);
  readonly cabin = new RoundedBoxGeometry(1.5, 0.55, 2.15, 4, 0.22);
  readonly roof = new RoundedBoxGeometry(1.46, 0.08, 1.85, 2, 0.04);
  readonly tyre = new THREE.TorusGeometry(0.26, 0.1, 8, 18);
  readonly rim = new THREE.CylinderGeometry(0.19, 0.19, 0.08, 14);
  readonly light = new RoundedBoxGeometry(0.06, 0.12, 0.32, 2, 0.03);
  readonly shoeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 });
  readonly hairMat = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.7 });
  readonly glass = new THREE.MeshPhysicalMaterial({ color: 0x26323e, metalness: 0.3, roughness: 0.03, clearcoat: 1 });
  readonly rubber = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.85 });
  readonly chrome = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 1, roughness: 0.25 });
  readonly headlight = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0.4 });
  private readonly cloths = new Map<number, THREE.Material>();
  private readonly paints = new Map<number, THREE.Material>();

  cloth(color: number): THREE.Material {
    return this.once(this.cloths, color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.92 }));
  }

  paint(color: number): THREE.Material {
    return this.once(
      this.paints,
      color,
      () =>
        new THREE.MeshPhysicalMaterial({
          color,
          metalness: 0.6,
          roughness: 0.32,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
        }),
    );
  }

  private once(map: Map<number, THREE.Material>, key: number, make: () => THREE.Material): THREE.Material {
    const found = map.get(key);
    if (found) return found;
    const made = make();
    map.set(key, made);
    return made;
  }
}

function person(kit: Kit, n: number): { object: THREE.Group; legs: THREE.Object3D[] } {
  const g = new THREE.Group();
  const coat = kit.cloth(COATS[n % COATS.length]);
  const trousers = kit.cloth(TROUSERS[(n * 3) % TROUSERS.length]);
  const skin = kit.cloth(SKIN[(n * 5) % SKIN.length]);
  const legs: THREE.Object3D[] = [];
  for (const x of [-0.1, 0.1]) {
    // A hip pivot, so the leg swings from the top.
    const hip = new THREE.Group();
    hip.position.set(x, 0.86, 0);
    const leg = new THREE.Mesh(kit.leg, trousers);
    leg.position.y = -0.4;
    const shoe = new THREE.Mesh(kit.shoe, kit.shoeMat);
    shoe.position.set(0, -0.82, 0.04);
    hip.add(leg, shoe);
    legs.push(hip);
    g.add(hip);
  }
  const torso = new THREE.Mesh(kit.torso, coat);
  torso.scale.set(1, 1, 0.62);
  torso.position.y = 1.2;
  g.add(torso);
  for (const x of [-0.25, 0.25]) {
    const arm = new THREE.Mesh(kit.arm, coat);
    arm.position.set(x, 1.13, 0);
    g.add(arm);
  }
  const head = new THREE.Mesh(kit.head, skin);
  head.scale.set(0.9, 1.1, 1);
  head.position.y = 1.66;
  const hair = new THREE.Mesh(kit.hair, kit.hairMat);
  hair.scale.set(0.92, 1.1, 1.02);
  hair.position.y = 1.67;
  g.add(head, hair);
  g.scale.setScalar(0.92 + ((n * 7) % 5) * 0.035);
  g.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  return { object: g, legs };
}

function car(kit: Kit, n: number): THREE.Group {
  const g = new THREE.Group();
  const paint = kit.paint(PAINT[n % PAINT.length]);
  const body = new THREE.Mesh(kit.body, paint);
  body.position.y = 0.6;
  const cabin = new THREE.Mesh(kit.cabin, kit.glass);
  cabin.position.set(0, 1.18, -0.3);
  const roof = new THREE.Mesh(kit.roof, paint);
  roof.position.set(0, 1.47, -0.35);
  g.add(body, cabin, roof);
  for (const [x, z] of [
    [0.82, 1.38],
    [-0.82, 1.38],
    [0.82, -1.38],
    [-0.82, -1.38],
  ]) {
    const tyre = new THREE.Mesh(kit.tyre, kit.rubber);
    tyre.rotation.y = Math.PI / 2;
    tyre.position.set(x, 0.36, z);
    const rim = new THREE.Mesh(kit.rim, kit.chrome);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(x * 1.04, 0.36, z);
    g.add(tyre, rim);
  }
  for (const x of [0.6, -0.6]) {
    const light = new THREE.Mesh(kit.light, kit.headlight);
    light.rotation.y = Math.PI / 2;
    light.position.set(x, 0.72, 2.14);
    g.add(light);
  }
  g.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  return g;
}

/** People on every pavement route and cars in every lane, spread out along their paths. */
export function createTraffic(layout: CityLayout): Traffic {
  const kit = new Kit();
  const group = new THREE.Group();
  group.name = 'traffic';
  const movers: Mover[] = [];
  let n = 0;
  const spread = (path: Path, count: number, i: number) => {
    return (pathLength(path) * (i + 0.37 * (n % 3))) / count;
  };
  for (const path of layout.walks) {
    for (let i = 0; i < PEOPLE_PER_WALK; i++, n++) {
      const { object, legs } = person(kit, n);
      movers.push({
        object,
        legs,
        path,
        speed: WALK * (0.85 + (n % 4) * 0.08),
        distance: spread(path, PEOPLE_PER_WALK, i),
      });
      group.add(object);
    }
  }
  for (const path of layout.drives) {
    for (let i = 0; i < CARS_PER_DRIVE; i++, n++) {
      const object = car(kit, n);
      movers.push({ object, path, speed: DRIVE, distance: spread(path, CARS_PER_DRIVE, i) });
      group.add(object);
    }
  }
  const place = (m: Mover) => {
    const p = positionAt(m.path, m.distance);
    m.object.position.set(p.x, m.legs ? KERB : 0.02, p.z);
    m.object.rotation.y = p.heading;
  };
  movers.forEach(place);
  return {
    group,
    update(dt: number): void {
      for (const m of movers) {
        m.distance += m.speed * dt;
        place(m);
        if (m.legs) {
          const swing = Math.sin(m.distance * 3.2) * 0.45;
          m.legs[0].rotation.x = swing;
          m.legs[1].rotation.x = -swing;
        }
      }
    },
  };
}
