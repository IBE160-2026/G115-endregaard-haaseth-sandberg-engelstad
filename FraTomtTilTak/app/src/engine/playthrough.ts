// The playthrough (AD-7/AD-8): immutable data, changed only by `reduce(state, command)`. Figures,
// warnings and bands are never stored here; `derive(state)` computes them. Wall-clock time enters
// only as `at` on a command and is written only to the decision log, so the same seed and the same
// commands give a deep-equal state (FR-30).

import { type Concept, checkConcept, PARTS } from './concept';
import { type Part, params, RESPONSES, type Response, type Risk, risks, type System } from './data/params';
import { derive, type WarningCode } from './derive';
import { type Draws, drawAll } from './draws';
import { type Choices, knownRisks, responseOutcomes } from './risks';
import type { Plan } from './targets';
import { NOK_STEP } from './units';

/** The difficulty ids, the keys of S35: easy, medium, hard. */
export type Difficulty = keyof typeof params.S35.value;

/** The stage 1 steps, in order. */
export type Step = 'oppdrag' | 'konsept' | 'tidsplan' | 'risiko' | 'leggFrem';
export const STEP_ORDER: readonly Step[] = Object.freeze(['oppdrag', 'konsept', 'tidsplan', 'risiko', 'leggFrem']);

/** Stays 'plan' after approval; Epic 4 moves it on. */
export type Stage = 'plan' | 'run' | 'debrief';

/** The plan the student is building in stage 1. `null` means not filled in yet. */
export interface DraftPlan {
  readonly concept: Concept;
  readonly estimates: Readonly<Record<Part, number | null>>;
  readonly choices: Choices;
  readonly reserve: { readonly weeks: number | null; readonly cost: number | null };
}

/** The locked plan. Story 2.7 adds milestones here. */
export type ApprovedPlan = Plan;

export type LogEntry =
  | {
      readonly at: number;
      readonly kind: 'stepLeft';
      readonly step: Step;
      readonly choice: DraftPlan;
      readonly recommendation: null;
      /** Warnings that fire for the first time in this playthrough. */
      readonly warnings: readonly WarningCode[];
    }
  | {
      readonly at: number;
      readonly kind: 'planApproved';
      readonly choice: ApprovedPlan;
      readonly recommendation: null;
      readonly warnings: readonly WarningCode[];
      /** Every warning open at approval, also those logged before (FR-13). */
      readonly openWarnings: readonly WarningCode[];
    };

export interface Playthrough {
  readonly id: string;
  readonly seed: number;
  readonly difficulty: Difficulty;
  readonly stage: Stage;
  /** Drawn once at start from the seed (AD-2). */
  readonly draws: Draws;
  readonly draft: DraftPlan;
  readonly approved: ApprovedPlan | null;
  readonly log: readonly LogEntry[];
}

/** Commands: plain objects with a camelCase `type` and `at`, the wall-clock time in ms. */
export type Command =
  | { readonly type: 'setFloors'; readonly at: number; readonly floors: number }
  | { readonly type: 'setSystem'; readonly at: number; readonly system: System }
  | { readonly type: 'setDuration'; readonly at: number; readonly part: Part; readonly weeks: number | null }
  | { readonly type: 'setResponse'; readonly at: number; readonly risk: Risk['id']; readonly response: Response }
  | { readonly type: 'setReserveWeeks'; readonly at: number; readonly weeks: number | null }
  | { readonly type: 'setReserveCost'; readonly at: number; readonly cost: number | null }
  | { readonly type: 'leaveStep'; readonly at: number; readonly step: Step }
  | { readonly type: 'approvePlan'; readonly at: number };

/** The floors a student can choose. */
const FLOORS = { min: 3, max: 8 } as const;

/** Upper bounds on typed input, far above any sane plan, so no rule overflows safe integers. */
const MAX_WEEKS = 999;
const MAX_RESERVE_COST = 1_000_000_000;

/** A new draft: a neutral middle concept, nothing estimated, chosen or reserved. */
const START_CONCEPT: Concept = { floors: 5, system: 'cast' };

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const key of Object.keys(value)) deepFreeze((value as Record<string, unknown>)[key]);
    Object.freeze(value);
  }
  return value;
}

/** Starts a playthrough. A seed outside [0, 2^32) or an unknown difficulty throws. */
export function start({ seed, difficulty }: { seed: number; difficulty: Difficulty }): Playthrough {
  if (!Object.hasOwn(params.S35.value, difficulty)) throw new Error(`Unknown difficulty: ${difficulty}`);
  const draws = drawAll(seed);
  return deepFreeze({
    id: `pt-${seed}-${difficulty}`,
    seed,
    difficulty,
    stage: 'plan',
    draws,
    draft: {
      concept: { ...START_CONCEPT },
      estimates: Object.fromEntries(PARTS.map(part => [part, null])) as Record<Part, null>,
      choices: {},
      reserve: { weeks: null, cost: null },
    },
    approved: null,
    log: [],
  } satisfies Playthrough);
}

const isWhole = (value: unknown, min: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min;

/** Keeps only the choices for risks the concept has (a new system brings another system risk). */
function keepKnown(concept: Concept, choices: Choices): Choices {
  const known = new Set(knownRisks(concept).map(cr => cr.risk.id));
  return Object.fromEntries(Object.entries(choices).filter(([id]) => known.has(id as Risk['id'])));
}

function withDraft(state: Playthrough, draft: DraftPlan): Playthrough {
  return deepFreeze({ ...state, draft });
}

/** Codes in `current` that no earlier log entry has listed as new. */
function firstTime(state: Playthrough, current: readonly WarningCode[]): WarningCode[] {
  const seen = new Set(state.log.flatMap(entry => entry.warnings));
  return current.filter(code => !seen.has(code));
}

function withEntry(state: Playthrough, changes: Partial<Playthrough>, entry: LogEntry): Playthrough {
  return deepFreeze({ ...state, ...changes, log: [...state.log, entry] });
}

/**
 * The only writer of a playthrough. An accepted command returns a new, deeply frozen state; a refused
 * one (out-of-range input, or any command after approval) returns `state` itself. Programmer errors
 * throw: an unknown system, part, risk, response or step, a risk the concept lacks, or an unoffered response.
 */
export function reduce(state: Playthrough, command: Command): Playthrough {
  if (state.approved !== null) return state;
  const { draft } = state;
  switch (command.type) {
    case 'setFloors': {
      if (!isWhole(command.floors, FLOORS.min) || command.floors > FLOORS.max) return state;
      const concept = { ...draft.concept, floors: command.floors };
      return withDraft(state, { ...draft, concept, choices: keepKnown(concept, draft.choices) });
    }
    case 'setSystem': {
      const concept = { ...draft.concept, system: command.system };
      checkConcept(concept);
      return withDraft(state, { ...draft, concept, choices: keepKnown(concept, draft.choices) });
    }
    case 'setDuration': {
      if (!PARTS.includes(command.part)) throw new Error(`Unknown part: ${command.part}`);
      if (command.weeks !== null && (!isWhole(command.weeks, 1) || command.weeks > MAX_WEEKS)) return state;
      return withDraft(state, { ...draft, estimates: { ...draft.estimates, [command.part]: command.weeks } });
    }
    case 'setResponse': {
      if (!risks.some(r => r.id === command.risk)) throw new Error(`Unknown risk: ${command.risk}`);
      if (!RESPONSES.includes(command.response)) throw new Error(`Unknown response: ${command.response}`);
      const conceptRisk = knownRisks(draft.concept).find(cr => cr.risk.id === command.risk);
      if (!conceptRisk) throw new Error(`${command.risk} is not a known risk of this concept`);
      const outcome = responseOutcomes(conceptRisk).find(o => o.response === command.response);
      if (!outcome?.offered) throw new Error(`${command.response} is not offered for ${command.risk}`);
      return withDraft(state, { ...draft, choices: { ...draft.choices, [command.risk]: command.response } });
    }
    case 'setReserveWeeks': {
      if (command.weeks !== null && (!isWhole(command.weeks, 0) || command.weeks > MAX_WEEKS)) return state;
      return withDraft(state, { ...draft, reserve: { ...draft.reserve, weeks: command.weeks } });
    }
    case 'setReserveCost': {
      const { cost } = command;
      if (cost !== null && (!isWhole(cost, 0) || cost % NOK_STEP !== 0 || cost > MAX_RESERVE_COST)) return state;
      return withDraft(state, { ...draft, reserve: { ...draft.reserve, cost: command.cost } });
    }
    case 'leaveStep': {
      if (!STEP_ORDER.includes(command.step)) throw new Error(`Unknown step: ${command.step}`);
      const { warnings } = derive(state);
      return withEntry(
        state,
        {},
        {
          at: command.at,
          kind: 'stepLeft',
          step: command.step,
          choice: draft,
          recommendation: null,
          warnings: firstTime(state, warnings),
        },
      );
    }
    case 'approvePlan': {
      const { plan, canApprove, warnings } = derive(state);
      if (!canApprove || plan === null) return state;
      return withEntry(
        state,
        { approved: plan },
        {
          at: command.at,
          kind: 'planApproved',
          choice: plan,
          recommendation: null,
          warnings: firstTime(state, warnings),
          openWarnings: [...warnings],
        },
      );
    }
    default: {
      const unknown: never = command;
      throw new Error(`Unknown command: ${JSON.stringify(unknown)}`);
    }
  }
}
