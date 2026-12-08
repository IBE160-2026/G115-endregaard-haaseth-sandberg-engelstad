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
  type FigureKind,
  Palette,
} from '../walk/world';
import type { BuildProgress } from './sceneState';
import {
  type CardSite,
  cardLayout,
  type SceneCallOut,
  type Speaker,
  speakerSpot,
  figureCount,
  ringLength,
  ringPoint,
  type Spot,
  toWalkSite,
  workerSpots,
} from './siteState';

/** Names of the site's groups, so tests and the view can find them. */
export const SITE_PARTS = {
  plot: 'plot',
  crane: 'crane',
  excavator: 'excavator',
  scaffold: 'scaffold',
  workers: 'workers',
  speaker: 'speaker',
} as const;

/** The speaker's figure per spot: the site manager at the hut, the client at the gate, a worker elsewhere. */
const SPEAKER_KIND: Record<Exclude<Speaker, 'crane'>, FigureKind> = {
  pit: 'worker',
  front: 'worker',
  hut: 'lead',
  gate: 'client',
};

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
   * Shows the site for a week. `perFigure` is the quality step's workers per figure. `callOut` (part B) puts
   * the person calling out an event on the plot, arm raised; it shows even on a closed plot.
   */
  set(site: CardSite, progress: BuildProgress, perFigure: number, callOut?: SceneCallOut): void;
  /** Where the speech bubble points (the speaker's head, or the crane cab), or null with no call-out. */
  anchor(): THREE.Vector3 | null;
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
  // Part B: the plot (everything of part A) and the speaker beside it, so a call-out shows on a closed plot.
  const plot = new THREE.Group();
  plot.name = SITE_PARTS.plot;
  plot.add(fixed, crane.group, excavator.group, scaffolding, people);
  const speakerHolder = new THREE.Group();
  speakerHolder.name = SITE_PARTS.speaker;
  group.add(plot, speakerHolder);
  let speaker: { fig: Figure; key: string } | null = null;
  let speakerAt: Speaker | null = null;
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

  /** Part B: one figure, arm raised and facing the street, where the call-out's speaker stands. */
  function showSpeaker(callOut: SceneCallOut | undefined): void {
    speakerAt = callOut?.at ?? null;
    const spot = callOut ? speakerSpot(callOut.at, l) : null;
    const key = callOut && spot ? `${callOut.at}` : '';
    if (speaker && speaker.key !== key) {
      speakerHolder.remove(speaker.fig.group);
      disposeGeometry(speaker.fig.group);
      speaker = null;
    }
    if (!spot || !callOut || callOut.at === 'crane' || speaker) return;
    const fig = createFigure(pal, SPEAKER_KIND[callOut.at]);
    fig.group.position.set(...spot);
    fig.callOut(true);
    fig.animate(0, 0, false);
    speakerHolder.add(fig.group);
    speaker = { fig, key };
  }

  return {
    group,
    anchor() {
      if (speakerAt === 'crane') return crane.cabPosition();
      if (!speaker) return null;
      const p = speaker.fig.group.position;
      return new THREE.Vector3(p.x, p.y + speaker.fig.headY + 0.3, p.z);
    },
    set(site, progress, perFigure, callOut) {
      plot.visible = site.open;
      group.visible = site.open || callOut !== undefined;
      showSpeaker(callOut);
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
