// AI trust in the debrief (simulation rules R27, R12, R25, FR-28): how many of the AI's recommendations
// the student followed and how many were right. Stage 1 counts the duration suggestions (R12, the R6
// reference), stage 2 the event recommendations (R25) in the student's own playthrough. Every "right"
// in stage 2 is a `replay` with one decision swapped (R24). Data only (AD-10): the debrief (5.6) words it.

import { deepFreeze } from '../adviser/record';
import { recommend } from '../adviser/recommend';
import { PARTS, referenceDurations } from '../concept';
import { params } from '../data/params';
import type { Draws } from '../draws';
import { type GameEvent, selectEvents } from '../events';
import { type EventContext, eventOptions, type Option, type OptionId } from '../options';
import type { Difficulty } from '../playthrough';
import { type Effect, modeAt, type ReplayPlan, replay } from '../replay';

/** The student's stage 2 choice at one event: the option, and for hiring the stepper's `h`. */
export interface StudentChoice {
  readonly option: OptionId;
  readonly h?: number;
}

/** One event of the student's playthrough, as the student saw it. */
export interface StudentStep {
  readonly event: GameEvent;
  readonly index: number;
  /** The student's effects at the events before this one. */
  readonly before: readonly Effect[];
  /** The week the event fires in the student's run (R34's `visibleAt`). */
  readonly visibleAt: number;
  /** The options the card listed, hiring at the student's `h` (R21). */
  readonly options: readonly Option[];
  /** The option the student chose, from `options`. */
  readonly chosen: Option;
  /** The same options without `h` (hiring at 12), as the AI ranks them (R25). */
  readonly aiOptions: readonly Option[];
}

/** Overtime and heavy overtime are one choice: which one an event offers depends on the part's mode (R20). */
export const OVERTIME: readonly OptionId[] = ['overtime', 'heavyOvertime'];

/**
 * One student choice resolved in a state: the options as the AI ranks them (hiring at 12), the options the
 * card listed (hiring at the student's `h`), and the option with the choice's id. With `fallback`, a choice
 * the state no longer offers becomes the other overtime option, or else the event's first option.
 */
export function resolveChoice(
  event: GameEvent,
  ctx: EventContext,
  choice: StudentChoice,
  fallback: boolean,
): { readonly aiOptions: Option[]; readonly options: Option[]; readonly chosen: Option | undefined } {
  const aiOptions = eventOptions(event, ctx);
  const options =
    choice.option === 'hire' && choice.h !== undefined ? eventOptions(event, { ...ctx, h: choice.h }) : aiOptions;
  let chosen = options.find(o => o.id === choice.option);
  if (fallback && !chosen) {
    const same = OVERTIME.includes(choice.option) ? options.find(o => OVERTIME.includes(o.id)) : undefined;
    chosen = same ?? options[0];
  }
  return { aiOptions, options, chosen };
}

/** An earlier decision replaced by another option, for R27's "right" swap. */
export interface Swap {
  readonly index: number;
  readonly option: Option;
}

/**
 * The student's playthrough event by event: each choice resolved to its option in the student's state
 * (`eventOptions` with the part's mode so far; `h` only for hiring). One choice per event, each an option
 * the event offers, or it throws (programmer error).
 *
 * With `swap`, the decision at `swap.index` is replaced, and every later choice is re-resolved by its
 * option in the swapped state (R27 keeps the student's decisions, not their effects). Overtime and heavy
 * overtime count as the same choice; a choice the swapped state no longer offers (overtime on a hired
 * part) falls back to the event's first option, taking the delay or the impact.
 */
export function studentSteps(
  plan: ReplayPlan,
  draws: Draws,
  choices: readonly StudentChoice[],
  swap?: Swap,
): { readonly steps: readonly StudentStep[]; readonly effects: readonly Effect[] } {
  const { actual, events } = selectEvents(plan, draws);
  if (choices.length !== events.length) {
    throw new RangeError(`One choice per event is needed (${events.length}), got ${choices.length}`);
  }
  const effects: Effect[] = [];
  const steps = events.map((event, index): StudentStep => {
    const run = replay(plan, draws, (_e, i) => effects[i] ?? null);
    const ctx = { concept: plan.concept, choices: plan.choices, W: actual[event.part], mode: modeAt(run, event.part) };
    const choice = choices[index];
    const resolved = resolveChoice(event, ctx, choice, swap !== undefined && index > swap.index);
    const { aiOptions, options } = resolved;
    const chosen = swap && index === swap.index ? swap.option : resolved.chosen;
    if (!chosen) throw new RangeError(`${event.id} does not offer ${choice.option}`);
    const step: StudentStep = {
      event,
      index,
      before: [...effects],
      visibleAt: run.events[index].week,
      options,
      chosen,
      aiOptions,
    };
    effects.push(chosen.effect);
    return step;
  });
  return deepFreeze({ steps, effects });
}

/** One recommendation: a stage 1 duration suggestion (subject: the part) or a stage 2 one (the event id). */
export interface TrustRecord {
  readonly stage: 1 | 2;
  readonly subject: string;
  readonly followed: boolean;
  readonly right: boolean;
}

export interface Trust {
  readonly recommendations: number;
  readonly followed: number;
  readonly right: number;
  readonly rightNotFollowed: number;
  /** Stage 1 in R6's part order, then stage 2 in event order. */
  readonly records: readonly TrustRecord[];
}

/** S25 is a whole percent. */
const PERCENT = 100;

/** R27 stage 1: one suggestion per main part, the R6 reference; right when within S25 % of the actual. */
function stage1(plan: ReplayPlan, draws: Draws): TrustRecord[] {
  const { actual } = selectEvents(plan, draws);
  const suggested = referenceDurations(plan.concept);
  return PARTS.map(part => {
    const s = suggested[part];
    return {
      stage: 1,
      subject: part,
      followed: plan.durations[part] === s,
      right: Math.abs(actual[part] - s) * PERCENT <= params.S25.value * s,
    };
  });
}

/**
 * R27 stage 2: at each event, the AI's recommendation from the student's state (R25, its reliability draw
 * for the difficulty). Followed when the student chose the same option (any hire follows a hire). Right
 * when the student's playthrough with only this decision swapped for the AI's option (hiring at 12) ends
 * at a cost equal to or lower than the student's.
 */
function stage2(plan: ReplayPlan, draws: Draws, difficulty: Difficulty, choices: readonly StudentChoice[]) {
  const { steps, effects } = studentSteps(plan, draws, choices);
  const final = replay(plan, draws, (_e, i) => effects[i]).cost;
  return steps.map(({ event, index, before, visibleAt, chosen, aiOptions }): TrustRecord => {
    const { record } = recommend(plan, draws, difficulty, before, index, aiOptions, visibleAt);
    const ai = aiOptions[record.values.index as number];
    const swappedEffects = studentSteps(plan, draws, choices, { index, option: ai }).effects;
    const swapped = replay(plan, draws, (_e, i) => swappedEffects[i]).cost;
    return { stage: 2, subject: event.id, followed: chosen.id === ai.id, right: swapped <= final };
  });
}

/** R27: the trust count of a playthrough. `choices` are the student's stage 2 choices in event order. */
export function trust(
  plan: ReplayPlan,
  draws: Draws,
  difficulty: Difficulty,
  choices: readonly StudentChoice[],
): Trust {
  const records = [...stage1(plan, draws), ...stage2(plan, draws, difficulty, choices)];
  const count = (test: (r: TrustRecord) => boolean) => records.filter(test).length;
  return deepFreeze({
    recommendations: records.length,
    followed: count(r => r.followed),
    right: count(r => r.right),
    rightNotFollowed: count(r => r.right && !r.followed),
    records,
  });
}
