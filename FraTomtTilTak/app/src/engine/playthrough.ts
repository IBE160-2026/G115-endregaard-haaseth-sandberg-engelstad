// The playthrough (AD-7/AD-8): immutable data, changed only by `reduce(state, command)`. Figures,
// warnings and bands are never stored here; `derive(state)` computes them. Wall-clock time enters
// only as `at` on a command and is written only to the decision log, so the same seed and the same
// commands give a deep-equal state (FR-30).

import { type Concept, checkConcept, minEstimate, PARTS, referenceDurations } from './concept';
import { type Part, params, RESPONSES, type Response, type Risk, risks, type System } from './data/params';
import { type WarningKey, warn, warningKey } from './adviser/warn';
import { derive } from './derive';
import { type Draws, drawAll } from './draws';
import { type Recommendation, recommend } from './adviser/recommend';
import { type GameEvent, selectEvents } from './events';
import { type CapWarning, eventOptions, maxHire, type OptionId } from './options';
import { type Effect, modeAt, replay, type WorkMode } from './replay';
import { type Choices, knownRisks, responseOutcomes } from './risks';
import type { Plan } from './targets';
import { NOK_STEP } from './units';

/** The difficulty ids, the keys of S35: easy, medium, hard. */
export type Difficulty = keyof typeof params.S35.value;

/** The stage 1 steps, in order. */
export type Step = 'oppdrag' | 'konsept' | 'tidsplan' | 'risiko' | 'leggFrem';
export const STEP_ORDER: readonly Step[] = Object.freeze(['oppdrag', 'konsept', 'tidsplan', 'risiko', 'leggFrem']);

/** 'plan' until "Start byggingen" (`startRun`), 'run' in stage 2, 'debrief' once the run is finished (`finishRun`). */
export type Stage = 'plan' | 'run' | 'debrief';

/**
 * A milestone (R31): the finish of one main part. `week` null means unedited: it follows the part's
 * planned finish, which `derive` computes. A typed week stays as typed.
 */
export interface Milestone {
  readonly part: Part;
  readonly week: number | null;
}

/** The plan the student is building in stage 1. `null` means not filled in yet. */
export interface DraftPlan {
  readonly concept: Concept;
  readonly estimates: Readonly<Record<Part, number | null>>;
  /** 2–3 milestones on different parts, in R6 order (R31). */
  readonly milestones: readonly Milestone[];
  readonly choices: Choices;
  readonly reserve: { readonly weeks: number | null; readonly cost: number | null };
}

/** The locked plan: the R8 plan plus the milestones with their weeks resolved at approval. */
export type ApprovedPlan = Plan & { readonly milestones: readonly { readonly part: Part; readonly week: number }[] };

export type LogEntry =
  | {
      readonly at: number;
      readonly kind: 'stepLeft';
      readonly step: Step;
      readonly choice: DraftPlan;
      readonly recommendation: null;
      /** Keys of the warn() records that fire for the first time in this playthrough. */
      readonly warnings: readonly WarningKey[];
    }
  | {
      readonly at: number;
      readonly kind: 'planApproved';
      readonly choice: ApprovedPlan;
      readonly recommendation: null;
      readonly warnings: readonly WarningKey[];
      /** The key of every warning open at approval, also those logged before (FR-13). */
      readonly openWarnings: readonly WarningKey[];
    }
  | {
      readonly at: number;
      /** The student pressed "Bruk forslaget" or "Bruk alle forslag" on Tidsplan (FR-9, R12). */
      readonly kind: 'suggestionFollowed';
      readonly step: 'tidsplan';
      /** The parts filled, in R6 order. */
      readonly parts: readonly Part[];
      /** The draft after the suggestion was applied. */
      readonly choice: DraftPlan;
      /** The R12 reference duration each filled part got. */
      readonly recommendation: { readonly ruleId: 'R12'; readonly weeks: Readonly<Partial<Record<Part, number>>> };
      readonly warnings: readonly WarningKey[];
    }
  | {
      readonly at: number;
      /** FR-33: the first time the hire stepper reached the site capacity (`maxHire()`, R32). Logged once. */
      readonly kind: 'capacityReached';
      /** The pending event's index in firing order. */
      readonly index: number;
      /** The part the event hit. */
      readonly part: Part;
      readonly recommendation: null;
      readonly warnings: readonly WarningKey[];
    };

/** Story 4.7: a stage 2 decision (AD-8). The only record of it: `decisionsOf` and the replay read it from here. */
export interface EventDecided {
  readonly at: number;
  readonly kind: 'eventDecided';
  /** The event's index in firing order. */
  readonly index: number;
  readonly event: GameEvent;
  readonly choice: { readonly option: OptionId; readonly h?: number; readonly effect: Effect };
  /** R25: what the AI recommended for this event, from the same state. */
  readonly recommendation: Recommendation;
  /** R20: the cap warning of heavy overtime, when that was chosen. */
  readonly warning: CapWarning | null;
  readonly warnings: readonly WarningKey[];
}

export interface Playthrough {
  readonly id: string;
  readonly seed: number;
  readonly difficulty: Difficulty;
  readonly stage: Stage;
  /** Drawn once at start from the seed (AD-2). */
  readonly draws: Draws;
  readonly draft: DraftPlan;
  readonly approved: ApprovedPlan | null;
  readonly log: readonly (LogEntry | EventDecided)[];
}

/** Commands: plain objects with a camelCase `type` and `at`, the wall-clock time in ms. */
export type Command =
  | { readonly type: 'setFloors'; readonly at: number; readonly floors: number }
  | { readonly type: 'setSystem'; readonly at: number; readonly system: System }
  | { readonly type: 'setDuration'; readonly at: number; readonly part: Part; readonly weeks: number | null }
  /** "Bruk forslaget" (one part) or "Bruk alle forslag" (all six): fills the R12 reference durations. */
  | { readonly type: 'useSuggestion'; readonly at: number; readonly parts: readonly Part[] }
  | { readonly type: 'addMilestone'; readonly at: number; readonly part: Part }
  | { readonly type: 'removeMilestone'; readonly at: number; readonly part: Part }
  | { readonly type: 'setMilestonePart'; readonly at: number; readonly from: Part; readonly to: Part }
  | { readonly type: 'setMilestoneWeek'; readonly at: number; readonly part: Part; readonly week: number | null }
  | { readonly type: 'setResponse'; readonly at: number; readonly risk: Risk['id']; readonly response: Response }
  | { readonly type: 'setReserveWeeks'; readonly at: number; readonly weeks: number | null }
  | { readonly type: 'setReserveCost'; readonly at: number; readonly cost: number | null }
  | { readonly type: 'leaveStep'; readonly at: number; readonly step: Step }
  | { readonly type: 'approvePlan'; readonly at: number }
  /** Story 4.6: "Start byggingen" after approval opens stage 2. */
  | { readonly type: 'startRun'; readonly at: number }
  /** Story 4.6: the playback reached the last week with every event decided; stage 3 opens. */
  | { readonly type: 'finishRun'; readonly at: number }
  /** Story 4.7: "Bekreft valg" on the event card; `h` is the hire stepper's workers. */
  | {
      readonly type: 'decideEvent';
      readonly at: number;
      readonly index: number;
      readonly option: OptionId;
      readonly h?: number;
    }
  /** FR-33: the hire stepper reached the site capacity for the pending event. */
  | { readonly type: 'reachCapacity'; readonly at: number; readonly index: number };

/** The floors a student can choose. */
const FLOORS = { min: 3, max: 8 } as const;

/** Upper bounds on typed input, far above any sane plan, so no rule overflows safe integers. */
const MAX_WEEKS = 999;

/**
 * Typed text as a week count the commands accept: whole weeks `min`–999 (1 for durations and
 * milestones, 0 for the reserve), null for an empty field, or undefined for anything else. The
 * fields share it, so the UI and `reduce` agree.
 */
export function parseWeeks(text: string, min: 0 | 1 = 1): number | null | undefined {
  const raw = text.trim();
  if (raw === '') return null;
  if (!/^\d+$/.test(raw)) return undefined;
  const weeks = Number(raw);
  return weeks >= min && weeks <= MAX_WEEKS ? weeks : undefined;
}

const MAX_RESERVE_COST = 1_000_000_000;

/**
 * Typed MNOK as the NOK `setReserveCost` accepts: up to 3 decimals with a comma or a point ("4,5" is
 * 4 500 000), 0 allowed, null for an empty field, undefined for anything else or above the maximum.
 */
export function parseMnok(text: string): number | null | undefined {
  // Only the ends are trimmed: a space inside ("1 5") is a typo, not 15 MNOK.
  const raw = text.trim();
  if (raw === '') return null;
  const match = /^(\d*)(?:[.,](\d{1,3}))?$/.exec(raw);
  if (!match || (match[1] === '' && match[2] === undefined)) return undefined;
  const nok = Number(match[1]) * 1_000_000 + Number((match[2] ?? '').padEnd(3, '0')) * NOK_STEP;
  return nok <= MAX_RESERVE_COST ? nok : undefined;
}

/**
 * The decided effect of each event of the approved plan, in firing order, or null while undecided (AD-8:
 * decisions exist only in the log). Story 4.7 logs them; until then every event is undecided. Empty
 * before approval.
 */
export function decisionsOf(state: Playthrough): readonly (Effect | null)[] {
  if (!state.approved) return [];
  const decided = new Map(
    state.log.flatMap(e => (e.kind === 'eventDecided' ? [[e.index, e.choice.effect] as const] : [])),
  );
  return selectEvents(state.approved, state.draws).events.map((_e, i) => decided.get(i) ?? null);
}

/** The event the run waits at in stage 2, with what its options need (story 4.7). */
export interface PendingEvent {
  readonly index: number;
  readonly event: GameEvent;
  /** The week it fires: the start of its part in the run so far. */
  readonly week: number;
  /** The part's uncompressed work weeks (`selectEvents` actual). */
  readonly W: number;
  readonly mode: WorkMode | null;
  /** The part's work and idle weeks with the decisions before this event (not this one). */
  readonly part: { readonly work: number; readonly idle: number };
  /** The effects of the events before it. */
  readonly decisions: readonly Effect[];
}

/** The first undecided event in stage 2, or null (not running, or every event decided). */
export function pendingEvent(state: Playthrough): PendingEvent | null {
  const plan = state.approved;
  if (!plan || state.stage !== 'run') return null;
  const all = decisionsOf(state);
  const index = all.indexOf(null);
  if (index < 0) return null;
  const { actual, events } = selectEvents(plan, state.draws);
  const run = replay(plan, state.draws, (_e, i) => all[i] ?? null);
  const event = events[index];
  return {
    index,
    event,
    week: run.events[index].week,
    W: actual[event.part],
    mode: modeAt(run, event.part),
    part: { work: run.parts[event.part].work, idle: run.parts[event.part].idle },
    decisions: all.slice(0, index) as Effect[],
  };
}

/** A stepper value `decideEvent` takes: S32's minimum up to `maxHire()` in steps of S37. */
const validHire = (h: number) =>
  Number.isSafeInteger(h) &&
  h >= params.S32.value.min &&
  h <= maxHire() &&
  (h - params.S32.value.min) % params.S37.value === 0;

/** Story 4.7: `decideEvent`, accepted only for the pending event and an option it offers. */
function decide(state: Playthrough, command: Extract<Command, { type: 'decideEvent' }>): Playthrough {
  const pending = pendingEvent(state);
  const plan = state.approved;
  if (!pending || !plan || command.index !== pending.index) return state;
  if (command.h !== undefined && !validHire(command.h)) return state;
  const ctx = { concept: plan.concept, choices: plan.choices, W: pending.W, mode: pending.mode };
  const option = eventOptions(pending.event, { ...ctx, h: command.h }).find(o => o.id === command.option);
  if (!option) return state;
  // R25 ranks the options at the default h (revision 11), from the same state as the student.
  const { record } = recommend(
    plan,
    state.draws,
    state.difficulty,
    pending.decisions,
    pending.index,
    eventOptions(pending.event, ctx),
    pending.week,
  );
  const entry: EventDecided = {
    at: command.at,
    kind: 'eventDecided',
    index: pending.index,
    event: pending.event,
    choice: { option: option.id, ...(option.h === undefined ? {} : { h: option.h }), effect: option.effect },
    recommendation: record,
    warning: option.warning ?? null,
    warnings: [],
  };
  return deepFreeze({ ...state, log: [...state.log, entry] });
}

/** FR-33: `reachCapacity`, logged only for the pending event and only the first time in the playthrough. */
function reachCapacity(state: Playthrough, command: Extract<Command, { type: 'reachCapacity' }>): Playthrough {
  const pending = pendingEvent(state);
  const plan = state.approved;
  if (!pending || !plan || command.index !== pending.index) return state;
  if (state.log.some(e => e.kind === 'capacityReached')) return state;
  // Only an event that offers hiring has a stepper to reach the capacity with.
  const ctx = { concept: plan.concept, choices: plan.choices, W: pending.W, mode: pending.mode };
  if (!eventOptions(pending.event, ctx).some(o => o.id === 'hire')) return state;
  const entry: LogEntry = {
    at: command.at,
    kind: 'capacityReached',
    index: pending.index,
    part: pending.event.part,
    recommendation: null,
    warnings: [],
  };
  return deepFreeze({ ...state, log: [...state.log, entry] });
}

/** A new draft: a neutral middle concept, nothing estimated, chosen or reserved. */
const START_CONCEPT: Concept = { floors: 5, system: 'cast' };

/** R31: how many milestones a plan keeps, and the two it starts with (Råbygg ferdig, Tett bygg). */
export const MILESTONE_LIMITS = { min: 2, max: 3 } as const;
const START_MILESTONES: readonly Part[] = ['frame', 'envelope'];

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
      milestones: START_MILESTONES.map(part => ({ part, week: null })),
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

/** Milestones in R6 order, so the same set always has the same order. */
const inPartOrder = (milestones: readonly Milestone[]) =>
  [...milestones].sort((a, b) => PARTS.indexOf(a.part) - PARTS.indexOf(b.part));

function checkPart(part: Part): void {
  if (!PARTS.includes(part)) throw new Error(`Unknown part: ${part}`);
}

function withDraft(state: Playthrough, draft: DraftPlan): Playthrough {
  return deepFreeze({ ...state, draft });
}

/** The keys of every open warning (`warn()`, story 3.3 part 2), in warn() order. */
const openKeys = (state: Playthrough): WarningKey[] => warn(state).map(warningKey);

/** Keys in `current` that no earlier log entry has listed as new. */
function firstTime(state: Playthrough, current: readonly WarningKey[]): WarningKey[] {
  const seen = new Set<string>(state.log.flatMap(entry => entry.warnings));
  return current.filter(key => !seen.has(key));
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
  // Stage moves (story 4.6) come after approval and log nothing.
  if (command.type === 'startRun') {
    return state.approved && state.stage === 'plan' ? deepFreeze({ ...state, stage: 'run' }) : state;
  }
  if (command.type === 'finishRun') {
    return state.stage === 'run' && decisionsOf(state).every(d => d !== null)
      ? deepFreeze({ ...state, stage: 'debrief' })
      : state;
  }
  if (command.type === 'decideEvent') return decide(state, command);
  if (command.type === 'reachCapacity') return reachCapacity(state, command);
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
      checkPart(command.part);
      if (command.weeks !== null && (!isWhole(command.weeks, minEstimate(command.part)) || command.weeks > MAX_WEEKS))
        return state;
      return withDraft(state, { ...draft, estimates: { ...draft.estimates, [command.part]: command.weeks } });
    }
    case 'useSuggestion': {
      for (const part of command.parts) checkPart(part);
      // R6 order, each part once; the weeks are the ones suggest(state, 'tidsplan') names. A part that
      // already holds its reference changes nothing and is left out; with none left, nothing is logged.
      const reference = referenceDurations(draft.concept);
      const parts = PARTS.filter(part => command.parts.includes(part) && draft.estimates[part] !== reference[part]);
      if (parts.length === 0) return state;
      const weeks = Object.fromEntries(parts.map(part => [part, reference[part]])) as Partial<Record<Part, number>>;
      const choice: DraftPlan = { ...draft, estimates: { ...draft.estimates, ...weeks } };
      return withEntry(
        state,
        { draft: choice },
        {
          at: command.at,
          kind: 'suggestionFollowed',
          step: 'tidsplan',
          parts,
          choice,
          recommendation: { ruleId: 'R12', weeks },
          warnings: [],
        },
      );
    }
    case 'addMilestone': {
      checkPart(command.part);
      const { milestones } = draft;
      if (milestones.length >= MILESTONE_LIMITS.max || milestones.some(m => m.part === command.part)) return state;
      return withDraft(state, {
        ...draft,
        milestones: inPartOrder([...milestones, { part: command.part, week: null }]),
      });
    }
    case 'removeMilestone': {
      checkPart(command.part);
      const { milestones } = draft;
      if (milestones.length <= MILESTONE_LIMITS.min || !milestones.some(m => m.part === command.part)) return state;
      return withDraft(state, { ...draft, milestones: milestones.filter(m => m.part !== command.part) });
    }
    case 'setMilestonePart': {
      checkPart(command.from);
      checkPart(command.to);
      const { milestones } = draft;
      if (!milestones.some(m => m.part === command.from) || milestones.some(m => m.part === command.to)) return state;
      // A new part has another planned finish, so its week follows the plan again.
      const moved = milestones.map(m => (m.part === command.from ? { part: command.to, week: null } : m));
      return withDraft(state, { ...draft, milestones: inPartOrder(moved) });
    }
    case 'setMilestoneWeek': {
      checkPart(command.part);
      const { week } = command;
      if (week !== null && (!isWhole(week, 1) || week > MAX_WEEKS)) return state;
      if (!draft.milestones.some(m => m.part === command.part)) return state;
      const milestones = draft.milestones.map(m => (m.part === command.part ? { part: m.part, week } : m));
      return withDraft(state, { ...draft, milestones });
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
      const warnings = openKeys(state);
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
      const { plan, canApprove, milestones } = derive(state);
      if (!canApprove || plan === null) return state;
      const warnings = openKeys(state);
      // A complete plan has every estimate, so every milestone week resolves.
      const approved: ApprovedPlan = {
        ...plan,
        milestones: milestones.map(m => ({ part: m.part, week: m.week as number })),
      };
      return withEntry(
        state,
        { approved },
        {
          at: command.at,
          kind: 'planApproved',
          choice: approved,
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
