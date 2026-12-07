// The run of stage 2 as one pure fold over the six main parts (AD-6, AD-9; simulation rules R13, R19,
// R24, R34). The full forecast, the visible forecast, playback and every later what-if are this replay
// with another policy or view, so they cannot drift apart. Options and their effects are built
// elsewhere (stories 4.3, 4.4); here an effect is plain data.

import { deepFreeze } from './adviser/record';
import { baseCost, type Durations, PARTS } from './concept';
import type { Part } from './data/params';
import type { Draws } from './draws';
import { type GameEvent, selectEvents } from './events';
import type { Plan } from './targets';

/**
 * What a decided event does, in whole NOK and whole weeks (R19). `idle` adds idle weeks to the event's
 * part. `work` replaces the part's work weeks (overtime, hiring); if several effects at one part set it,
 * the last one counts.
 */
export interface Effect {
  readonly cost: number;
  readonly idle: number;
  readonly work?: number;
  /** The work mode the effect puts the part in (R20, R21), so later options know what may combine. */
  readonly mode?: WorkMode;
}

/** A part's work mode in stage 2 (R20, R21). Overtime and hiring never combine on one part. */
export type WorkMode = 'overtime' | 'heavyOvertime' | 'hire';

/** The decision for each event, by index in firing order: an effect, or null while undecided. */
export type Policy = (event: GameEvent, index: number) => Effect | null;

/** What the replay reads from the approved plan; `durations` are the student's estimates. */
export type ReplayPlan = Pick<Plan, 'concept' | 'durations' | 'choices' | 'reserve' | 'upfront' | 'costExclReserve'>;

export interface PartRun {
  readonly start: number;
  readonly work: number;
  readonly idle: number;
  readonly finish: number;
}

export interface Run {
  readonly parts: Readonly<Record<Part, PartRun>>;
  /** Every event in firing order with its effect (null while undecided) and the week it fires. */
  readonly events: readonly { readonly event: GameEvent; readonly effect: Effect | null; readonly week: number }[];
  /** Final (or forecast) cost in NOK, upfront response costs included. */
  readonly cost: number;
  /** The week the handover finishes. */
  readonly week: number;
}

function checkWeeks(what: string, weeks: number): void {
  if (!Number.isSafeInteger(weeks) || weeks < 0) throw new RangeError(`${what} must be whole weeks ≥ 0, got ${weeks}`);
}

function checkEffect(effect: Effect, index: number): void {
  checkWeeks(`The idle weeks of event ${index}`, effect.idle);
  if (effect.work !== undefined) checkWeeks(`The work weeks of event ${index}`, effect.work);
  if (!Number.isSafeInteger(effect.cost)) throw new RangeError(`The cost of event ${index} must be whole NOK`);
}

/**
 * R24 and R34: folds over the parts in order. Each part starts when the previous one finishes; its decided
 * events apply at its start. Without `visibleAt` it is the full forecast (actual durations). With
 * `visibleAt: w`, a part that has not started by week w counts at the student's estimate (R34).
 */
export function replay(
  plan: ReplayPlan,
  draws: Draws,
  policy: Policy,
  { visibleAt }: { readonly visibleAt?: number } = {},
): Run {
  if (visibleAt !== undefined) checkWeeks('visibleAt', visibleAt);
  const { actual, events } = selectEvents(plan, draws);
  const decided = events.map((event, index) => {
    const given = policy(event, index);
    if (given) checkEffect(given, index);
    // A copy, so freezing the run never freezes the caller's objects.
    const effect: Effect | null = given ? { ...given } : null;
    return { event, effect };
  });

  const parts = {} as Record<Part, PartRun>;
  const fired: Run['events'][number][] = [];
  let week = 0;
  let eventCost = 0;
  for (const part of PARTS) {
    const start = week;
    const started = visibleAt === undefined || start <= visibleAt;
    let work = started ? actual[part] : plan.durations[part];
    let idle = 0;
    for (const { event, effect } of decided) {
      if (event.part !== part) continue;
      fired.push({ event, effect, week: start });
      if (!effect) continue;
      idle += effect.idle;
      if (effect.work !== undefined) work = effect.work;
      eventCost += effect.cost;
    }
    week = start + work + idle;
    parts[part] = { start, work, idle, finish: week };
  }

  const durations = Object.fromEntries(PARTS.map(p => [p, parts[p].finish - parts[p].start])) as Durations;
  const construction = PARTS.slice(1).reduce((sum, p) => sum + durations[p], 0);
  const cost = baseCost(plan.concept, construction) + plan.upfront + eventCost;
  return deepFreeze({ parts, events: fired, cost, week });
}

/** The work mode a run leaves a part in: the last decided effect at it that sets one, or null. */
export function modeAt(run: Run, part: Part): WorkMode | null {
  let mode: WorkMode | null = null;
  for (const { event, effect } of run.events) if (event.part === part && effect?.mode) mode = effect.mode;
  return mode;
}

export interface Timeline {
  /** The cursor after clamping. */
  readonly week: number;
  /** Whole weeks done of each part, and its duration. */
  readonly parts: Readonly<Record<Part, { readonly done: number; readonly of: number }>>;
  /** The index of the undecided event the cursor waits at, or null. */
  readonly waitingFor: number | null;
}

/**
 * Playback (AD-6): the cursor moves over a run. It stops at the start week of the first undecided event,
 * and never passes the run's last week.
 */
export function timelineAt(run: Run, week: number): Timeline {
  checkWeeks('The cursor', week);
  const waitingFor = run.events.findIndex(e => e.effect === null);
  const stop = waitingFor < 0 ? run.week : run.events[waitingFor].week;
  const at = Math.min(week, stop);
  const parts = Object.fromEntries(
    PARTS.map(p => {
      const { start, finish } = run.parts[p];
      return [p, { done: Math.min(finish, Math.max(start, at)) - start, of: finish - start }];
    }),
  ) as Timeline['parts'];
  return deepFreeze({ week: at, parts, waitingFor: waitingFor < 0 ? null : waitingFor });
}

export interface ReserveUse {
  /** NOK of the cost reserve used. */
  readonly cost: number;
  /** Weeks of the time reserve used. */
  readonly weeks: number;
  /** Either overrun is larger than its reserve. */
  readonly ranOut: boolean;
}

/**
 * R13: how much of the reserve a result uses, against the plan without its reserve. During stage 2 the
 * result is the visible forecast (the card); "ran out" for R28 and the debrief is judged on the final
 * result (revision 10).
 */
export function reserveUse(plan: ReplayPlan, result: { readonly cost: number; readonly week: number }): ReserveUse {
  const overCost = Math.max(0, result.cost - plan.costExclReserve);
  const overWeeks = Math.max(0, result.week - PARTS.reduce((sum, p) => sum + plan.durations[p], 0));
  return Object.freeze({
    cost: Math.min(plan.reserve.cost, overCost),
    weeks: Math.min(plan.reserve.weeks, overWeeks),
    ranOut: overCost > plan.reserve.cost || overWeeks > plan.reserve.weeks,
  });
}
