// A working construction site on the 3D card (story 4.11, FR-18): the fence and site hut, the excavator,
// the tower crane, the scaffolding and the workers, following the run. What stands on the plot is plain
// data (`siteState`), tested without a DOM; the parts themselves are the walk-around prototype's
// (ui/walk/world.ts, story 4.12), placed so the building sits at the card's origin as story 4.10 draws it.
// Oskar 2026-12-08: the trucks and the concrete pump come along, and people are the CC0 figures
// (ui/walk/people.ts, loaded by the view), which changes choice A of story 2.12 for people.

import * as THREE from 'three';
import type { Concept } from '../../engine/concept';
import {
  buildFence,
  buildHut,
  buildScaffold,
  buildYard,
  type Crane,
  createCrane,
  createExcavator,
  createFigure,
  createPump,
  createTruck,
  disposeGeometry,
  type Excavator,
  type Figure,
  Palette,
  type Pump,
  type Truck,
} from '../walk/world';
import type { BuildProgress } from './sceneState';
import {
  type CardSite,
  cardLayout,
  figureCount,
  ringLength,
  ringPoint,
  type Spot,
  toWalkSite,
  workerSpots,
} from './siteState';

/** Names of the site's groups, so tests and the view can find them. */
export const SITE_PARTS = {
  crane: 'crane',
  excavator: 'excavator',
  scaffold: 'scaffold',
  workers: 'workers',
  pump: 'pump',
  tipper: 'tipper',
  mixer: 'mixer',
  flatbed: 'flatbed',
} as const;

type TruckKind = 'dump' | 'mixer' | 'flatbed';

/** Which trucks drive to the site in a week: tippers while the pit is dug, the mixer for the frame, a flatbed after. */
export function trucksFor(progress: BuildProgress): TruckKind[] {
  if (progress.step === 'ground') return progress.ground === 'pit' ? ['dump'] : [];
  if (progress.step === 'frame') return ['mixer'];
  if (progress.step === 'envelope' || progress.step === 'interior') return ['flatbed'];
  return [];
}

/** Walking speed on the site, m/s. */
const WALK = 1.2;

interface Worker {
  readonly fig: Figure;
  spot: Spot;
  /** Where the figure is now. */
  x: number;
  z: number;
  y: number;
  /** Walking in from the gate to the loop, or out to the gate (then removed). */
  phase: 'arrive' | 'work' | 'leave';
}

export interface Site {
  readonly group: THREE.Group;
  /**
   * Shows the site for a week. `perFigure` is the quality step's workers per figure; `motion` is false on the
   * low step and under reduced motion, where people appear and go instead of walking.
   */
  set(site: CardSite, progress: BuildProgress, perFigure: number, motion?: boolean): void;
  /** Poses every figure once (after the CC0 bodies arrive, so a still card shows them standing). */
  pose(): void;
  /** Moves the crane, the excavator and the workers `dt` seconds on (only while it may move). */
  animate(dt: number): void;
  dispose(): void;
}

/** The site for one concept; the view makes a new one when the concept changes. */
export function createSite(concept: Concept): Site {
  const l = cardLayout(concept);
  const pal = new Palette();
  const group = new THREE.Group();
  const fixed = new THREE.Group();
  fixed.add(buildFence(l, pal), buildYard(l, pal));
  buildHut(fixed, l, pal);
  const crane: Crane = createCrane(l, pal);
  const excavator: Excavator = createExcavator(pal);
  excavator.group.position.set(l.pit.x0 + 4, 0, (l.pit.z0 + l.pit.z1) / 2 + 2);
  const pump: Pump = createPump(l, pal);
  pump.group.name = SITE_PARTS.pump;
  const cx = (l.building.x0 + l.building.x1) / 2;
  const front = l.building.z1;
  const trucks: { kind: TruckKind; truck: Truck }[] = [
    { kind: 'dump', truck: createTruck(l, pal, 'dump', { x: l.pit.x0 + 3, z: l.pit.z1 + 4 }, 0) },
    { kind: 'dump', truck: createTruck(l, pal, 'dump', { x: l.pit.x0 + 3, z: l.pit.z1 + 4 }, 0.5) },
    { kind: 'mixer', truck: createTruck(l, pal, 'mixer', { x: cx + 6, z: front + 4.5 }, 0.2) },
    { kind: 'flatbed', truck: createTruck(l, pal, 'flatbed', { x: cx - 7, z: front + 5 }, 0.6) },
  ];
  const truckName: Record<TruckKind, string> = {
    dump: SITE_PARTS.tipper,
    mixer: SITE_PARTS.mixer,
    flatbed: SITE_PARTS.flatbed,
  };
  for (const t of trucks) t.truck.group.name = truckName[t.kind];
  let driving: TruckKind[] = [];
  let scaffold = new THREE.Group();
  let scaffoldKey = '';
  const scaffolding = new THREE.Group();
  const people = new THREE.Group();
  crane.group.name = SITE_PARTS.crane;
  excavator.group.name = SITE_PARTS.excavator;
  scaffolding.name = SITE_PARTS.scaffold;
  people.name = SITE_PARTS.workers;
  group.add(fixed, crane.group, excavator.group, pump.group, scaffolding, people, ...trucks.map(t => t.truck.group));
  const workers: Worker[] = [];
  let slabTop = 0;
  let floorsUp = 0;
  let moving = false;
  const gate: [number, number] = [l.gate.x, l.gate.z];
  const b = l.building;

  const target = (w: Worker): [number, number, number] =>
    w.phase === 'leave'
      ? [gate[0], gate[1], 0]
      : w.spot.kind === 'top'
        ? [w.spot.x, w.spot.z, floorsUp * l.fh]
        : [...ringPoint(b, w.spot.t), 0];

  const place = (w: Worker) => {
    w.fig.group.position.set(w.x, w.y, w.z);
  };

  function snap(w: Worker): void {
    [w.x, w.z, w.y] = target(w);
    if (w.phase === 'arrive') w.phase = 'work';
    place(w);
    // A still card shows the figure in its pose (a CC0 body is otherwise in its T-pose).
    w.fig.animate(0, 0, w.spot.kind === 'top');
  }

  return {
    group,
    set(site, progress, perFigure, motion = true) {
      group.visible = site.open;
      crane.group.visible = site.crane;
      excavator.group.visible = site.excavator;
      floorsUp = progress.skeleton;
      slabTop = progress.skeleton * l.fh;
      moving = site.active && motion;
      // The pump stands by the frame; the trucks of the week take their place on their loop.
      pump.group.visible = site.open && progress.step === 'frame';
      if (pump.group.visible) pump.update(0, slabTop);
      driving = site.open ? trucksFor(progress) : [];
      for (const t of trucks) {
        if (driving.includes(t.kind)) t.truck.update(0);
        else t.truck.group.visible = false;
      }
      if (site.crane) crane.update(0, slabTop);
      const key = `${progress.step}:${progress.skeleton}:${Math.round(progress.percent / 10)}`;
      if (key !== scaffoldKey) {
        scaffoldKey = key;
        scaffolding.remove(scaffold);
        disposeGeometry(scaffold);
        scaffold = buildScaffold(l, toWalkSite(progress, site), pal);
        scaffolding.add(scaffold);
      }
      // Figures: keep those that stay, walk new ones in from the gate, walk the extra ones out.
      const want = figureCount(site.workers, perFigure);
      const staying = workers.filter(w => w.phase !== 'leave');
      for (const w of staying.slice(want)) w.phase = 'leave';
      for (let i = staying.length; i < want; i++) {
        const fig = createFigure(pal, 'worker');
        people.add(fig.group);
        const w: Worker = { fig, spot: { kind: 'ring', t: 0 }, x: gate[0], z: gate[1], y: 0, phase: 'arrive' };
        workers.push(w);
      }
      const spots = workerSpots(want, b, progress.step === 'frame' || progress.step === 'envelope');
      workers
        .filter(w => w.phase !== 'leave')
        .forEach((w, i) => {
          w.spot = spots[i];
        });
      if (!moving) {
        for (const w of workers.filter(w => w.phase === 'leave')) {
          people.remove(w.fig.group);
          workers.splice(workers.indexOf(w), 1);
        }
        for (const w of workers) snap(w);
      }
    },
    animate(dt) {
      if (!moving) return;
      crane.update(dt, slabTop);
      excavator.update(dt);
      if (pump.group.visible) pump.update(dt, slabTop);
      for (const t of trucks) if (driving.includes(t.kind)) t.truck.update(dt);
      const length = ringLength(b);
      for (const w of [...workers]) {
        if (w.phase === 'work' && w.spot.kind === 'ring') w.spot = { kind: 'ring', t: (w.spot.t + WALK * dt) % length };
        const [tx, tz, ty] = target(w);
        const dist = Math.hypot(tx - w.x, tz - w.z);
        const step = WALK * dt * (w.phase === 'work' ? 1 : 1.4);
        if (dist <= step || w.spot.kind === 'top') {
          w.x = tx;
          w.z = tz;
          w.y = ty;
          if (w.phase === 'leave') {
            people.remove(w.fig.group);
            workers.splice(workers.indexOf(w), 1);
            continue;
          }
          if (w.phase === 'arrive') w.phase = 'work';
        } else {
          w.x += ((tx - w.x) / dist) * step;
          w.z += ((tz - w.z) / dist) * step;
          w.fig.group.rotation.y = Math.atan2(tx - w.x, tz - w.z);
        }
        place(w);
        w.fig.animate(dt, w.spot.kind === 'top' ? 0 : WALK, w.spot.kind === 'top');
      }
    },
    pose() {
      for (const w of workers) w.fig.animate(0, 0, w.spot.kind === 'top');
    },
    dispose() {
      disposeGeometry(group);
      pal.dispose();
    },
  };
}
