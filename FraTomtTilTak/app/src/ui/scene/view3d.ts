// The 3D card's view (story 2.4, AD-15): a look-only, realistic rendering of the chosen building in
// daylight. It only draws the SceneState it is given; there is no player, no camera control and no
// callback. Loaded lazily with `three` (main.ts), so the landing page never pays for it.
// Rewritten from the v0.5 walking scene (git tag v0.5, `ByggAPP/src/ui/view3d.ts`); kept from it:
// the renderer setup, the automatic quality drop and pausing when hidden.
// Story 2.12: the city block (city.ts, cityScene.ts) and the people and cars (traffic.ts) load after the
// plain scene and replace its surroundings; the quality drop has three steps; the camera sways on the
// street side instead of circling, so the neighbours never hide the building.
// Story 4.12 (AD-15 amended): in the meetings the camera stands in the site hut (hutRoom.ts), and in stage 2 the
// student may walk the site (walkMode.ts); the keys and the drag come from the card, never from the shell.

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BUILDING, buildScene, createSurroundings, disposeScene, siteSize } from './building';
import { cameraAt, cityLayout, framing, swayAngle } from './city';
import { createCity, loadCityAssets } from './cityScene';
import { FACADE, Materials } from './materials';
import { type SceneMood, type SceneState, type View3d, WALK_END, walkable, wipes } from './sceneState';
import { createSun, loadSky } from './sky';
import { bubbleHtml } from './card';
import { createSite, type Site } from './site';
import { cardLayout, placeBubble, toWalkSite } from './siteState';
import { createHutRoom, type HutRoom, MEETING_CONCEPT } from './hutRoom';
import { createWalker, type Pose, WALK_KEYS, type Walker } from './walkMode';
import { loadPeople } from '../walk/people';
import { buildSite, disposeGeometry, Palette, siteKey as walkSiteKey, usePeople } from '../walk/world';
import { createTraffic, type Traffic } from './traffic';
import {
  FPS_EVENT,
  type FpsDetail,
  fixedStep,
  measuring,
  STEP_SETTINGS,
  type Step,
  startStep,
  stepDown,
} from './quality';

/**
 * The automatic quality drop (story 2.4, decision 2; three steps since 2.12): sample the frame rate from
 * 3 s of visible time for 4 s; below 32 fps step down once and sample again.
 */
const QUALITY = { sampleAfterMs: 3_000, sampleForMs: 4_000, minFps: 32 };

/** Story 4.12: the field of view from eye height (the overview's is 32°), and the near plane there. */
const EYE_FOV = 65;
const EYE_NEAR = 0.1;
const OVERVIEW_FOV = 32;
const OVERVIEW_NEAR = 0.5;

/** Story 2.14: a change of look wipes up the building in this many seconds (at most 0.5 s). */
const WIPE_SECONDS = 0.4;

/** A look change in progress: the new building shows below `h`, the old one above it. */
interface Wipe {
  readonly leaving: THREE.Group;
  readonly below: THREE.Plane;
  readonly above: THREE.Plane;
  /** The meshes and lines whose material was cloned for the wipe, with their own material. */
  readonly restore: [THREE.Mesh | THREE.Line, THREE.Material | THREE.Material[]][];
  readonly top: number;
  t: number;
}

/**
 * Makes the view in `host`. It resolves when the plain scene (story 2.4's textures and the sky) has
 * loaded, and rejects (after removing its canvas) if any of those, or WebGL itself, fails, so the card
 * can show its drawing. The city follows in the background; if one of its files fails, the plain
 * scene simply stays.
 */
export async function createView3d(host: HTMLElement): Promise<View3d> {
  const search = globalThis.location?.search ?? '';
  let step: Step = startStep(search);
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const mats = new Materials(renderer.capabilities.getMaxAnisotropy());
  let sky: THREE.Texture | null = null;

  const fail = (error: unknown): never => {
    mats.dispose();
    sky?.dispose();
    (scene.environment as THREE.Texture | null)?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    throw error;
  };

  let composer: EffectComposer;
  let ao: GTAOPass;
  let sun: THREE.DirectionalLight;
  let surroundings: THREE.Group;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 2_000);
  try {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const [siteW] = siteSize();
    sun = createSun(siteW * 1.6, STEP_SETTINGS[step].shadow);
    surroundings = createSurroundings(mats);
    scene.add(surroundings, sun);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    ao = new GTAOPass(scene, camera, 1, 1);
    ao.blendIntensity = 0.8;
    composer.addPass(ao);
    composer.addPass(new OutputPass());
    [sky] = await Promise.all([loadSky(scene), mats.preloadAll()]);
  } catch (error) {
    return fail(error);
  }

  let current: THREE.Group | null = null;
  let shown: SceneState | null = null;
  let wipe: Wipe | null = null;
  let traffic: Traffic | null = null;
  /** Story 4.11: the working site in stage 2, made per concept. */
  let site: Site | null = null;
  let siteKey = '';
  /**
   * Story 4.11 part B: the speech bubble over the person calling out an event, placed after every frame.
   * Decorative (`aria-hidden`): the card's status line reads the same words.
   */
  const bubble = document.createElement('div');
  bubble.className = 'scene-bubble';
  bubble.setAttribute('aria-hidden', 'true');
  bubble.hidden = true;
  host.append(bubble);
  let bubbleKey = '';
  /** Story 4.12: the hut's meeting room while a meeting shows, and the student walking in stage 2. */
  let room: HutRoom | null = null;
  let roomKey = '';
  let roomMood: SceneMood | null = null;
  let walker: Walker | null = null;
  const held = new Set<string>();
  /** The call-out the walker last turned to, so each call-out turns the camera once. */
  let turnedTo = '';
  let hiResLoading = false;
  let disposed = false;
  let frame = framing(0, 1, 1);
  let target = new THREE.Vector3();
  /** Seconds of visible time, for the camera's sway. */
  let elapsed = 0;
  /** What the caller asked for (setActive), and whether the card is on screen. */
  let wanted = true;
  let visible = true;
  let running = false;
  let last = 0;
  /** The quality sample: counts only time while running; resampled after each step down. */
  let sampled = step === 'low' || fixedStep(search);
  let runningSince = 0;
  let sampleStart = 0;
  let sampleFrames = 0;
  /** Story 6.5: the measuring panel's frame count, one second at a time, only with `?maaling`. */
  const reportFps = measuring(search);
  let fpsStart = 0;
  let fpsFrames = 0;
  /** The first second after a start or a pause is not sent: loading and warming up would read as a low. */
  let fpsWarm = true;

  function resize(): void {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /** Story 4.12: the camera at eye height, looking along yaw and pitch. */
  function fromEye(p: Pose): void {
    lens(EYE_FOV, EYE_NEAR);
    camera.position.set(p.x, p.y, p.z);
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
  }

  function lens(fov: number, near: number): void {
    if (camera.fov === fov && camera.near === near) return;
    camera.fov = fov;
    camera.near = near;
    camera.updateProjectionMatrix();
  }

  function placeCamera(): void {
    const eye = walker?.pose() ?? (room?.group.visible ? room.pose : null);
    if (eye) {
      fromEye(eye);
      return;
    }
    lens(OVERVIEW_FOV, OVERVIEW_NEAR);
    const [x, y, z] = cameraAt(swayAngle(reducedMotion ? 0 : elapsed), frame);
    camera.position.set(x, y, z);
    camera.lookAt(target);
  }

  /** Story 4.12: the meeting room in the hut, for a state seen from there (a new concept moves the hut). */
  function showRoom(state: SceneState): void {
    const concept = state.kind === 'building' ? { floors: state.floors, system: state.system } : MEETING_CONCEPT;
    const key = `${concept.floors}:${concept.system}`;
    if (state.place === 'hut' && (!room || key !== roomKey)) {
      if (room) {
        scene.remove(room.group);
        room.dispose();
      }
      room = createHutRoom(concept);
      roomKey = key;
      roomMood = null;
      scene.add(room.group);
    }
    if (room) room.group.visible = state.place === 'hut';
    // R1 follow-up F12: the closing meeting takes the outcome; a static change, drawn with the next frame.
    const mood = state.place === 'hut' ? (state.mood ?? null) : null;
    if (room && mood !== roomMood) {
      room.setMood(mood);
      roomMood = mood;
    }
  }

  /** Story 4.12: walking is possible in stage 2 once the site is open (from groundworks), on the high and medium steps. */
  const canWalk = () => !disposed && walkable(shown, STEP_SETTINGS[step].siteMotion);

  function startWalk(): boolean {
    const s = shown;
    if (!canWalk() || s?.kind !== 'building' || !s.site?.open || !s.progress) return false;
    walker ??= createWalker(
      cardLayout({ floors: s.floors, system: s.system }),
      toWalkSite(s.progress, s.site, s.floors),
    );
    showWalkBuilding();
    turnedTo = '';
    turnToSpeaker(s);
    placeCamera();
    renderIfStill();
    return true;
  }

  /** Ends walking; `told` fires WALK_END on the host when the card did not ask for it. */
  function stopWalk(told: boolean): void {
    if (!walker) return;
    walker = null;
    held.clear();
    showWalkBuilding();
    placeCamera();
    renderIfStill();
    if (told) host.dispatchEvent(new CustomEvent(WALK_END));
  }

  /**
   * Story 4.13: while walking, the prototype's building (stairs, lift shaft, front door, fitted floors) stands
   * in for the card's, built from the same layout and site state the walker collides with. It is rebuilt only
   * when the site changes, and removed (the card's building shown again) when walking ends. Before the
   * foundation the prototype draws no building, so the card's pit and spoil heap stay.
   */
  let walkBuilding: THREE.Group | null = null;
  let walkBuildingKey = '';
  let walkPalette: Palette | null = null;
  /** Removes the walk building and frees its geometry; with `all`, its palette's materials too. */
  function dropWalkBuilding(all: boolean): void {
    if (walkBuilding) {
      scene.remove(walkBuilding);
      disposeGeometry(walkBuilding);
    }
    walkBuilding = null;
    walkBuildingKey = '';
    if (all) {
      walkPalette?.dispose();
      walkPalette = null;
    }
  }
  function showWalkBuilding(): void {
    const s = shown;
    const walking =
      walker !== null && s?.kind === 'building' && s.site && s.progress?.ground === 'foundation' ? s : null;
    const cardBuilding = current?.getObjectByName(BUILDING);
    if (cardBuilding) cardBuilding.visible = !walking;
    if (!walking?.progress || !walking.site) {
      dropWalkBuilding(true);
      return;
    }
    const site = toWalkSite(walking.progress, walking.site, walking.floors);
    const key = `${walking.floors}|${walking.system}|${walkSiteKey(site)}`;
    if (walkBuilding && key === walkBuildingKey) return;
    dropWalkBuilding(false);
    walkPalette ??= new Palette();
    const layout = cardLayout({ floors: walking.floors, system: walking.system });
    walkBuilding = buildSite(layout, site, mats, walkPalette, { ground: false, facade: FACADE[walking.system] });
    walkBuildingKey = key;
    scene.add(walkBuilding);
  }

  /** Turns the walker once towards each new call-out's speaker (a cut under reduced motion). */
  function turnToSpeaker(state: SceneState): void {
    const callOut = state.kind === 'building' ? state.callOut : undefined;
    const key = callOut ? `${callOut.at}|${callOut.line}` : '';
    if (!walker || key === turnedTo) return;
    turnedTo = key;
    const at = callOut ? site?.anchor() : null;
    if (at) walker.lookAt(at.x, at.y, at.z, reducedMotion);
  }

  function renderIfStill(): void {
    if (!running && !disposed) {
      composer.render();
      placeSpeechBubble();
    }
  }

  /**
   * Story 4.11: the working site for a stage 2 state; hidden in stage 1 and 3. A new concept makes a new
   * site (its layout follows the footprint).
   */
  function showSite(state: SceneState): void {
    showBubble(state);
    if (state.kind !== 'building' || !state.site || !state.progress) {
      if (site) site.group.visible = false;
      return;
    }
    const key = `${state.floors}:${state.system}`;
    if (!site || key !== siteKey) {
      if (site) {
        scene.remove(site.group);
        site.dispose();
      }
      site = createSite({ floors: state.floors, system: state.system });
      siteKey = key;
      scene.add(site.group);
    }
    site.set(
      state.site,
      state.progress,
      STEP_SETTINGS[step].siteFigures,
      STEP_SETTINGS[step].siteMotion && !reducedMotion,
      state.callOut,
    );
  }

  /** Part B: the bubble's words from the state; written only when they change. */
  function showBubble(state: SceneState): void {
    const callOut = state.kind === 'building' && state.site ? state.callOut : undefined;
    const key = callOut ? `${callOut.who}|${callOut.line}` : '';
    if (key === bubbleKey) return;
    bubbleKey = key;
    bubble.hidden = !callOut;
    bubble.style.visibility = 'hidden';
    if (callOut) bubble.innerHTML = bubbleHtml(callOut);
  }

  /**
   * Part B: puts the bubble over the speaker's head on screen, moved sideways off the floor being built
   * (the top raised floor and the one above it, projected), and inside the card.
   */
  function placeSpeechBubble(): void {
    const s = shown;
    const at = site?.anchor();
    if (bubble.hidden || s?.kind !== 'building') return;
    const w = host.clientWidth;
    const h = host.clientHeight;
    const toScreen = (v: THREE.Vector3) => {
      const p = v.project(camera);
      return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, behind: p.z > 1 };
    };
    const head = at ? toScreen(at.clone()) : null;
    if (!head || head.behind) {
      bubble.style.visibility = 'hidden';
      return;
    }
    const top = s.progress?.skeleton ?? 0;
    const ys = [Math.max(0, top - 1) * s.floorHeightM, (top + 1) * s.floorHeightM];
    const corners = [-1, 1].flatMap(sx =>
      [-1, 1].flatMap(sz => ys.map(y => toScreen(new THREE.Vector3((sx * s.widthM) / 2, y, (sz * s.depthM) / 2)))),
    );
    const xs = corners.map(c => c.x);
    const yScreen = corners.map(c => c.y);
    const avoid = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...yScreen), y1: Math.max(...yScreen) };
    const p = placeBubble(head, { w: bubble.offsetWidth, h: bubble.offsetHeight }, avoid, { w, h });
    bubble.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
    bubble.style.visibility = 'visible';
  }
  /** Applies a quality step: pixel ratio, ambient occlusion, shadow size, people and cars, 2K facades. */
  function apply(next: Step): void {
    step = next;
    const s = STEP_SETTINGS[step];
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio ?? 1, s.pixelRatio));
    ao.enabled = s.ao;
    if (sun.shadow.mapSize.x !== s.shadow) {
      sun.shadow.mapSize.set(s.shadow, s.shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    if (traffic) traffic.group.visible = s.traffic;
    if (shown) showSite(shown);
    // Story 4.12: the low step has no walking. The card hears of it either way, so its button hides at once.
    if (!s.siteMotion) {
      if (walker) stopWalk(true);
      else host.dispatchEvent(new CustomEvent(WALK_END));
    }
    mats.useHigh(s.hiRes);
    if (s.hiRes && !hiResLoading) {
      hiResLoading = true;
      mats
        .preloadHigh()
        .then(() => {
          if (disposed) return;
          mats.useHigh(STEP_SETTINGS[step].hiRes);
          renderIfStill();
        })
        .catch(() => {
          // The 2K maps are an extra; the 1K ones stay.
        });
    }
    resize();
  }

  /** Clips the building parts of `group` to `plane`, on clones so the shared cached materials stay whole. */
  function clip(group: THREE.Object3D, plane: THREE.Plane, restore: Wipe['restore']): void {
    group.getObjectByName(BUILDING)?.traverse(o => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Line)) return;
      const own = o.material as THREE.Material | THREE.Material[];
      restore.push([o, own]);
      const cloned = (m: THREE.Material) => Object.assign(m.clone(), { clippingPlanes: [plane] });
      o.material = Array.isArray(own) ? own.map(cloned) : cloned(own);
    });
  }

  /** Starts a wipe from `leaving` to `current`; only the leaving building shows, not its plot or limit line. */
  function startWipe(leaving: THREE.Group, top: number): void {
    for (const child of leaving.children) child.visible = child.name === BUILDING;
    const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const restore: Wipe['restore'] = [];
    if (current) clip(current, below, restore);
    clip(leaving, above, restore);
    renderer.localClippingEnabled = true;
    wipe = { leaving, below, above, restore, top, t: 0 };
    stepWipe(0);
  }

  /** Moves the wipe on by `dt` seconds, and ends it at the top. */
  function stepWipe(dt: number): void {
    if (!wipe) return;
    wipe.t += dt;
    const h = -1 + (wipe.top + 3) * Math.min(1, wipe.t / WIPE_SECONDS);
    wipe.below.constant = h;
    wipe.above.constant = -h;
    if (wipe.t >= WIPE_SECONDS) endWipe();
  }

  /** Ends a wipe at once: the leaving group goes, and the building gets its own materials back. */
  function endWipe(): void {
    if (!wipe) return;
    const { leaving, restore } = wipe;
    wipe = null;
    for (const [o, own] of restore) {
      for (const m of [o.material].flat()) m.dispose();
      o.material = own;
    }
    scene.remove(leaving);
    disposeScene(leaving, mats);
    renderer.localClippingEnabled = false;
  }

  function tick(now: number): void {
    const dt = last ? Math.min((now - last) / 1_000, 0.1) : 0;
    last = now;
    stepWipe(dt);
    if (!runningSince) runningSince = now;
    // Story 4.12: walking is the student's own move, so it runs under reduced motion too.
    if (walker) {
      walker.step(dt, held);
      placeCamera();
    }
    if (!reducedMotion) {
      elapsed += dt;
      if (!walker) placeCamera();
      if (traffic?.group.visible) traffic.update(dt);
      // Story 4.11: the site moves only while the run plays (site.animate checks), never under reduced motion.
      if (site && !reducedMotion && STEP_SETTINGS[step].siteMotion) site.animate(dt);
    }
    composer.render();
    placeSpeechBubble();
    if (reportFps) {
      if (!fpsStart) fpsStart = now;
      fpsFrames++;
      if (now - fpsStart >= 1_000) {
        const detail: FpsDetail = { fps: Math.round((fpsFrames * 1_000) / (now - fpsStart)), step };
        if (!fpsWarm) host.dispatchEvent(new CustomEvent(FPS_EVENT, { bubbles: true, detail }));
        fpsWarm = false;
        fpsStart = 0;
        fpsFrames = 0;
      }
    }
    // Quality sample over visible time only: a pause restarts it (see run).
    if (!sampled && now - runningSince > QUALITY.sampleAfterMs) {
      if (!sampleStart) sampleStart = now;
      sampleFrames++;
      if (now - sampleStart > QUALITY.sampleForMs) {
        const slow = (sampleFrames * 1_000) / (now - sampleStart) < QUALITY.minFps;
        if (slow && stepDown(step) !== step) {
          apply(stepDown(step));
          runningSince = now;
          sampleStart = 0;
          sampleFrames = 0;
        } else sampled = true;
      }
    }
  }

  /** Runs the loop when the caller wants it and the card is visible; a pause restarts the sample. */
  function run(): void {
    const on = wanted && visible && !disposed;
    if (on === running) return;
    running = on;
    // A wipe never waits for the card to come back (Tidsplan hides it): it ends here, as a cut.
    if (!on) endWipe();
    last = 0;
    runningSince = 0;
    sampleStart = 0;
    fpsStart = 0;
    fpsFrames = 0;
    fpsWarm = true;
    sampleFrames = 0;
    renderer.setAnimationLoop(on ? tick : null);
  }

  // Story 2.12: the city block replaces the plain surroundings once all its files have loaded.
  // Story 4.11: the CC0 people (Quaternius) replace the site's simple figures once they load, whatever the city
  // does; if they fail, the simple figures stay.
  loadPeople()
    .then(people => {
      if (disposed) return;
      usePeople(people);
      site?.pose();
      room?.seat();
      renderIfStill();
    })
    .catch(() => {});

  const layout = cityLayout(...siteSize());
  loadCityAssets(mats)
    .then(assets => {
      if (disposed) return;
      const city = createCity(layout, mats, assets);
      scene.remove(surroundings);
      disposeScene(surroundings, mats);
      surroundings = city;
      traffic = createTraffic(layout);
      scene.add(city, traffic.group);
      apply(step);
      renderIfStill();
    })
    .catch(() => {
      // The city is an extra: without it the plain scene of story 2.4 stays.
    });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  // Pause when the card is off screen (idea from test/ekte-3d-i-spillet's landing3d.ts); a caller's
  // setActive(false) still wins when the card comes back into view.
  const visibility = new IntersectionObserver(entries => {
    visible = entries.some(e => e.isIntersecting);
    run();
  });
  visibility.observe(host);
  apply(step);
  run();

  return {
    update(state: SceneState): void {
      endWipe();
      const leaving = current;
      current = buildScene(state, mats);
      scene.add(current);
      const height = state.kind === 'building' ? state.heightM : state.heightLimitM;
      // Story 2.14: a change of look wipes up the building while the loop runs; otherwise it cuts.
      if (leaving && wipes(shown, state, running && !reducedMotion)) {
        const before = shown?.kind === 'building' ? shown.heightM : 0;
        startWipe(leaving, Math.max(height, before) + 3);
      } else if (leaving) {
        scene.remove(leaving);
        disposeScene(leaving, mats);
      }
      shown = state;
      showSite(state);
      showRoom(state);
      // Story 4.12: walking follows the site week by week, and ends when the site goes (stage 3).
      if (
        walker &&
        walkable(state, STEP_SETTINGS[step].siteMotion) &&
        state.kind === 'building' &&
        state.site &&
        state.progress
      ) {
        walker.setSite(toWalkSite(state.progress, state.site, state.floors));
        showWalkBuilding();
        turnToSpeaker(state);
      } else stopWalk(true);
      frame = framing(height, state.plotWidthM, state.plotDepthM);
      target = new THREE.Vector3(0, frame.targetY, 0);
      placeCamera();
      renderIfStill();
    },
    setActive(on: boolean): void {
      wanted = on;
      run();
    },
    canWalk,
    walk(on: boolean): boolean {
      if (on) return startWalk();
      stopWalk(false);
      return false;
    },
    key(code: string, down: boolean): void {
      if (!walker || !(WALK_KEYS as readonly string[]).includes(code)) return;
      if (down) held.add(code);
      else held.delete(code);
    },
    look(dx: number, dy: number): void {
      walker?.look(dx, dy);
      if (walker) renderIfStill();
    },
    dispose(): void {
      wanted = false;
      run();
      disposed = true;
      resizeObserver.disconnect();
      visibility.disconnect();
      endWipe();
      dropWalkBuilding(true);
      if (current) disposeScene(current, mats);
      disposeScene(surroundings, mats);
      if (traffic) disposeScene(traffic.group, mats);
      site?.dispose();
      room?.dispose();
      bubble.remove();
      mats.dispose();
      sky?.dispose();
      sun.shadow.map?.dispose();
      sun.dispose();
      ao.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
