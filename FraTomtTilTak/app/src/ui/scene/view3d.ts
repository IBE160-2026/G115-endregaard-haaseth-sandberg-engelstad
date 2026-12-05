// The 3D card's view (story 2.4, AD-15): a look-only, realistic rendering of the chosen building in
// daylight. It only draws the SceneState it is given; there is no player, no camera control and no
// callback. Loaded lazily with `three` (main.ts), so the landing page never pays for it.
// Rewritten from the v0.5 walking scene (git tag v0.5, `ByggAPP/src/ui/view3d.ts`); kept from it:
// the renderer setup, the automatic quality drop and pausing when hidden.

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { buildScene, createSurroundings, disposeScene, siteSize } from './building';
import { Materials } from './materials';
import type { SceneState, View3d } from './sceneState';
import { createSun, loadSky } from './sky';

/**
 * The automatic quality drop from v0.5 (story 2.4, decision 2): start high, sample the frame rate
 * from 3 s of visible time for 4 s, and below 32 fps go low: pixel ratio 1, no ambient occlusion,
 * smaller shadows. `?kvalitet=lav` starts low.
 */
const QUALITY = { sampleAfterMs: 3_000, sampleForMs: 4_000, minFps: 32, highShadow: 4_096, lowShadow: 1_024 };
/** The slow drift of the camera around the site, radians per second (none under reduced motion). */
const DRIFT = 0.02;

/**
 * Makes the view in `host`. It resolves only when every texture and the sky have loaded, and rejects
 * (after removing its canvas) if any of them, or WebGL itself, fails, so the card can show its drawing.
 */
export async function createView3d(host: HTMLElement): Promise<View3d> {
  const startLow = new URLSearchParams(globalThis.location?.search ?? '').get('kvalitet') === 'lav';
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
    renderer.setPixelRatio(startLow ? 1 : Math.min(globalThis.devicePixelRatio ?? 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const [siteW] = siteSize();
    sun = createSun(siteW * 1.6, startLow ? QUALITY.lowShadow : QUALITY.highShadow);
    surroundings = createSurroundings(mats);
    scene.add(surroundings, sun);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    ao = new GTAOPass(scene, camera, 1, 1);
    ao.blendIntensity = 0.8;
    ao.enabled = !startLow;
    composer.addPass(ao);
    composer.addPass(new OutputPass());
    [sky] = await Promise.all([loadSky(scene), mats.preloadAll()]);
  } catch (error) {
    return fail(error);
  }

  let current: THREE.Group | null = null;
  let target = new THREE.Vector3();
  let distance = 80;
  let angle = 0.65;
  /** What the caller asked for (setActive), and whether the card is on screen. */
  let wanted = true;
  let visible = true;
  let running = false;
  let last = 0;
  let low = startLow;
  /** The quality sample: done once; counts only time while running. */
  let sampled = startLow;
  let runningSince = 0;
  let sampleStart = 0;
  let sampleFrames = 0;

  function resize(): void {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function placeCamera(): void {
    camera.position.set(
      target.x + Math.sin(angle) * distance,
      target.y + distance * 0.32,
      target.z + Math.cos(angle) * distance,
    );
    camera.lookAt(target);
  }

  function goLow(): void {
    low = true;
    renderer.setPixelRatio(1);
    ao.enabled = false;
    sun.shadow.mapSize.set(QUALITY.lowShadow, QUALITY.lowShadow);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    resize();
  }

  function tick(now: number): void {
    const dt = last ? Math.min((now - last) / 1_000, 0.1) : 0;
    last = now;
    if (!runningSince) runningSince = now;
    if (!reducedMotion) {
      angle += DRIFT * dt;
      placeCamera();
    }
    composer.render();
    // Quality sample over visible time only: a pause restarts it (see run).
    if (!sampled && now - runningSince > QUALITY.sampleAfterMs) {
      if (!sampleStart) sampleStart = now;
      sampleFrames++;
      if (now - sampleStart > QUALITY.sampleForMs) {
        sampled = true;
        if (!low && (sampleFrames * 1_000) / (now - sampleStart) < QUALITY.minFps) goLow();
      }
    }
  }

  /** Runs the loop when the caller wants it and the card is visible; a pause restarts the sample. */
  function run(): void {
    const on = wanted && visible;
    if (on === running) return;
    running = on;
    last = 0;
    runningSince = 0;
    sampleStart = 0;
    sampleFrames = 0;
    renderer.setAnimationLoop(on ? tick : null);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  // Pause when the card is off screen (idea from test/ekte-3d-i-spillet's landing3d.ts); a caller's
  // setActive(false) still wins when the card comes back into view.
  const visibility = new IntersectionObserver(entries => {
    visible = entries.some(e => e.isIntersecting);
    run();
  });
  visibility.observe(host);
  resize();
  run();

  return {
    update(state: SceneState): void {
      if (current) {
        scene.remove(current);
        disposeScene(current, mats);
      }
      current = buildScene(state, mats);
      scene.add(current);
      const height = state.kind === 'building' ? state.heightM : state.heightLimitM;
      const span = Math.max(state.plotWidthM, state.plotDepthM, height);
      target = new THREE.Vector3(0, height * 0.42, 0);
      distance = span * 1.45 + 24;
      placeCamera();
      if (!running) composer.render();
    },
    setActive(on: boolean): void {
      wanted = on;
      run();
    },
    dispose(): void {
      wanted = false;
      run();
      resizeObserver.disconnect();
      visibility.disconnect();
      if (current) disposeScene(current, mats);
      disposeScene(surroundings, mats);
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
