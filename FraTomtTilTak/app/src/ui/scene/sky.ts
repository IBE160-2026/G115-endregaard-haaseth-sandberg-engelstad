// A real sky for the 3D card: a CC0 HDRI (Poly Haven, see assets/textures/SOURCES.md) as background,
// ambient light and reflections in the glass (story 2.4, decision 1). The sun is a separate light so
// it can cast shadows. Idea of sky plus environment from
// `test/ekte-3d-i-spillet:FraTomtTilTak/app/src/landing3d.ts`, which used a procedural Sky instead.

import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

/** Where the sun stands, matching the bright part of the HDRI after its rotation. */
const SUN = new THREE.Vector3(-60, 90, 50);
/** The HDRI's rotation so the light falls across the front of the building. */
const SKY_ROTATION = 1.2;

/** Loads the sky; the promise settles when it is in place (rejects if the file cannot load). */
export function loadSky(scene: THREE.Scene): Promise<THREE.Texture> {
  return new HDRLoader().loadAsync(`${import.meta.env.BASE_URL}hdri/sky_1k.hdr`).then(hdr => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = hdr;
    scene.background = hdr;
    scene.backgroundRotation.y = SKY_ROTATION;
    scene.environmentRotation.y = SKY_ROTATION;
    scene.environmentIntensity = 0.9;
    return hdr;
  });
}

/** The sun: a warm directional light with soft shadows over `radius` metres around the site. */
export function createSun(radius: number, shadowSize: number): THREE.DirectionalLight {
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.position.copy(SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 10, far: 300 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  return sun;
}
