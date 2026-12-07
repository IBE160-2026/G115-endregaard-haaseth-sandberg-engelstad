// What the 3D card shows, as plain data (AD-15). Pure: the same facts always give the same state,
// so the card, the text alternative and the static illustration can never disagree. The figures
// come from the caller (story 2.5 maps the engine's concept results into ConceptFacts); only the
// floor height and the zoning limits are read from params.ts.

import { params, type System } from '../../engine/data/params';
import type { Step } from '../../engine/playthrough';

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
};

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
}
