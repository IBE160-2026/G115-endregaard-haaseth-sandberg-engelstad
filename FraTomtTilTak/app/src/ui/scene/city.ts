// The city block around the site (story 2.12), as plain data: where the streets, pavements, kerbs,
// neighbouring buildings, street lights and trees stand, the paths people and cars follow, and where
// the camera looks from. Pure and without three.js, so a test can check that nothing stands on the plot
// or between the camera and the student's building, for every concept.
//
// Axes as in building.ts: the site is centred on the origin, x along its width, z along its depth, and
// the main street runs along +z, the side the camera looks from. A side street runs along −x.

/** An axis-aligned box on the ground: centre x/z, size w (x) × d (z), height h (from the ground). */
export interface Block {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
}

export type NeighbourFacade = 'brick' | 'glassBlock' | 'curtain';

export interface Neighbour extends Block {
  readonly facade: NeighbourFacade;
}

/** A tree: trunk foot at x/z, crown as a sphere of radius `crown` centred at `crownY`. */
export interface Tree {
  readonly x: number;
  readonly z: number;
  readonly crownY: number;
  readonly crown: number;
  /** A number in [0, 1) that varies the tree's look, the same every time. */
  readonly seed: number;
}

/** A street light at x/z, its arm turned by `rotY` (radians) towards the street. */
export interface Lamp {
  readonly x: number;
  readonly z: number;
  readonly rotY: number;
}

/**
 * A route through `points` (x, z); movers wrap back to the first point at the end. Every route starts
 * and ends far from the site, so the wrap is never in view: routes that meet the corner turn into the
 * next street instead of ending there.
 */
export interface Path {
  readonly points: readonly (readonly [number, number])[];
}

export interface CityLayout {
  /** Asphalt (flat, at street level). */
  readonly streets: readonly Block[];
  /** Raised pavements (h is the kerb height). */
  readonly pavements: readonly Block[];
  readonly neighbours: readonly Neighbour[];
  readonly lamps: readonly Lamp[];
  readonly trees: readonly Tree[];
  readonly walks: readonly Path[];
  readonly drives: readonly Path[];
}

/** Kerb height, street and pavement widths, metres. */
export const KERB = 0.15;
const STREET = 14;
const PAVEMENT = 4;
/** How far the drawn city reaches from the site centre along the streets, metres. */
const REACH = 140;

/**
 * The block around a site of `siteW` × `siteD` metres. It depends only on the site (S10), never on the
 * concept, so it is built once.
 */
export function cityLayout(siteW: number, siteD: number): CityLayout {
  const hw = siteW / 2;
  const hd = siteD / 2;
  // Main street along +z: near pavement, asphalt, far pavement.
  const nearZ = hd + 1 + PAVEMENT / 2;
  const streetZ = hd + 1 + PAVEMENT + STREET / 2;
  const farZ = streetZ + STREET / 2 + PAVEMENT / 2;
  // Side street along −x, from far behind the site to the main street.
  const sideNearX = -(hw + 1 + PAVEMENT / 2);
  const sideX = -(hw + 1 + PAVEMENT + STREET / 2);
  const sideFarX = sideX - STREET / 2 - PAVEMENT / 2;
  const sideStart = -(hd + REACH * 0.6);
  // The side street's asphalt and pavements run up to the main street; the main street's near pavement
  // starts at the side street's near pavement, so cars never cross a pavement.
  const sideEnd = hd + 1 + PAVEMENT;
  const sideLen = sideEnd - sideStart;
  const sideMid = (sideStart + sideEnd) / 2;
  const mainFrom = -(hw + 1);
  const mainLen = REACH - mainFrom;
  const mainMid = (mainFrom + REACH) / 2;

  const streets: Block[] = [
    { x: 0, z: streetZ, w: REACH * 2, d: STREET, h: 0 },
    { x: sideX, z: sideMid, w: STREET, d: sideLen, h: 0 },
  ];
  const pavements: Block[] = [
    { x: mainMid, z: nearZ, w: mainLen, d: PAVEMENT, h: KERB },
    { x: 0, z: farZ, w: REACH * 2, d: PAVEMENT, h: KERB },
    { x: sideNearX, z: sideMid, w: PAVEMENT, d: sideLen, h: KERB },
    { x: sideFarX, z: sideMid, w: PAVEMENT, d: sideLen, h: KERB },
  ];

  // Neighbours behind the site, beyond the side street, and to the east behind the site's front line:
  // never on the camera's side (+z), so they frame the building without hiding it.
  const back = -(hd + 6);
  const neighbours: Neighbour[] = [
    { facade: 'brick', x: -hw + 9, z: back - 9, w: 18, d: 18, h: 22 },
    { facade: 'curtain', x: -hw + 33, z: back - 11, w: 24, d: 22, h: 30 },
    { facade: 'brick', x: hw - 4, z: back - 8, w: 16, d: 16, h: 16 },
    { facade: 'glassBlock', x: hw + 18, z: back - 12, w: 22, d: 24, h: 26 },
    { facade: 'brick', x: sideFarX - 2 - 11, z: -hd - 4, w: 22, d: 20, h: 18 },
    { facade: 'glassBlock', x: sideFarX - 2 - 13, z: hd - 14, w: 26, d: 14, h: 14 },
    { facade: 'curtain', x: sideFarX - 2 - 10, z: back - 30, w: 20, d: 22, h: 34 },
    { facade: 'brick', x: hw + 16, z: -hd + 4, w: 16, d: 12, h: 12 },
  ];

  // Street lights every 24 m on both pavements of the main street, and along the side street.
  const lamps: Lamp[] = [];
  for (let x = -REACH + 12; x <= REACH - 12; x += 24) {
    if (x > mainFrom + 2) lamps.push({ x, z: nearZ + PAVEMENT / 2 - 0.6, rotY: 0 });
    lamps.push({ x: x + 12, z: farZ - PAVEMENT / 2 + 0.6, rotY: Math.PI });
  }
  for (let z = sideEnd - 10; z > sideStart + 10; z -= 24) {
    lamps.push({ x: sideNearX - PAVEMENT / 2 + 0.6, z, rotY: -Math.PI / 2 });
  }

  // Trees: a row on the far pavement, and on the near pavement only beyond the site's ends, so no
  // crown stands in front of the building.
  const trees: Tree[] = [];
  let i = 0;
  const tree = (x: number, z: number) => {
    const seed = fract(Math.sin(++i * 12.9898) * 43758.5453);
    const crown = 2.4 + seed * 1.2;
    trees.push({ x, z, crown, crownY: 3.2 + crown, seed });
  };
  for (let x = -REACH + 18; x <= REACH - 18; x += 12) if (Math.abs(x % 24) > 1) tree(x, farZ + 0.4);
  for (let x = hw + 10; x <= REACH - 18; x += 12) tree(x, nearZ - 0.2);
  for (let z = sideEnd - 22; z > sideStart + 10; z -= 12) tree(sideFarX + 0.4, z);

  // People walk both ways on every pavement; cars drive on the right in both lanes of each street.
  const lane = STREET / 4;
  // Near pavements: round the corner between the side street and the main street. The side street's far
  // pavement crosses the main street to its far pavement.
  const walks: Path[] = [
    {
      points: [
        [sideNearX + 0.8, sideStart],
        [sideNearX + 0.8, nearZ - 0.8],
        [REACH, nearZ - 0.8],
      ],
    },
    {
      points: [
        [REACH, nearZ + 0.8],
        [sideNearX - 0.8, nearZ + 0.8],
        [sideNearX - 0.8, sideStart],
      ],
    },
    {
      points: [
        [-REACH, farZ - 0.8],
        [REACH, farZ - 0.8],
      ],
    },
    {
      points: [
        [REACH, farZ + 0.8],
        [-REACH, farZ + 0.8],
      ],
    },
    {
      points: [
        [sideFarX + 0.8, sideStart],
        [sideFarX + 0.8, farZ - 0.8],
        [-REACH, farZ - 0.8],
      ],
    },
    {
      points: [
        [-REACH, farZ + 0.8],
        [sideFarX - 0.8, farZ + 0.8],
        [sideFarX - 0.8, sideStart],
      ],
    },
  ];
  // Driving on the right: eastbound in the far lane, westbound in the near one. Side-street cars turn
  // right (west) onto the main street, and eastbound cars turn left into the side street.
  const drives: Path[] = [
    {
      points: [
        [-REACH, streetZ + lane],
        [REACH, streetZ + lane],
      ],
    },
    {
      points: [
        [REACH, streetZ - lane],
        [-REACH, streetZ - lane],
      ],
    },
    {
      points: [
        [sideX - lane, sideStart],
        [sideX - lane, streetZ - lane],
        [-REACH, streetZ - lane],
      ],
    },
    {
      points: [
        [-REACH, streetZ + lane],
        [sideX + lane, streetZ + lane],
        [sideX + lane, sideStart],
      ],
    },
  ];
  return { streets, pavements, neighbours, lamps, trees, walks, drives };
}

const fract = (n: number) => n - Math.floor(n);

/** A route's length, metres. */
export function pathLength(path: Path): number {
  let length = 0;
  for (let i = 1; i < path.points.length; i++) {
    const [x0, z0] = path.points[i - 1];
    const [x1, z1] = path.points[i];
    length += Math.hypot(x1 - x0, z1 - z0);
  }
  return length;
}

/** Where a mover is after `distance` metres along `path` (wrapping), and the direction it faces. */
export function positionAt(path: Path, distance: number): { x: number; z: number; heading: number } {
  let left = fract(distance / pathLength(path)) * pathLength(path);
  for (let i = 1; i < path.points.length; i++) {
    const [x0, z0] = path.points[i - 1];
    const [x1, z1] = path.points[i];
    const segment = Math.hypot(x1 - x0, z1 - z0);
    if (left <= segment || i === path.points.length - 1) {
      const t = segment ? Math.min(left / segment, 1) : 0;
      return { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, heading: Math.atan2(x1 - x0, z1 - z0) };
    }
    left -= segment;
  }
  const [x, z] = path.points[0];
  return { x, z, heading: 0 };
}

/** The camera's sway on the street side, radians: 0.65 ± 0.45 over about 3½ minutes (story 2.12). */
export const SWAY = { centre: 0.65, amplitude: 0.45, period: 210 };

/** The camera's angle round the site after `seconds` (0 under reduced motion). */
export function swayAngle(seconds: number): number {
  return SWAY.centre + SWAY.amplitude * Math.sin((2 * Math.PI * seconds) / SWAY.period);
}

/** The overview camera's vertical field of view, degrees (view3d.ts's lens outside walk mode). */
export const OVERVIEW_FOV = 32;

/** How far the roof reaches above the top floor, metres: the plant room in building.ts (the parapet is 1.1 m). */
export const ROOF_M = 2;

/** The camera rises this many metres per metre of distance, so it looks down on the site. */
const RISE = 0.32;

/** The highest point stays this share of the half-picture inside the top edge. */
const TOP_MARGIN = 0.08;

/** The highest point the overview must keep in the picture: the roof or the limit line, whichever is higher. */
export function frameTop(buildingM: number | null, limitM: number): number {
  return buildingM === null ? limitM : Math.max(buildingM + ROOF_M, limitM);
}

/**
 * Where the camera looks at and from how far, for a building of `heightM` on a plot (story 2.4's framing).
 * The camera backs off when `topM` (from frameTop) would otherwise reach the top edge of the picture.
 */
export function framing(
  heightM: number,
  plotWidthM: number,
  plotDepthM: number,
  topM = heightM,
): { targetY: number; distance: number } {
  const span = Math.max(plotWidthM, plotDepthM, heightM);
  const targetY = heightM * 0.42;
  // The top edge, less the margin, drops this many metres per metre away from the camera. The edge holds
  // the camera's horizontal right axis, so a point fits when it is below the edge at its depth.
  const halfFov = (OVERVIEW_FOV * Math.PI) / 360;
  const drop = Math.tan(Math.atan(RISE) - Math.atan(Math.tan(halfFov) * (1 - TOP_MARGIN)));
  // The farthest a top corner can lie behind the target, seen from any angle: half the plot's diagonal.
  const behind = Math.hypot(plotWidthM, plotDepthM) / 2;
  const fits = (topM - targetY + behind * drop) / (RISE - drop);
  return { targetY, distance: Math.max(span * 1.45 + 24, fits) };
}

/** The camera position at `angle` for a framing. */
export function cameraAt(angle: number, f: { targetY: number; distance: number }): [number, number, number] {
  return [Math.sin(angle) * f.distance, f.targetY + f.distance * RISE, Math.cos(angle) * f.distance];
}
