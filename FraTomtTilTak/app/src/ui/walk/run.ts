// The walk-around prototype (story 4.12), on its own page: /byggeplass.html, loaded by main.ts. It does not
// touch the game. You start in the site hut at the start meeting, walk out onto the site, and the weeks run
// while you walk. The building rises as in story 4.10 (pit, foundation, skeleton, facade, lit rooms), the
// crew is as large as S27 plus anyone you hire (story 4.11), and when something goes wrong the person who
// sees it calls it out before the event card opens. After handover you walk back to the hut for the
// closing meeting. The numbers on the cards come from the engine (riskOptions, overrunOptions,
// changeRequestOptions); the event times are fixed for the prototype.
//
// AD-15 (amended 2026-12-07): walking is presentation. Where the student stands and what the keys do stay
// here and never reach the engine; the events and their options are the same as in the game.

import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './walk.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { params } from '../../engine/data/params';
import type { GameEvent } from '../../engine/events';
import { changeRequestOptions, maxHire, type Option, overrunOptions, riskOptions } from '../../engine/options';
import { CARD, eventText, OPTION_NAME } from '../../content/events';
import { PART_NAME } from '../../content/schedule';
import { CALL_OUT, END_MEETING, HIRE, START_MEETING, WALK } from '../../content/walk';
import { Materials, SURFACE } from '../scene/materials';
import { loadPeople } from './people';
import { createSun, loadSky } from '../scene/sky';
import {
  CONCEPT,
  core,
  EYE,
  floorAt,
  inside,
  levelY,
  type Mover,
  move,
  obstacles,
  planDurations,
  route,
  type SiteState,
  siteAt,
  siteLayout,
  slabs,
  startPose,
  stepMover,
  surfaces,
  timeline,
  type Waypoint,
  whereIs,
} from './site';
import {
  buildScaffold,
  buildSite,
  buildStatic,
  buildYard,
  createCrane,
  createDig,
  createDust,
  createExcavator,
  createPump,
  createStreetLife,
  createWindGear,
  usePeople,
  createTruck,
  createFigure,
  disposeGeometry,
  drawBoard,
  type Figure,
  lowerArm,
  Palette,
  raiseArm,
  siteKey,
} from './world';

/** Weeks per second at the three speeds: a whole run takes about 4, 2 or 1 minutes. */
const SPEEDS = [0.2, 0.4, 0.8] as const;
const WALK_SPEED = 1.7;
const RUN_SPEED = 4;
const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const root = document.getElementById('walk');
if (!root) throw new Error('No #walk element');

root.innerHTML = `
  <div class="walk-view" data-region="view"></div>
  <div class="walk-crosshair" aria-hidden="true"></div>
  <header class="walk-bar">
    <div class="walk-title"><h1>${WALK.title}</h1><span class="walk-badge">${WALK.badge}</span></div>
    <dl class="walk-figures">
      <div><dt class="walk-week" data-region="week"></dt><dd data-region="part"></dd></div>
      <div><dd data-region="workers"></dd></div>
      <div><dd data-region="wind"></dd></div>
      <div><dd data-region="where"></dd></div>
    </dl>
    <div class="walk-controls">
      <button type="button" data-action="pause" class="walk-button">${WALK.pause}</button>
      <div class="walk-speed" role="group" aria-label="${WALK.speed}">
        ${SPEEDS.map((_, i) => `<button type="button" class="walk-button" data-speed="${i}" aria-pressed="${i === 0}">${i + 1}×</button>`).join('')}
      </div>
    </div>
  </header>
  <p class="walk-help">${WALK.keys}<br>${WALK.lookHint}</p>
  <div class="walk-bubble" data-region="bubble" hidden><b data-region="who"></b><span data-region="line"></span></div>
  <p class="walk-live" aria-live="polite" data-region="live"></p>
  <section class="walk-dialog" data-region="dialog" role="dialog" aria-labelledby="walk-dialog-heading" hidden></section>
  <p class="walk-loading" data-region="loading">${WALK.loading}</p>
`;

const $ = <T extends HTMLElement>(region: string) => root.querySelector(`[data-region="${region}"]`) as T;
const view = $('view');
const dialog = $('dialog');
const live = $('live');
const bubble = $('bubble');

const announce = (text: string) => {
  live.textContent = text;
};

// ── The run's state ─────────────────────────────────────────────────────────────────────────────────

const layout = siteLayout();
const planned = planDurations();
let durations = { ...planned };
let tl = timeline(durations);
const planEnd = tl.end;
let week = tl.start;
/**
 * The weeks the project stands still (risk delays, the change request): the clock runs on, the site does not.
 * `kind` says what the stop looks like: archaeologists in the pit (E4) or the crane stopped by wind (E2).
 */
const pauses: { at: number; weeks: number; kind: string }[] = [];
const pausedWeeks = (w: number) => pauses.reduce((sum, p) => sum + Math.min(p.weeks, Math.max(0, w - p.at)), 0);
/** The week the site has reached: the calendar week less the weeks it stood still. */
const effective = (w: number) => w - pausedWeeks(w);
const endWeek = () => tl.end + pauses.reduce((sum, p) => sum + p.weeks, 0);
const pauseNow = (kind: string) => pauses.some(p => p.kind === kind && week >= p.at && week < p.at + p.weeks);
type Mode = 'meeting' | 'ready' | 'running' | 'event' | 'ended' | 'closing';
let mode: Mode = 'meeting';
let paused = false;
let speed = 0;
let decisions = 0;
let extraCost = 0;
const fired = new Set<string>();

// ── Three.js ────────────────────────────────────────────────────────────────────────────────────────

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio ?? 1, 1.5));
renderer.domElement.setAttribute('aria-hidden', 'true');
renderer.domElement.tabIndex = 0;
view.append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 1_500);
// The image after rendering, as on the 3D card: ambient occlusion darkens corners and contact (GTAO) and SMAA
// smooths the edges. `?kvalitet=lav` turns AO off; otherwise it steps down by itself below 30 frames a second.
// No bloom: the sun's glints in glass and metal are far brighter than the sky, and bloom spread them into a haze.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const ao = new GTAOPass(scene, camera, 1, 1);
ao.blendIntensity = 0.9;
composer.addPass(ao);
composer.addPass(new OutputPass());
const smaa = new SMAAPass();
composer.addPass(smaa);
const quality = new URLSearchParams(location.search).get('kvalitet');
const low = quality === 'lav';
ao.enabled = !low;
/** The automatic step down: frames counted over 4 s of running, after 3 s to settle. */
const fps = { since: 0, frames: 0, done: low || quality === 'hoy' };
camera.rotation.order = 'YXZ';
const mats = new Materials(renderer.capabilities.getMaxAnisotropy());
const pal = new Palette();
const sun = createSun(60, 2_048);
const cx = (layout.building.x0 + layout.building.x1) / 2;
const cz = (layout.building.z0 + layout.building.z1) / 2;
sun.target.position.set(cx * 0.5, 0, cz * 0.5);
/** Daylight from the sky; stronger indoors, where the sun does not reach and the room lights would. */
const skyLight = new THREE.HemisphereLight(0xdfe8f0, 0x6b5a45, 0.35);
scene.add(sun, sun.target, skyLight);

let siteGroup: THREE.Group | null = null;
let key = '';
let state: SiteState = siteAt(tl, week, CONCEPT.floors);
let ground = surfaces(layout, state);
let solid = obstacles(layout, state);
const crane = createCrane(layout, pal);
const excavator = createExcavator(pal);
scene.add(crane.group, excavator.group);
// Trucks with drivers, each in the parts it belongs to: tippers while digging, the mixer for the frame,
// a flatbed with pallets for the envelope and fit-out.
const front = layout.building.z1;
const trucks = [
  {
    truck: createTruck(layout, pal, 'dump', { x: layout.pit.x0 + 3, z: layout.pit.z1 + 4 }, 0),
    when: (s: SiteState) => s.excavator,
  },
  {
    truck: createTruck(layout, pal, 'dump', { x: layout.pit.x0 + 3, z: layout.pit.z1 + 4 }, 0.5),
    when: (s: SiteState) => s.excavator,
  },
  {
    truck: createTruck(layout, pal, 'mixer', { x: cx + 6, z: front + 4.5 }, 0.2),
    when: (s: SiteState) => s.part === 'frame' || (s.part === 'ground' && s.foundation),
  },
  {
    truck: createTruck(layout, pal, 'flatbed', { x: cx - 7, z: front + 5 }, 0.6),
    when: (s: SiteState) => s.part === 'envelope' || s.part === 'interior',
  },
];
for (const t of trucks) scene.add(t.truck.group);
const street = createStreetLife(layout, pal);
const pump = createPump(layout, pal);
const dust = createDust();
scene.add(street.group, pump.group, dust.group);
const lastTruckAt = trucks.map(() => ({ x: 0, z: 0 }));
let dustTimer = 0;
const wind = createWindGear(layout, pal);
const dig = createDig(layout, pal);
dig.group.visible = false;
scene.add(wind.group, dig.group);
/** Wind in m/s: a gusting breeze that rises towards a storm before E2, and lasts until `windUntil` (a week). */
let windSpeed = 5;
let windUntil = 0;
let windTime = 0;
/** While the crane is stopped by wind, the crew waits in the lee of the site hut. */
let shelter = false;
function setShelter(on: boolean): void {
  if (shelter === on) return;
  shelter = on;
  for (const w of walkers) if (!w.hold && !w.leaving) assign(w);
}

function refresh(): void {
  state = siteAt(tl, effective(week), CONCEPT.floors);
  const next = siteKey(state);
  if (next === key) return;
  key = next;
  if (siteGroup) {
    scene.remove(siteGroup);
    disposeGeometry(siteGroup);
  }
  siteGroup = buildSite(layout, state, mats, pal);
  siteGroup.add(buildScaffold(layout, state, pal));
  scene.add(siteGroup);
  ground = surfaces(layout, state);
  solid = obstacles(layout, state);
  crane.group.visible = state.crane;
  excavator.group.visible = state.excavator;
}

// ── The student ─────────────────────────────────────────────────────────────────────────────────────

const start = startPose(layout);
const me = { x: start.x, z: start.z, y: 0, yaw: start.yaw, pitch: 0 };
/** A turn the camera makes towards someone who calls out (cut with reduced motion). */
let turn: { yaw: number; pitch: number } | null = null;
const keys = new Set<string>();

addEventListener('keydown', e => {
  if (dialog.contains(e.target as Node)) return;
  keys.add(e.code);
  if (e.code === 'Space') {
    e.preventDefault();
    togglePause();
  }
  if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') setSpeed(Number(e.code.slice(-1)) - 1);
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const canvas = renderer.domElement;
canvas.addEventListener('click', () => {
  if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.()?.catch?.(() => {});
});
let drag: { x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', e => {
  if (document.pointerLockElement !== canvas) drag = { x: e.clientX, y: e.clientY };
});
addEventListener('pointerup', () => {
  drag = null;
});
addEventListener('pointermove', e => {
  let dx = 0;
  let dy = 0;
  if (document.pointerLockElement === canvas) {
    dx = e.movementX;
    dy = e.movementY;
  } else if (drag) {
    dx = e.clientX - drag.x;
    dy = e.clientY - drag.y;
    drag = { x: e.clientX, y: e.clientY };
  } else return;
  turn = null;
  me.yaw -= dx * 0.0025;
  me.pitch = Math.max(-1.3, Math.min(1.3, me.pitch - dy * 0.0025));
});

/** One frame of the student: keys move and turn only when `free` (no meeting or card open); a turn towards a caller always runs. */
function walk(dt: number, free: boolean): void {
  const forward =
    (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const strafe = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
  const spin =
    (keys.has('KeyQ') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyE') || keys.has('ArrowRight') ? 1 : 0);
  if (spin && free) {
    turn = null;
    me.yaw += spin * 1.8 * dt;
  }
  if ((forward || strafe) && free) {
    const v = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN_SPEED : WALK_SPEED) * dt;
    const len = Math.hypot(forward, strafe);
    const sin = Math.sin(me.yaw);
    const cos = Math.cos(me.yaw);
    const dx = ((-sin * forward + cos * strafe) / len) * v;
    const dz = ((-cos * forward - sin * strafe) / len) * v;
    [me.x, me.z] = move(solid, ground, me.x, me.z, me.y, dx, dz);
  }
  const floor = floorAt(ground, me.x, me.z, me.y);
  if (Number.isFinite(floor)) me.y = floor < me.y ? Math.max(floor, me.y - 9 * dt) : floor;
  if (turn) {
    const t = reducedMotion ? 1 : Math.min(1, dt * 3);
    let dyaw = turn.yaw - me.yaw;
    dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
    me.yaw += dyaw * t;
    me.pitch += (turn.pitch - me.pitch) * t;
    if (Math.abs(dyaw) < 0.01 && Math.abs(turn.pitch - me.pitch) < 0.01) turn = null;
  }
  camera.position.set(me.x, me.y + EYE, me.z);
  camera.rotation.set(me.pitch, me.yaw, 0);
}

/** Turns the camera towards a point (story 4.12: you never miss an event by looking the wrong way). */
function lookAt(x: number, y: number, z: number): void {
  const dx = x - me.x;
  const dz = z - me.z;
  const dy = y - (me.y + EYE);
  turn = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
}

// ── The crew ────────────────────────────────────────────────────────────────────────────────────────

/** A worker: a Mover (site.ts) with a figure. Workers walk their routes, stairs included. */
interface Walker extends Mover {
  readonly fig: Figure;
  wait: number;
  hired: boolean;
  leaving: boolean;
  /** Frozen in place while calling out. */
  hold: boolean;
}

const walkers: Walker[] = [];
let rng = 115;
const random = () => {
  rng = (rng * 1_103_515_245 + 12_345) % 2_147_483_648;
  return rng / 2_147_483_648;
};
const between = (a: number, b: number) => a + random() * (b - a);
const WORKER_SPEED = 1.3;

function addWalker(kind: 'worker' | 'lead' | 'client', x: number, z: number, hired: boolean): Walker {
  const fig = createFigure(pal, kind);
  scene.add(fig.group);
  const w: Walker = { fig, x, z, y: 0, level: 0, path: [], wait: 0, hired, leaving: false, hold: false };
  walkers.push(w);
  return w;
}

/** A spot to work at for the current part: in or beside the pit, on the slab being built, by the facade, inside. */
function spot(): Waypoint {
  if (shelter)
    return { x: layout.hut.x1 + between(1.5, 6), z: between(layout.hut.z0 + 1, layout.hut.z1 - 1), level: 0 };
  // While the archaeologists dig, the crew is out of the pit and waits along the barrier.
  if (pauseNow('E4') && state.part === 'ground')
    return { x: between(layout.pit.x0, layout.pit.x1), z: layout.pit.z1 + between(1.5, 3.5), level: 0 };
  const b = layout.building;
  const p = layout.pit;
  const keepOut = core(layout);
  const inBuilding = (level: number): Waypoint => {
    for (;;) {
      const x = between(b.x0 + 1, b.x1 - 1);
      const z = between(b.z0 + 1, b.z1 - 1);
      if (!inside(keepOut, x, z, 0.5)) return { x, z, level };
    }
  };
  const n = slabs(state);
  switch (state.part) {
    case 'ground':
      if (state.pitDepth > 0) {
        if (random() < 0.6) return { x: between(p.x0 + 2, p.x1 - 2), z: between(p.z0 + 2, p.z1 - 2), level: -1 };
        return { x: between(p.x0, p.x1), z: p.z1 + between(1.5, 4), level: 0 };
      }
      return inBuilding(0);
    case 'frame':
      if (random() < 0.25) return { x: between(b.x0, b.x1), z: b.z1 + between(1.5, 5), level: 0 };
      return inBuilding(n);
    case 'envelope':
      if (random() < 0.5) return { x: between(b.x0, b.x1), z: b.z1 + between(1, 3), level: 0 };
      return inBuilding(Math.min(n, Math.floor(between(0, n + 1))));
    case 'interior':
      return inBuilding(Math.floor(between(0, layout.floors)));
    default:
      return { x: between(cx - 6, cx + 6), z: layout.building.z1 + between(2, 6), level: 0 };
  }
}

/** Puts a worker straight on a point (at the start, and down or up the pit ladder). */
function place(w: Walker, s: Waypoint): void {
  w.x = s.x;
  w.z = s.z;
  w.level = s.level;
  w.path = [];
  w.y = levelY(layout, state, s.level, s.x, s.z);
}

/** Sends a worker to a new spot: along a route with the stairs, or by ladder into or out of the pit. */
function assign(w: Walker): void {
  const s = spot();
  w.wait = between(2, 6);
  if (w.level < 0 !== s.level < 0) place(w, s);
  else w.path = route(layout, state, w, s);
}

function leave(w: Walker): void {
  w.leaving = true;
  if (w.level < 0) place(w, { x: layout.pit.x0 - 2, z: layout.pit.z1 + 2, level: 0 });
  w.path = route(layout, state, w, { x: layout.gate.x, z: layout.gate.z + 2, level: 0 });
}

const crewSize = params.S27.value;
for (let i = 0; i < crewSize; i++) {
  const w = addWalker(i === 0 ? 'lead' : 'worker', 0, 0, false);
  place(w, spot());
  w.wait = between(0, 4);
}
let lastPart = state.part;

function updateWalkers(dt: number, running: boolean): void {
  if (state.part !== lastPart) {
    lastPart = state.part;
    for (const w of walkers) {
      if (w.hired && state.part !== 'frame') leave(w);
      else if (!w.leaving && !w.hold) assign(w);
    }
  }
  for (let i = walkers.length - 1; i >= 0; i--) {
    const w = walkers[i];
    let speedNow = 0;
    const x0 = w.x;
    const z0 = w.z;
    if (!w.hold && w.path.length > 0) {
      stepMover(layout, state, ground, w, WORKER_SPEED * dt);
      if (Math.hypot(w.x - x0, w.z - z0) > 1e-4) {
        w.fig.group.rotation.y = Math.atan2(w.x - x0, w.z - z0);
        speedNow = WORKER_SPEED;
      }
    } else {
      stepMover(layout, state, ground, w, 0);
      if (!w.hold && w.leaving) {
        scene.remove(w.fig.group);
        disposeGeometry(w.fig.group);
        walkers.splice(i, 1);
        continue;
      }
      if (!w.hold && running) {
        w.wait -= dt;
        if (w.wait < 0) assign(w);
      }
    }
    w.fig.group.position.set(w.x, w.y, w.z);
    w.fig.animate(dt, speedNow, !w.hold && speedNow === 0 && running);
  }
}

const onSite = () => walkers.filter(w => !w.leaving && w !== client).length;
let client: Walker | null = null;

// ── Events ──────────────────────────────────────────────────────────────────────────────────────────

interface Pending {
  readonly event: GameEvent;
  /** The worker who calls out, if it is one of the crew (not the crane driver or the digger). */
  readonly speaker: Walker | null;
  /** Where the speech bubble points: the speaker's head. */
  readonly anchor: () => THREE.Vector3;
  readonly estimate: number;
  readonly actual: number;
  options: Option[];
  h: number;
}
let pending: Pending | null = null;
/** When the card opens (performance.now), so a slow frame rate never delays it. */
let cardAt = 0;

/** The prototype's three events, each at a fixed point of its part. */
const SCRIPT = [
  { id: 'E4', part: 'ground', at: 0.15 },
  { id: 'E5', part: 'ground', at: 0.35 },
  { id: 'E1', part: 'frame', at: 0.4 },
  { id: 'E2', part: 'frame', at: 0.65 },
  { id: 'E8', part: 'interior', at: 0.3 },
] as const;

function checkEvents(): void {
  for (const s of SCRIPT) {
    if (fired.has(s.id) || state.part !== s.part || state.progress < s.at) continue;
    fired.add(s.id);
    fire(s.id);
    return;
  }
}

function fire(id: (typeof SCRIPT)[number]['id']): void {
  mode = 'event';
  let speaker: Walker | null = null;
  let anchor = () => camera.position.clone();
  let event: GameEvent;
  let estimate = 0;
  let actual = 0;
  let options: Option[];
  const h = params.S32.value.start;
  if (id === 'E4' || id === 'E2') {
    // The digger driver stops his machine; the crane driver calls over the radio from the cab.
    if (id === 'E4') {
      const e = excavator.group.position;
      anchor = () => new THREE.Vector3(e.x + 0.4, e.y + 3.4, e.z + 0.4);
    } else {
      crane.setStopped(true);
      setShelter(true);
      anchor = () => crane.cabPosition();
    }
    event = { id, part: id === 'E4' ? 'ground' : 'frame' };
    options = riskOptions(CONCEPT, { [id]: 'accept' }, id, event.part, durations[event.part], null);
  } else if (id === 'E5') {
    // The nearest worker in the pit to the front edge, so the student can see him over the barrier.
    const inPit = walkers.filter(w => w.level < 0 && !w.hired);
    speaker = inPit.sort((a, b) => b.z - a.z)[0] ?? walkers[1];
    place(speaker, {
      x: Math.min(Math.max(speaker.x, layout.pit.x0 + 2), layout.pit.x1 - 2),
      z: layout.pit.z1 - 2,
      level: -1,
    });
    event = { id: 'E5', part: 'ground' };
    options = riskOptions(CONCEPT, { E5: 'accept' }, 'E5', 'ground', durations.ground, null);
  } else if (id === 'E1') {
    // Someone already up on the slab being built calls it; the front-most, so the student can see them.
    const top = slabs(state);
    const up = walkers.filter(w => w.level === top && w.path.length === 0 && !w.hired && !w.leaving);
    speaker = up.sort((a, b) => b.z - a.z)[0] ?? walkers[0];
    if (speaker.level !== top) place(speaker, { x: cx, z: layout.building.z1 - 1.2, level: top });
    estimate = durations.frame;
    actual = estimate + Math.max(2, Math.round(estimate * 0.3));
    event = { id: 'E1', part: 'frame', size: actual - estimate };
    options = overrunOptions('frame', actual, null, h);
  } else {
    // The client comes through the gate and calls out from the yard.
    client = addWalker('client', layout.gate.x, layout.gate.z - 1, false);
    client.x = Math.min(Math.max(me.x, layout.plot.x0 + 3), layout.plot.x1 - 3);
    client.z = Math.min(me.z + 4, layout.plot.z1 - 1.5);
    if (inside(layout.building, client.x, client.z)) client.z = layout.building.z1 + 3;
    place(client, { x: client.x, z: client.z, level: me.y > 1 ? Math.round(me.y / layout.fh) : 0 });
    speaker = client;
    event = { id: 'E8', part: 'interior' };
    options = changeRequestOptions();
  }
  if (speaker) {
    const who = speaker;
    who.hold = true;
    who.path = [];
    who.fig.group.rotation.y = Math.atan2(me.x - who.x, me.z - who.z);
    raiseArm(who.fig);
    anchor = () =>
      new THREE.Vector3(
        who.fig.group.position.x,
        who.fig.group.position.y + who.fig.headY + 0.3,
        who.fig.group.position.z,
      );
  }
  pending = { event, speaker, anchor, estimate, actual, options, h };
  const call = CALL_OUT[id];
  $('who').textContent = call.who;
  $('line').textContent = call.line;
  bubble.hidden = false;
  announce(`${call.who}: ${call.line}`);
  cardAt = performance.now() + (reducedMotion ? 0 : 1_500);
  const at = pending.anchor();
  lookAt(at.x, at.y - 0.2, at.z);
}

/** The value line of an option, as on the game's event card. */
function optionValue(p: Pending, o: Option): string {
  if (p.event.id === 'E1') return CARD.nowValue('frame', (o.effect.work ?? p.actual) + o.effect.idle, o.effect.cost);
  const W = p.event.id === 'E8' ? 0 : durations[p.event.part];
  const work = o.effect.work === undefined ? 0 : o.effect.work - W;
  return CARD.delta(o.effect.idle + work, o.effect.cost);
}

function showCard(p: Pending): void {
  const text = eventText(p.event, p.estimate, p.actual);
  const hireStep = params.S37.value;
  const hireMin = params.S32.value.min;
  const rows = p.options
    .map(
      (
        o,
        i,
      ) => `<label class="walk-option"><input type="radio" name="walk-option" value="${i}" ${i === 0 ? 'checked' : ''}>
        <span class="walk-option-name">${o.id === 'hire' ? `${OPTION_NAME.hire} (${p.h})` : OPTION_NAME[o.id]}</span>
        <span class="walk-option-value">${optionValue(p, o)}</span></label>`,
    )
    .join('');
  const stepper = p.options.some(o => o.id === 'hire')
    ? `<div class="walk-hire"><span>${HIRE.label}</span>
        <button type="button" class="walk-button" data-hire="-1" aria-label="${HIRE.fewer}" ${p.h <= hireMin ? 'disabled' : ''}>−</button>
        <output>${p.h}</output>
        <button type="button" class="walk-button" data-hire="1" aria-label="${HIRE.more}" ${p.h + hireStep > maxHire() ? 'disabled' : ''}>+</button>
        <small>${CARD.capacity(params.S36.value)}</small></div>`
    : '';
  dialog.innerHTML = `<h2 id="walk-dialog-heading">${text.title}</h2><p>${text.text}</p>
    <fieldset><legend>${CARD.legend}</legend>${rows}</fieldset>${stepper}
    <button type="button" class="walk-button walk-primary" data-action="confirm">${CARD.confirm}</button>`;
  dialog.hidden = false;
  document.exitPointerLock?.();
  for (const b of dialog.querySelectorAll<HTMLButtonElement>('[data-hire]')) {
    b.addEventListener('click', () => {
      p.h += Number(b.dataset.hire) * hireStep;
      p.options = overrunOptions('frame', p.actual, null, p.h);
      showCard(p);
      dialog.querySelector<HTMLButtonElement>(`[data-hire="${b.dataset.hire}"]`)?.focus();
    });
  }
  dialog.querySelector<HTMLButtonElement>('[data-action="confirm"]')?.addEventListener('click', () => confirm(p));
  if (!dialog.contains(document.activeElement)) dialog.querySelector<HTMLInputElement>('input')?.focus();
}

function confirm(p: Pending): void {
  const picked = dialog.querySelector<HTMLInputElement>('input[name="walk-option"]:checked');
  const o = p.options[Number(picked?.value ?? 0)];
  const id = p.event.id;
  // Overtime or hiring changes how long the part takes; a delay stops the site for that many weeks.
  if (id === 'E1') durations = { ...durations, frame: (o.effect.work ?? p.actual) + o.effect.idle };
  else {
    if (o.effect.work !== undefined) durations = { ...durations, [p.event.part]: o.effect.work };
    if (o.effect.idle > 0) pauses.push({ at: week, weeks: o.effect.idle, kind: id });
  }
  // The wind lasts as long as the stop, and at least half a week when the crane is replaced.
  if (id === 'E2') windUntil = week + Math.max(o.effect.idle, 0.5);
  if (id === 'E4' && o.effect.idle > 0) {
    dig.group.visible = true;
    // The crew climbs out of the pit to make room for the archaeologists.
    for (const w of walkers) if (!w.hold && !w.leaving && w !== p.speaker) assign(w);
  }
  tl = timeline(durations);
  decisions++;
  extraCost += o.effect.cost;
  dialog.hidden = true;
  bubble.hidden = true;
  if (p.speaker) {
    lowerArm(p.speaker.fig);
    p.speaker.hold = false;
  }
  if (p.speaker && p.speaker === client) {
    leave(client);
  }
  if (o.id === 'hire' && o.h) {
    for (let i = 0; i < o.h; i++) {
      const w = addWalker('worker', layout.gate.x + between(-2.5, 2.5), layout.gate.z + 3 + i * 0.8, true);
      w.path = [
        {
          x: between(layout.building.x0 + 2, layout.building.x1 - 2),
          z: layout.building.z1 + between(1.5, 4),
          level: 0,
        },
      ];
      w.wait = between(4, 8);
    }
    announce(HIRE.arriving(o.h));
  }
  pending = null;
  turn = null;
  mode = 'running';
  canvas.focus();
  refresh();
}

// ── Meetings in the hut ─────────────────────────────────────────────────────────────────────────────

function showStartMeeting(): void {
  const lines = START_MEETING.lines(CONCEPT.floors, planEnd - tl.start);
  dialog.innerHTML = `<h2 id="walk-dialog-heading">${START_MEETING.heading}</h2>
    ${lines.map(l => `<p>${l}</p>`).join('')}
    <button type="button" class="walk-button walk-primary" data-action="go">${START_MEETING.go}</button>`;
  dialog.hidden = false;
  const go = dialog.querySelector<HTMLButtonElement>('[data-action="go"]');
  go?.addEventListener('click', () => {
    dialog.hidden = true;
    mode = 'ready';
    canvas.focus();
  });
  go?.focus();
}

function showEndMeeting(): void {
  mode = 'closing';
  dialog.innerHTML = `<h2 id="walk-dialog-heading">${END_MEETING.heading}</h2>
    <p>${END_MEETING.line(planEnd, Math.ceil(endWeek()))}</p><p>${END_MEETING.decisions(decisions)}</p><p>${END_MEETING.cost(extraCost)}</p>
    <button type="button" class="walk-button walk-primary" data-action="again">${END_MEETING.again}</button>`;
  dialog.hidden = false;
  document.exitPointerLock?.();
  const again = dialog.querySelector<HTMLButtonElement>('[data-action="again"]');
  again?.addEventListener('click', () => location.reload());
  again?.focus();
}

// ── Controls in the bar ─────────────────────────────────────────────────────────────────────────────

const pauseButton = root.querySelector<HTMLButtonElement>('[data-action="pause"]');
function togglePause(): void {
  if (mode !== 'running') return;
  paused = !paused;
  if (pauseButton) pauseButton.textContent = paused ? WALK.resume : WALK.pause;
}
pauseButton?.addEventListener('click', togglePause);
function setSpeed(i: number): void {
  speed = i;
  for (const b of root?.querySelectorAll<HTMLButtonElement>('[data-speed]') ?? [])
    b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === i));
}
for (const b of root.querySelectorAll<HTMLButtonElement>('[data-speed]'))
  b.addEventListener('click', () => setSpeed(Number(b.dataset.speed)));

// ── The loop ────────────────────────────────────────────────────────────────────────────────────────

let shownWeek = -1;
let hudTimer = 0;
const where = () => {
  const w = whereIs(layout, state, me.x, me.z, me.y);
  if (w.kind === 'hut') return WALK.inHut;
  if (w.kind === 'pit') return WALK.inPit;
  if (w.kind === 'stairs') return WALK.onStairs;
  if (w.kind === 'floor') return WALK.onFloor(w.floor);
  return WALK.onGround;
};

function hud(): void {
  $('week').textContent = WALK.week(Math.floor(week));
  $('part').textContent = WALK.part(state.part);
  $('workers').textContent = WALK.workers(onSite());
  const windEl = $('wind');
  windEl.textContent = WALK.wind(Math.round(windSpeed));
  windEl.classList.toggle('walk-warn', windSpeed >= 15);
  windEl.title = windSpeed >= 15 ? WALK.windHigh : '';
  if (pauses.some(p => week >= p.at && week < p.at + p.weeks))
    $('part').textContent = `${WALK.part(state.part)} · ${WALK.waiting}`;
  $('where').textContent = mode === 'ended' ? END_MEETING.call : where();
}

function placeBubble(): void {
  if (bubble.hidden || !pending) return;
  const v = pending.anchor().project(camera);
  if (v.z > 1) {
    bubble.style.opacity = '0';
    return;
  }
  bubble.style.opacity = '1';
  const r = view.getBoundingClientRect();
  // Keep clear of the card on the right when it is open.
  const right = dialog.hidden ? r.width - 140 : r.width - dialog.offsetWidth - 170;
  const x = Math.min(Math.max(((v.x + 1) / 2) * r.width, 140), right);
  const y = Math.min(Math.max(((1 - v.y) / 2) * r.height, 150), r.height - 40);
  bubble.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
}

function resize(): void {
  const w = Math.max(1, view.clientWidth);
  const h = Math.max(1, view.clientHeight);
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

let last = 0;
function tick(now: number): void {
  const dt = last ? Math.min((now - last) / 1_000, 0.1) : 0;
  last = now;
  const inHut = inside(layout.hut, me.x, me.z);
  if (mode === 'ready' && !inHut) {
    mode = 'running';
    announce(WALK.part(state.part));
  }
  const running = mode === 'running' && !paused;
  if (running) {
    week = Math.min(endWeek(), week + SPEEDS[speed] * dt);
    refresh();
    checkEvents();
    if (week >= endWeek() && mode === 'running') {
      mode = 'ended';
      announce(END_MEETING.call);
    }
  }
  if (mode === 'ended' && inHut) showEndMeeting();
  if (mode === 'event' && pending && cardAt && now >= cardAt) {
    cardAt = 0;
    showCard(pending);
  }
  walk(dt, mode !== 'meeting' && mode !== 'closing' && dialog.hidden === true);
  if (!reducedMotion) {
    crane.update(running ? dt : dt * 0.2, slabs(state) * layout.fh);
    street.update(dt);
    excavator.update(running && !pauseNow('E4') ? dt : 0);
  }
  pump.group.visible = state.part === 'frame';
  if (pump.group.visible && !reducedMotion) pump.update(dt, slabs(state) * layout.fh);
  // Dust: from the bucket while digging, and behind trucks driving on the gravel.
  dustTimer -= dt;
  const puffNow = dustTimer <= 0 && !reducedMotion;
  if (puffNow) dustTimer = 0.35;
  trucks.forEach((t, i) => {
    const on = t.when(state);
    if (on) t.truck.update(running || mode === 'ready' ? dt : 0);
    else t.truck.group.visible = false;
    const p = t.truck.group.position;
    const moved = Math.hypot(p.x - lastTruckAt[i].x, p.z - lastTruckAt[i].z) > 0.01;
    if (puffNow && on && moved && t.truck.group.visible && inside(layout.plot, p.x, p.z))
      dust.puff(p.x - Math.sin(t.truck.group.rotation.y) * 3, 0.3, p.z - Math.cos(t.truck.group.rotation.y) * 3);
    lastTruckAt[i] = { x: p.x, z: p.z };
  });
  if (puffNow && state.excavator && running && !pauseNow('E4')) {
    const e = excavator.group.position;
    dust.puff(e.x + 3 + Math.random() * 2, e.y + 0.4, e.z - 0.5 + Math.random());
  }
  dust.update(dt, windSpeed);
  // The wind: it rises through the frame part towards the storm, blows while the crane stands, then drops.
  windTime += dt;
  const storm = pauseNow('E2') || week < windUntil || (mode === 'event' && pending?.event.id === 'E2');
  const rising =
    !fired.has('E2') && state.part === 'frame' ? Math.min(1, Math.max(0, (state.progress - 0.5) / 0.15)) : 0;
  const breeze = 5 + 2 * Math.sin(windTime * 0.3) + Math.sin(windTime * 1.7);
  const target = storm ? 21 + 3 * Math.sin(windTime * 0.9) : breeze + rising * 15;
  windSpeed += (target - windSpeed) * Math.min(1, dt * 0.8);
  wind.update(dt, windSpeed);
  if (shelter && fired.has('E2') && !storm && mode !== 'event') {
    crane.setStopped(false);
    setShelter(false);
  }
  // The archaeologists work while the site waits for them, then pack up.
  if (dig.group.visible) {
    dig.update(dt, state.pitDepth);
    if (!pauseNow('E4') && mode !== 'event') dig.group.visible = false;
  }
  if (state.excavator) {
    const p = layout.pit;
    excavator.group.position.set(p.x0 + 4, -state.pitDepth, (p.z0 + p.z1) / 2 + 2);
  }
  const indoors = state.roomFloors > 0 && inside(layout.building, me.x, me.z) && me.y < state.roomFloors * layout.fh;
  skyLight.intensity += ((indoors ? 1.6 : 0.35) - skyLight.intensity) * Math.min(1, dt * 4);
  updateWalkers(dt, running);
  if (Math.floor(week) !== shownWeek) {
    shownWeek = Math.floor(week);
    drawBoard(pal, tl, week, WALK.board, part => PART_NAME[part]);
  }
  hudTimer -= dt;
  if (hudTimer <= 0) {
    hudTimer = 0.2;
    hud();
  }
  placeBubble();
  composer.render();
  if (!fps.done) {
    if (!fps.since) fps.since = now + 3_000;
    else if (now > fps.since) {
      fps.frames++;
      if (now - fps.since > 4_000) {
        if ((fps.frames * 1_000) / (now - fps.since) < 30) ao.enabled = false;
        fps.done = true;
      }
    }
  }
}

async function boot(): Promise<void> {
  try {
    scene.add(buildStatic(layout, mats, pal).group, buildYard(layout, pal));
    await Promise.all([loadSky(scene), mats.preloadAll(), mats.preload([SURFACE.pavement])]);
  } catch {
    $('loading').textContent = WALK.failed;
    return;
  }
  $('loading').hidden = true;
  // Real people (CC0, prototype only) replace the simple figures once they have loaded; `?folk=enkle` keeps the
  // simple ones, for comparison. If a file fails, the simple figures simply stay.
  if (new URLSearchParams(location.search).get('folk') !== 'enkle')
    loadPeople()
      .then(usePeople)
      .catch(() => {});
  refresh();
  resize();
  walk(0, false);
  hud();
  showStartMeeting();
  renderer.setAnimationLoop(tick);
}

/**
 * `?uke=40` starts the run at that week (to show a later part to the group); the events before it are skipped.
 * `?debug` exposes the student and the event trigger on `walkDebug` for screenshots.
 */
function fromUrl(): void {
  const q = new URLSearchParams(location.search);
  const at = Number(q.get('uke'));
  if (Number.isFinite(at) && at > tl.start) {
    week = Math.min(at, tl.end - 0.01);
    for (const s of SCRIPT) {
      const p = tl.phases.find(ph => ph.part === s.part);
      if (p && p.from + s.at * (p.to - p.from) <= week) fired.add(s.id);
    }
    state = siteAt(tl, week, CONCEPT.floors);
    lastPart = state.part;
    for (const w of walkers) {
      place(w, spot());
    }
  }
  if (q.has('debug'))
    Object.assign(globalThis, {
      walkDebug: {
        me,
        layout,
        fire,
        walkers,
        send: (i: number, to: Waypoint) => {
          walkers[i].path = route(layout, state, walkers[i], to);
        },
        place: (i: number, at: Waypoint) => place(walkers[i], at),
      },
    });
}

fromUrl();
void boot();
