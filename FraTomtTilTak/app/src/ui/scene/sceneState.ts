// What the 3D card shows, as plain data (AD-15). Pure: the same facts always give the same state,
// so the card, the text alternative and the static illustration can never disagree. The figures
// come from the caller (story 2.5 maps the engine's concept results into ConceptFacts); only the
// floor height and the zoning limits are read from params.ts.

import { params, type System } from '../../engine/data/params';
import type { Outcome } from '../../engine/debrief/outcome';
import type { Step } from '../../engine/playthrough';
import { PARTS } from '../../engine/concept';
import type { Part } from '../../engine/data/params';
import type { CardSite, SceneCallOut } from './siteState';
import type { PickKind } from '../../content/scene';

/**
 * How far the building is drawn (story 2.14): as an outline of its floors until the student has
 * chosen a structural system, then with that system's facade and materials.
 */
export type Look = 'outline' | 'material';

/** The facts about a chosen concept that the card needs. Areas in whole m². */
export interface ConceptFacts {
  readonly floors: number;
  readonly system: System;
  readonly footprintM2: number;
  readonly plotM2: number;
  /** Story 2.14; without it the building is drawn in its material (stage 2, tests of 2.4). */
  readonly look?: Look;
  /** Story 4.10: how far the building has come in stage 2; without it the building is finished. */
  readonly progress?: BuildProgress;
  /** Story 4.11: the working site around it in stage 2. */
  readonly site?: CardSite;
  /** Story 4.11 part B: who calls out the event the run waits at, until the student decides. */
  readonly callOut?: SceneCallOut;
}

/**
 * Story 4.10: what stands on the plot in a week of stage 2. `step` is the first part not done
 * (`finished` when all are). Floors count from the bottom: `closed` have facade and windows,
 * `skeleton` (≥ closed) have the bare structure, the rest stay as outline.
 */
export interface BuildProgress {
  readonly week: number;
  readonly step: Part | 'finished';
  /** Percent done of `step`, rounded; 100 when finished. */
  readonly percent: number;
  readonly ground: 'none' | 'pit' | 'foundation';
  readonly skeleton: number;
  readonly closed: number;
  /** Share 0–1 of the rooms that are lit (Teknikk og innredning done so far). */
  readonly lit: number;
  /** The title of the event the run waits at, or null. */
  readonly event: string | null;
}

/** Done weeks and duration of each part at a week (the shape of `Timeline.parts`). */
export type PartsDone = Readonly<Record<Part, { readonly done: number; readonly of: number }>>;

const share = (p: { done: number; of: number }) => (p.of <= 0 ? 1 : p.done / p.of);

/**
 * Story 4.10: the building's progress from the playback cursor. Pure; a zero-length part counts as done.
 * Floors rise as ceil(share × floors), so a floor that has started counts as reist.
 */
export function buildProgress(
  parts: PartsDone,
  floors: number,
  week: number,
  event: string | null = null,
): BuildProgress {
  const step = PARTS.find(p => share(parts[p]) < 1) ?? 'finished';
  const current = step === 'finished' ? PARTS.length : PARTS.indexOf(step);
  // Parts before the current one are done, the current one is under way, later ones have not started.
  const at = (p: Part) => {
    const i = PARTS.indexOf(p);
    return i < current ? 1 : i === current ? share(parts[p]) : 0;
  };
  const rise = (s: number) => Math.min(floors, Math.ceil(s * floors));
  const ground = at('ground');
  return {
    week,
    step,
    percent: step === 'finished' ? 100 : Math.round(100 * share(parts[step])),
    // The pit shows from the first week of groundworks, so the picture matches "byggegropen graves".
    ground: ground >= 0.5 ? 'foundation' : step === 'ground' ? 'pit' : 'none',
    skeleton: rise(at('frame')),
    closed: rise(at('envelope')),
    lit: at('interior'),
    event,
  };
}

export interface BuildingState {
  readonly kind: 'building';
  readonly look: Look;
  readonly floors: number;
  readonly system: System;
  readonly footprintM2: number;
  readonly plotM2: number;
  /** Floors × floor height (S4), metres. */
  readonly heightM: number;
  /** How many of the top floors are above the height limit (S9); 0 when allowed. */
  readonly floorsOverLimit: number;
  /** Footprint as a rectangle, metres: width = √(area × aspect), depth = area ÷ width. */
  readonly widthM: number;
  readonly depthM: number;
  /** Plot as a rectangle with the same aspect, metres. */
  readonly plotWidthM: number;
  readonly plotDepthM: number;
  /** Story 4.10: absent in stage 1, where the building is drawn finished. */
  readonly progress?: BuildProgress;
  /** Story 4.11: absent in stage 1 and stage 3. */
  readonly site?: CardSite;
  /** Story 4.11 part B: the call-out while the run waits at an event. */
  readonly callOut?: SceneCallOut;
}

/** No concept chosen yet: the empty site (S10) and the height limit. */
export interface EmptyState {
  readonly kind: 'empty';
  readonly plotM2: number;
  readonly plotWidthM: number;
  readonly plotDepthM: number;
}

export type SceneState = (BuildingState | EmptyState) & {
  readonly floorHeightM: number;
  readonly heightLimitM: number;
  /** Story 4.12: 'hut' in the meetings (Oppdrag, Legg frem, stage 3): the card shows the hut's meeting room. */
  readonly place?: 'hut';
  /** R1 follow-up F12: how the closing meeting in the hut takes the outcome; absent as at the start. */
  readonly mood?: SceneMood;
};

/** F12: a good or a bad outcome in the closing meeting; a mixed one shows the room as at the start. */
export type SceneMood = 'good' | 'bad';

/** F12: the debrief's outcome (engine/debrief/outcome.ts) as the hut shows it. */
export const moodOf = (outcome: Outcome): SceneMood | undefined => (outcome === 'mixed' ? undefined : outcome);

/** Story 4.12: the state seen from the hut's meeting room; F12 adds the closing meeting's mood. */
export const inHut = (s: SceneState, mood?: SceneMood): SceneState => ({
  ...s,
  place: 'hut',
  ...(mood ? { mood } : {}),
});

/** Story 4.12: the stage 1 steps held in the hut: the start meeting and the plan presented to the client. */
export const inHutOn = (step: Step): boolean => step === 'oppdrag' || step === 'leggFrem';

/**
 * Footprint aspect (length ÷ depth) for drawing only. An office floor plate is about 1.7 times as
 * long as it is deep (idea from `test/ekte-3d-i-spillet:FraTomtTilTak/app/src/landing3d.ts`).
 */
export const ASPECT = 1.7;

const rectangle = (areaM2: number): [number, number] => {
  const width = Math.sqrt(areaM2 * ASPECT);
  return [width, areaM2 / width];
};

/** The card's state for a concept, or for the empty site when there is none (story 2.4, decision 5). */
export function sceneState(facts: ConceptFacts | null): SceneState {
  const floorHeightM = params.S4.value;
  const heightLimitM = params.S9.value;
  if (!facts) {
    const [plotWidthM, plotDepthM] = rectangle(params.S10.value);
    return { kind: 'empty', plotM2: params.S10.value, plotWidthM, plotDepthM, floorHeightM, heightLimitM };
  }
  const { floors, footprintM2, plotM2 } = facts;
  if (!Number.isSafeInteger(floors) || floors < 1) throw new Error(`Floors must be a whole number ≥ 1, got ${floors}`);
  if (!(footprintM2 > 0) || !(plotM2 >= footprintM2)) throw new Error('The plot must be at least the footprint');
  const heightM = floors * floorHeightM;
  const floorsWithin = Math.floor(heightLimitM / floorHeightM);
  const [widthM, depthM] = rectangle(footprintM2);
  const [plotWidthM, plotDepthM] = rectangle(plotM2);
  return {
    kind: 'building',
    look: facts.look ?? 'material',
    floors,
    system: facts.system,
    footprintM2,
    plotM2,
    heightM,
    floorsOverLimit: Math.max(0, floors - floorsWithin),
    widthM,
    depthM,
    plotWidthM,
    plotDepthM,
    floorHeightM,
    heightLimitM,
    ...(facts.progress ? { progress: facts.progress } : {}),
    ...(facts.site ? { site: facts.site } : {}),
    ...(facts.callOut ? { callOut: facts.callOut } : {}),
  };
}

/**
 * What the card shows on a stage 1 step (story 2.14): the empty site in the meeting, the outline in
 * Konsept until a system is chosen, and the material from then on. `systemChosen` is true once the
 * student picked a system or left Konsept; the preselected system alone is not a choice.
 */
export function sceneLook(step: Step, systemChosen: boolean): 'empty' | Look {
  if (step === 'oppdrag') return 'empty';
  if (step === 'konsept' && !systemChosen) return 'outline';
  return 'material';
}

/**
 * Whether going from one state to the next changes how the building looks (story 2.14): outline to
 * material or back, or another system's material. The view shows such a change as a short wipe; any
 * other change (floors, the empty site) is drawn at once.
 */
export function lookChanged(previous: SceneState | null, next: SceneState): boolean {
  if (previous?.kind !== 'building' || next.kind !== 'building') return false;
  if (previous.look !== next.look) return true;
  return next.look === 'material' && previous.system !== next.system;
}

/** Whether the view wipes to `next`: a change of look while it may animate (not under reduced motion). */
export const wipes = (previous: SceneState | null, next: SceneState, mayAnimate: boolean) =>
  mayAnimate && lookChanged(previous, next);

/**
 * AD-15: the 3D view's whole surface. It only draws the state it is given; it never calls back.
 * The card holds it through this type, so `three` loads only with the view itself.
 */
export interface View3d {
  update(state: SceneState): void;
  /** Pause (false) or resume (true) the render loop, e.g. when the card is hidden. */
  setActive(on: boolean): void;
  dispose(): void;
  // Story 4.12: walking on the site in stage 2. Optional, so fakes fit. When walking ends by itself (low quality,
  // the site gone), the view fires `WALK_END` on its host element.
  /** Whether walking can start now: stage 2 with the site, and not the low quality step. */
  canWalk?(): boolean;
  /** F15: whether walking is off only because the view runs on the low quality step. */
  walkBlocked?(): boolean;
  /** Starts or stops walking; returns whether the student is walking afterwards. */
  walk?(on: boolean): boolean;
  /** A movement key went down or up (codes as in `WALK_KEYS`). */
  key?(code: string, down: boolean): void;
  /** A drag of dx, dy pixels while walking. */
  look?(dx: number, dy: number): void;
  // R1 follow-up F4: the student turns, tilts and zooms the overview in stage 2, and clicks things to have them named.
  /** Whether the overview can be moved now: stage 2's site in the 3D view, not walking. */
  canOrbit?(): boolean;
  /** A drag of dx, dy pixels on the overview. */
  orbit?(dx: number, dy: number): void;
  /** A wheel turn (pixels, down is away) or a pinch (`factor`, below 1 is closer). */
  zoom?(deltaY: number, factor?: number): void;
  /** An overview key (`KeyboardEvent.key`); returns whether it was one. */
  orbitKey?(key: string): boolean;
  /** Back to the swaying overview. */
  resetView?(): void;
  /** Whether the student has moved the overview away from the sway. */
  viewMoved?(): boolean;
  /** What is at x, y pixels in the stage (and remembers it for the label), or null. */
  pick?(x: number, y: number): PickKind | null;
  /** The next thing on the site to name (Enter), or null when nothing shows. */
  cycle?(): PickKind | null;
  /** Shows the label's HTML at the picked thing, or hides it (null). */
  showLabel?(html: string | null): void;
}

/**
 * Story 4.12: whether the student can walk in this state: stage 2 once the site is open (from groundworks), with
 * the site moving on this quality step (not low). The view uses it to offer walking and to end it.
 */
export const walkable = (state: SceneState | null, siteMotion: boolean): boolean =>
  siteMotion && state?.kind === 'building' && !!state.site?.open && !!state.progress;

/**
 * R3 follow-up F15 (Trond, 2026-12-14): true when the low quality step is the only thing that stops walking. The
 * card then shows the walk buttons disabled with the reason, so they do not vanish without a word.
 */
export const walkBlockedByQuality = (state: SceneState | null, siteMotion: boolean): boolean =>
  !siteMotion && walkable(state, true);

/**
 * R1 follow-up F4: whether the student can move the overview in this state: stage 2 (the card has the site and its
 * progress), not seen from the hut. Every quality step, since it costs nothing per frame.
 */
export const orbitable = (state: SceneState | null): boolean =>
  state?.kind === 'building' && !!state.site && !!state.progress && state.place !== 'hut';

/** Story 4.12: the event the view fires on its host when walking ends without being asked. */
export const WALK_END = 'walkend';
