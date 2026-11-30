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
 * from 3 s for 4 s, and below 32 fps go low: pixel ratio 1, no ambient occlusion, smaller shadows.
 * `?kvalitet=lav` starts low.
 */
const QUALITY = { sampleAfterMs: 3_000, sampleForMs: 4_000, minFps: 32, highShadow: 4_096, lowShadow: 1_024 };
/** The slow drift of the camera around the site, radians per second (none under reduced motion). */
const DRIFT = 0.02;

export function createView3d(host: HTMLElement): View3d {
  const startLow = new URLSearchParams(globalThis.location?.search ?? '').get('kvalitet') === 'lav';
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(startLow ? 1 : Math.min(globalThis.devicePixelRatio ?? 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe8f0);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 2_000);
  const mats = new Materials(renderer.capabilities.getMaxAnisotropy());
  const [siteW] = siteSize();
  const sun = createSun(siteW * 1.6, startLow ? QUALITY.lowShadow : QUALITY.highShadow);
  const surroundings = createSurroundings(mats);
  scene.add(surroundings, sun);
  // Without the HDRI (it failed to load), a soft sky light keeps the scene readable.
  loadSky(scene).catch(() => scene.add(new THREE.HemisphereLight(0xdfe8f0, 0x6f7a5a, 1.2)));

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 1, 1);
  ao.blendIntensity = 0.8;
  ao.enabled = !startLow;
  composer.addPass(ao);
  composer.addPass(new OutputPass());

  let current: THREE.Group | null = null;
  let target = new THREE.Vector3();
  let distance = 80;
  let angle = 0.65;
  let active = true;
  let last = 0;
  let low = startLow;
  let sampleStart = 0;
  let sampleFrames = 0;
  const startedAt = performance.now();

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
    if (!reducedMotion) {
      angle += DRIFT * dt;
      placeCamera();
    }
    composer.render();
    // Quality sample: count frames in the window after the scene has settled.
    const since = now - startedAt;
    if (!low && since > QUALITY.sampleAfterMs) {
      if (!sampleStart) sampleStart = now;
      sampleFrames++;
      if (now - sampleStart > QUALITY.sampleForMs) {
        if ((sampleFrames * 1_000) / (now - sampleStart) < QUALITY.minFps) goLow();
        else low = true; // fast enough: stop sampling
      }
    }
  }

  function setActive(on: boolean): void {
    active = on;
    last = 0;
    renderer.setAnimationLoop(on ? tick : null);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  // Pause when the card is off screen (idea from test/ekte-3d-i-spillet's landing3d.ts).
  const visibility = new IntersectionObserver(entries => {
    const visible = entries.some(e => e.isIntersecting);
    if (visible !== active) setActive(visible);
  });
  visibility.observe(host);
  resize();
  setActive(true);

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
      if (!active) composer.render();
    },
    setActive,
    dispose(): void {
      setActive(false);
      resizeObserver.disconnect();
      visibility.disconnect();
      if (current) disposeScene(current, mats);
      disposeScene(surroundings, mats);
      mats.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
