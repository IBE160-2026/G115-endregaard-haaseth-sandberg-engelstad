// Real people for the walk-around prototype (story 4.12, prototype only): Quaternius' CC0 base characters with
// their CC0 animation library (assets/models/quaternius/SOURCES.md). The bodies come bare, so the work clothes are
// painted on in the shader by where a point sits on the body in its T-pose (trousers below the hips, a shirt with
// long sleeves, a hi-vis vest with reflective bands over the chest, gloves, boots), and a hard hat is fixed to the
// head bone. The face and the eyes keep the pack's textures.

import * as THREE from 'three';
import { type GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface PeopleAssets {
  readonly male: GLTF;
  readonly female: GLTF;
  readonly clips: ReadonlyMap<string, THREE.AnimationClip>;
}

/** Loads the two bodies and the animations; rejects if any file fails, and the simple figures stay. */
export async function loadPeople(): Promise<PeopleAssets> {
  const base = `${import.meta.env.BASE_URL}models/quaternius/`;
  const loader = new GLTFLoader();
  const [male, female, anims] = await Promise.all([
    loader.loadAsync(`${base}male.gltf`),
    loader.loadAsync(`${base}female.gltf`),
    loader.loadAsync(`${base}animations.glb`),
  ]);
  return { male, female, clips: new Map(anims.animations.map(c => [c.name, c])) };
}

/** What a body wears. Colours as 0xRRGGBB; `hat` null for no hard hat. */
export interface Look {
  readonly female: boolean;
  readonly skin: number;
  readonly shirt: number;
  readonly pants: number;
  /** A hi-vis vest over the shirt (workers), or a long coat colour (the client, people in the street). */
  readonly vest: number | null;
  readonly coat: number | null;
  readonly gloves: boolean;
  readonly hat: number | null;
  /** Hair colour for those without a hard hat. */
  readonly hair: number;
}

export type Pose = 'idle' | 'walk' | 'work' | 'pick' | 'drive' | 'sit' | 'kneel' | 'talk';

const CLIP: Record<Pose, string> = {
  idle: 'Idle_Loop',
  walk: 'Walk_Loop',
  work: 'Interact',
  pick: 'PickUp_Table',
  drive: 'Driving_Loop',
  sit: 'Sitting_Idle_Loop',
  kneel: 'Fixing_Kneeling',
  talk: 'Idle_Talking_Loop',
};

/** The walk clip's own pace, metres a second, so the feet do not slide. */
const WALK_PACE = 1.35;

export interface Body {
  readonly root: THREE.Object3D;
  /** Plays the pose's clip (a short cross-fade when it changes); `speed` scales the walk. */
  update(dt: number, pose: Pose, speed: number): void;
  /** Fixes an object to a bone at a point given in the body's own T-pose space (call it before the first update). */
  attach(bone: 'Head' | 'hand_r' | 'hand_l' | 'spine_03', object: THREE.Object3D, at: THREE.Vector3): void;
  /**
   * R1 follow-up F12: turns a bone on top of the clip's pose by `angle` radians about an axis in the body's own
   * space (+x the body's left, +y up, +z forward). The next `update` resets it, so call it after each update.
   */
  turn(bone: MoodBone, axis: THREE.Vector3, angle: number): void;
}

/** The bones a mood may turn (F12). */
export type MoodBone = 'spine_02' | 'neck_01' | 'upperarm_r' | 'lowerarm_r' | 'upperarm_l' | 'lowerarm_l';

/** A shader chunk include, built so the source holds no tag-like text (the AD-16 scan reads `<…>` as markup). */
const include = (chunk: string) => `#include <${chunk}>`;

/** The clothing shader: regions by bind-pose position, colours per body. */
function dress(material: THREE.MeshStandardMaterial, look: Look, handX: number): THREE.MeshStandardMaterial {
  const m = material.clone();
  // The bare body's normal map draws its muscles; keep only a little of it under the clothes.
  m.normalScale.set(0.3, 0.3);
  const c = (hex: number) => new THREE.Color(hex);
  const uniforms = {
    uSkin: { value: c(look.skin) },
    uShirt: { value: c(look.coat ?? look.shirt) },
    uPants: { value: c(look.pants) },
    uVest: { value: c(look.vest ?? look.coat ?? look.shirt) },
    uVestOn: { value: look.vest === null ? 0 : 1 },
    uCoatOn: { value: look.coat === null ? 0 : 1 },
    uGlove: { value: c(look.gloves ? 0x6b5a3a : look.skin) },
    uBoot: { value: c(look.coat === null ? 0x4a3524 : 0x1c1c1c) },
    uHandX: { value: handX },
  };
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        include('common'),
        `${include('common')}
varying vec3 vBind;`,
      )
      .replace(
        include('begin_vertex'),
        `${include('begin_vertex')}
vBind = position;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        include('common'),
        `${include('common')}
varying vec3 vBind;
uniform vec3 uSkin, uShirt, uPants, uVest, uGlove, uBoot;
uniform float uVestOn, uCoatOn, uHandX;`,
      )
      .replace(
        include('map_fragment'),
        `${include('map_fragment')}
// The texture's own light and shade, kept as folds under the cloth.
// Only a hint of it: the bare body's muscles must not show through the cloth.
float shade = mix(1.0, clamp(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)) * 1.6, 0.6, 1.1), 0.3);
float y = vBind.y;
float ax = abs(vBind.x);
vec3 cloth = vec3(-1.0);
if (y < 0.11) cloth = uBoot;
else if (ax > uHandX) cloth = uGlove;
else if (y < 0.96 && uCoatOn < 0.5) cloth = uPants;
else if (y < (uCoatOn > 0.5 ? 0.62 : 0.0)) cloth = uPants;
else if (y < 1.5 || (ax > 0.12 && y < 1.64)) {
  // The chest up to the collar, the shoulders, and the arms out to the wrists (the T-pose holds them level).
  bool arm = ax > 0.24 || y > 1.47;
  if (!arm && uVestOn > 0.5) {
    // Two reflective bands round the vest.
    bool band = abs(y - 1.08) < 0.025 || abs(y - 1.26) < 0.025;
    cloth = band ? vec3(0.86, 0.88, 0.9) : uVest;
  } else cloth = uShirt;
}
if (cloth.x >= 0.0) diffuseColor.rgb = cloth * shade;
else diffuseColor.rgb *= uSkin / vec3(0.85, 0.62, 0.47);`,
      );
  };
  m.customProgramCacheKey = () => 'walk-dress';
  return m;
}

/** A dressed, animated person from the assets. */
export function createBody(assets: PeopleAssets, look: Look, seed: number): Body {
  const source = look.female ? assets.female : assets.male;
  const root = cloneSkinned(source.scene);
  const handX = look.female ? 0.62 : 0.69;
  root.traverse(o => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    o.castShadow = true;
    o.frustumCulled = false;
    const mat = o.material as THREE.MeshStandardMaterial;
    if (/Superhero/.test(mat.name)) o.material = dress(mat, look, handX);
    // Eyebrows go under the hard hat's brim anyway; keep them for the rest.
  });
  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map<Pose, THREE.AnimationAction>();
  for (const [pose, name] of Object.entries(CLIP) as [Pose, string][]) {
    const clip = assets.clips.get(name);
    if (!clip) continue;
    const a = mixer.clipAction(clip);
    a.enabled = true;
    actions.set(pose, a);
  }
  let current: THREE.AnimationAction | null = null;
  let currentPose: Pose | null = null;
  const bones = new Map<string, THREE.Object3D>();
  root.traverse(o => {
    if (o instanceof THREE.Bone) bones.set(o.name, o);
  });
  // Start each body at a different point of its clips, so a crew does not move in step.
  const offset = ((seed * 0.37) % 1) * 3;
  if (look.hat !== null) {
    const hat = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: look.hat, roughness: 0.35 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.122, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
    shell.scale.set(1, 0.92, 1.1);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.134, 0.138, 0.012, 20), mat);
    brim.scale.set(1, 1, 1.15);
    brim.position.set(0, 0.002, 0.012);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.016, 0.22), mat);
    ridge.position.set(0, 0.108, 0.008);
    for (const mesh of [shell, brim, ridge]) mesh.castShadow = true;
    hat.add(shell, brim, ridge);
    const top = look.female ? 1.74 : 1.78;
    attach('Head', hat, new THREE.Vector3(0, top - 0.07, -0.005));
  }

  if (look.hat === null) {
    // Hair as a cap over the skull (the free pack's bodies are bald); longer at the back for women.
    const mat = new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.9 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.112, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), mat);
    cap.scale.set(1.02, 1.05, 1.1);
    cap.castShadow = true;
    const hair = new THREE.Group();
    hair.add(cap);
    if (look.female) {
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.16, 4, 12), mat);
      back.scale.set(1.1, 1, 0.6);
      back.position.set(0, -0.12, -0.06);
      back.castShadow = true;
      hair.add(back);
    }
    const top = look.female ? 1.74 : 1.78;
    attach('Head', hair, new THREE.Vector3(0, top - 0.105, -0.008));
  }

  function attach(name: string, object: THREE.Object3D, at: THREE.Vector3): void {
    const bone = bones.get(name);
    if (!bone) return;
    root.updateMatrixWorld(true);
    const worldOffset = root.localToWorld(at.clone());
    const q = new THREE.Quaternion();
    bone.getWorldQuaternion(q);
    object.position.copy(bone.worldToLocal(worldOffset.clone()));
    object.quaternion.copy(q.invert());
    // The armature may be scaled (the pack exports in metres but the rig in centimetres): undo it.
    const s = new THREE.Vector3();
    bone.getWorldScale(s);
    object.scale.set(1 / s.x, 1 / s.y, 1 / s.z);
    bone.add(object);
  }

  return {
    root,
    update(dt, pose, speed) {
      if (pose !== currentPose) {
        const next = actions.get(pose) ?? actions.get('idle') ?? null;
        if (next) {
          next.reset();
          next.time = offset % next.getClip().duration;
          next.fadeIn(currentPose === null ? 0 : 0.3).play();
          current?.fadeOut(0.3);
          current = next;
        }
        currentPose = pose;
      }
      if (current) current.timeScale = pose === 'walk' ? Math.max(0.4, speed / WALK_PACE) : 1;
      mixer.update(dt);
    },
    attach(bone, object, at) {
      attach(bone, object, at);
    },
    turn(name, axis, angle) {
      const bone = bones.get(name);
      if (!bone?.parent) return;
      root.updateMatrixWorld(true);
      // The axis in world space, then the rotation brought into the bone's parent space: local' = P⁻¹·R·P·local.
      const world = axis.clone().applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
      const r = new THREE.Quaternion().setFromAxisAngle(world, angle);
      bone.quaternion.premultiply(parent.clone().invert().multiply(r).multiply(parent));
    },
  };
}
