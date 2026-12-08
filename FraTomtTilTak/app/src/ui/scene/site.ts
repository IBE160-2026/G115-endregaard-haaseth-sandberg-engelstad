// A working construction site on the 3D card (story 4.11, FR-18): the fence and site hut, the excavator,
// the tower crane, the scaffolding and the workers, following the run. What stands on the plot is plain
// data (`siteState`), tested without a DOM; the parts themselves are the walk-around prototype's
// (ui/walk/world.ts, story 4.12), placed so the building sits at the card's origin as story 4.10 draws it.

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
  disposeGeometry,
  type Excavator,
  type Figure,
  Palette,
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
export const SITE_PARTS = { crane: 'crane', excavator: 'excavator', scaffold: 'scaffold', workers: 'workers' } as const;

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
  /** Shows the site for a week. `perFigure` is the quality step's workers per figure. */
  set(site: CardSite, progress: BuildProgress, perFigure: number): void;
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
  let scaffold = new THREE.Group();
  let scaffoldKey = '';
  const scaffolding = new THREE.Group();
  const people = new THREE.Group();
  crane.group.name = SITE_PARTS.crane;
  excavator.group.name = SITE_PARTS.excavator;
  scaffolding.name = SITE_PARTS.scaffold;
  people.name = SITE_PARTS.workers;
  group.add(fixed, crane.group, excavator.group, scaffolding, people);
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
  }

  return {
    group,
    set(site, progress, perFigure) {
      group.visible = site.open;
      crane.group.visible = site.crane;
      excavator.group.visible = site.excavator;
      floorsUp = progress.skeleton;
      slabTop = progress.skeleton * l.fh;
      moving = site.active;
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
    dispose() {
      disposeGeometry(group);
      pal.dispose();
    },
  };
}
