// Story 4.12: walking on the 3D card's site. Pure (no three.js, no DOM), so it can be tested: the view feeds it
// the keys held and the drag, and reads the pose for its camera. The walking model itself (what is solid, what
// can be stood on, the stairs) is the prototype's, from ui/walk/site.ts, used unchanged.
// AD-15 (amended 2026-12-07): presentation only; nothing here reaches the engine.

import { EYE, floorAt, inside, type Layout, move, obstacles, type SiteState, surfaces } from '../walk/site';

/** Walking and running speed, m/s, and turning speed, rad/s (as in the prototype). */
export const WALK_SPEED = 1.7;
export const RUN_SPEED = 4;
const TURN_SPEED = 1.8;
/** Radians per pixel of drag. */
const LOOK = 0.0025;
const MAX_PITCH = 1.3;

/** The keys that move the student; the view passes only these to `step`, and the card swallows them. */
export const WALK_KEYS = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
] as const;

/** Where the student stands and looks; `y` is the eye. */
export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly pitch: number;
}

/** Where walking starts: just outside the hut door, facing the site (+x). */
export function doorPose(l: Layout): Pose {
  return { x: l.hut.x1 + 1.2, y: EYE, z: l.hut.doorZ, yaw: -Math.PI / 2, pitch: 0 };
}

/** A pose at (x, eye, z) looking at the point (tx, ty, tz). */
export function poseLookingAt(x: number, z: number, tx: number, ty: number, tz: number): Pose {
  const dx = tx - x;
  const dz = tz - z;
  return { x, y: EYE, z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(ty - EYE, Math.hypot(dx, dz)) };
}

export interface Walker {
  pose(): Pose;
  /** The site changed (a new week): what is solid and what can be stood on follow it. */
  setSite(state: SiteState): void;
  /** One frame: moves and turns by the keys held, and runs a turn towards a speaker. */
  step(dt: number, keys: ReadonlySet<string>): void;
  /** A drag of dx, dy pixels; it cancels a turn in progress. */
  look(dx: number, dy: number): void;
  /** Turns towards a point, gliding, or at once when `cut` (reduced motion). */
  lookAt(x: number, y: number, z: number, cut: boolean): void;
}

/** A walker on the site `l` in the state `state`, outside the hut door unless `from` says where (tests). */
export function createWalker(l: Layout, state: SiteState, from: Pose = doorPose(l)): Walker {
  let solid = obstacles(l, state);
  let ground = surfaces(l, state);
  const me = { x: from.x, z: from.z, y: from.y - EYE, yaw: from.yaw, pitch: from.pitch };
  let turn: { yaw: number; pitch: number } | null = null;
  const held = (keys: ReadonlySet<string>, ...codes: string[]) => (codes.some(c => keys.has(c)) ? 1 : 0);

  return {
    pose: () => ({ x: me.x, y: me.y + EYE, z: me.z, yaw: me.yaw, pitch: me.pitch }),
    setSite(next) {
      solid = obstacles(l, next);
      ground = surfaces(l, next);
      // A new week can put a wall where the student stands, or take the floor away: back to the door then.
      const boxed = solid.some(b => inside(b, me.x, me.z) && me.y + 0.1 >= b.y0 && me.y + 0.1 < b.y1);
      if (boxed || !Number.isFinite(floorAt(ground, me.x, me.z, me.y))) {
        const door = doorPose(l);
        me.x = door.x;
        me.z = door.z;
        me.y = 0;
        turn = null;
      }
    },
    step(dt, keys) {
      const forward = held(keys, 'KeyW', 'ArrowUp') - held(keys, 'KeyS', 'ArrowDown');
      const strafe = held(keys, 'KeyD') - held(keys, 'KeyA');
      const spin = held(keys, 'KeyQ', 'ArrowLeft') - held(keys, 'KeyE', 'ArrowRight');
      if (spin) {
        turn = null;
        me.yaw += spin * TURN_SPEED * dt;
      }
      if (forward || strafe) {
        const v = (held(keys, 'ShiftLeft', 'ShiftRight') ? RUN_SPEED : WALK_SPEED) * dt;
        const len = Math.hypot(forward, strafe);
        const sin = Math.sin(me.yaw);
        const cos = Math.cos(me.yaw);
        const dx = ((-sin * forward + cos * strafe) / len) * v;
        const dz = ((-cos * forward - sin * strafe) / len) * v;
        [me.x, me.z] = move(solid, ground, me.x, me.z, me.y, dx, dz);
      }
      // Up a step at once, down at most 9 m/s (a fall off an edge is not instant).
      const floor = floorAt(ground, me.x, me.z, me.y);
      if (Number.isFinite(floor)) me.y = floor < me.y ? Math.max(floor, me.y - 9 * dt) : floor;
      if (turn) {
        const t = Math.min(1, dt * 3);
        const dyaw = Math.atan2(Math.sin(turn.yaw - me.yaw), Math.cos(turn.yaw - me.yaw));
        me.yaw += dyaw * t;
        me.pitch += (turn.pitch - me.pitch) * t;
        if (Math.abs(dyaw) < 0.01 && Math.abs(turn.pitch - me.pitch) < 0.01) turn = null;
      }
    },
    look(dx, dy) {
      turn = null;
      me.yaw -= dx * LOOK;
      me.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, me.pitch - dy * LOOK));
    },
    lookAt(x, y, z, cut) {
      const dx = x - me.x;
      const dz = z - me.z;
      const flat = Math.hypot(dx, dz);
      const pitch = Math.atan2(y - (me.y + EYE), flat);
      // Straight above or below: keep the heading, and never look further up or down than a drag can.
      const aim = {
        yaw: flat < 1e-3 ? me.yaw : Math.atan2(-dx, -dz),
        pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch)),
      };
      if (cut) {
        me.yaw = aim.yaw;
        me.pitch = aim.pitch;
        turn = null;
      } else turn = aim;
    },
  };
}
