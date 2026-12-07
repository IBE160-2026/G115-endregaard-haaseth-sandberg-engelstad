// The 3D card's view (story 2.4, AD-15): a look-only, realistic rendering of the chosen building in
// daylight. It only draws the SceneState it is given; there is no player, no camera control and no
// callback. Loaded lazily with `three` (main.ts), so the landing page never pays for it.
// Rewritten from the v0.5 walking scene (git tag v0.5, `ByggAPP/src/ui/view3d.ts`); kept from it:
// the renderer setup, the automatic quality drop and pausing when hidden.
// Story 2.12: the city block (city.ts, cityScene.ts) and the people and cars (traffic.ts) load after the
// plain scene and replace its surroundings; the quality drop has three steps; the camera sways on the
// street side instead of circling, so the neighbours never hide the building.

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { buildScene, createSurroundings, disposeScene, siteSize } from './building';
import { cameraAt, cityLayout, framing, swayAngle } from './city';
import { createCity, loadCityAssets } from './cityScene';
import { Materials } from './materials';
import type { SceneState, View3d } from './sceneState';
import { createSun, loadSky } from './sky';
import { createTraffic, type Traffic } from './traffic';
import { fixedStep, STEP_SETTINGS, type Step, startStep, stepDown } from './quality';

/**
 * The automatic quality drop (story 2.4, decision 2; three steps since 2.12): sample the frame rate from
 * 3 s of visible time for 4 s; below 32 fps step down once and sample again.
 */
const QUALITY = { sampleAfterMs: 3_000, sampleForMs: 4_000, minFps: 32 };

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
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
  let traffic: Traffic | null = null;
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

  function resize(): void {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function placeCamera(): void {
    const [x, y, z] = cameraAt(swayAngle(reducedMotion ? 0 : elapsed), frame);
    camera.position.set(x, y, z);
    camera.lookAt(target);
  }

  function renderIfStill(): void {
    if (!running && !disposed) composer.render();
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

  function tick(now: number): void {
    const dt = last ? Math.min((now - last) / 1_000, 0.1) : 0;
    last = now;
    if (!runningSince) runningSince = now;
    if (!reducedMotion) {
      elapsed += dt;
      placeCamera();
      if (traffic?.group.visible) traffic.update(dt);
    }
    composer.render();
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
    last = 0;
    runningSince = 0;
    sampleStart = 0;
    sampleFrames = 0;
    renderer.setAnimationLoop(on ? tick : null);
  }

  // Story 2.12: the city block replaces the plain surroundings once all its files have loaded.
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
      if (current) {
        scene.remove(current);
        disposeScene(current, mats);
      }
      current = buildScene(state, mats);
      scene.add(current);
      const height = state.kind === 'building' ? state.heightM : state.heightLimitM;
      frame = framing(height, state.plotWidthM, state.plotDepthM);
      target = new THREE.Vector3(0, frame.targetY, 0);
      placeCamera();
      renderIfStill();
    },
    setActive(on: boolean): void {
      wanted = on;
      run();
    },
    dispose(): void {
      wanted = false;
      run();
      disposed = true;
      resizeObserver.disconnect();
      visibility.disconnect();
      if (current) disposeScene(current, mats);
      disposeScene(surroundings, mats);
      if (traffic) disposeScene(traffic.group, mats);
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
