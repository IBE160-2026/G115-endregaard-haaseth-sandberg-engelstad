// Decision impact in the debrief (simulation rules R30, R13, R26, FR-38, S43): one row per decision of the
// playthrough with its cost and week impact, ranked. Stage 1 choices and stage 2 events are measured against
// the result: each is a `replay` with that one decision swapped (AD-9), stage 1 for the reference plan's
// choice, stage 2 for the AI's recommendation in the student's playthrough. Estimates are measured against
// the plan, by what they hid. Data only (AD-10): the debrief (story 5.4) words it.

import { deepFreeze } from '../adviser/record';
import { recommend } from '../adviser/recommend';
import { baseCost, type Concept, constructionWeeks, PARTS, planCost } from '../concept';
import { fixed, type Part, params, type Response, type System } from '../data/params';
import type { Draws } from '../draws';
import { selectEvents } from '../events';
import { eventOptions, type OptionId } from '../options';
import type { Difficulty } from '../playthrough';
import { type Effect, modeAt, type ReplayPlan, type Run, replay } from '../replay';
import { type Choices, exposure, knownRisks, type Reserve, responseOutcomes, suggestedResponses } from '../risks';
import { suggestedPlan } from '../targets';
import { TENTHS_PER_WEEK } from '../units';
import { resolveChoice, type StudentChoice, studentSteps } from './trust';

/** R30's decisions, in the order ties fall back to. */
export type ImpactKind = 'floors' | 'system' | 'estimate' | 'response' | 'reserve' | 'event';

/** A side of a decision: floors or weeks (a number), a system, response or option id, or a reserve. */
export type ImpactValue = number | System | Response | OptionId | Reserve;

export interface ImpactRow {
  readonly kind: ImpactKind;
  /** `floors`, `system`, `reserve`, the part (estimate), the risk id (response) or the event id. */
  readonly subject: string;
  /** The part the decision belongs to (estimate, the risk's part, the event's part), or null. */
  readonly part: Part | null;
  /** Event rows only: the event's index in the student's firing order. */
  readonly index?: number;
  /** The student's choice: floors, system, estimate, response, reserve or option. */
  readonly student: ImpactValue;
  /** What it is measured against: the reference plan's choice, the actual duration, or the AI's option. */
  readonly compared: ImpactValue;
  /** NOK: the swapped result minus the student's (estimates: what the plan hid). */
  readonly cost: number;
  /** Weeks, the same way. */
  readonly weeks: number;
  /** "Liten betydning" (S43): under the cost limit and under the week limit. */
  readonly small: boolean;
  /** 1 for the largest absolute cost impact. */
  readonly rank: number;
  /** Among the top three the debrief shows. */
  readonly top: boolean;
}

/** The debrief shows the top three (R30). */
const SHOWN = 3;

type Result = Pick<Run, 'cost' | 'week'>;

/** A stage 1 plan with its concept or responses swapped, keeping the student's estimates and reserve (R8). */
function rebuild(plan: ReplayPlan, concept: Concept, choices: Choices): ReplayPlan {
  const upfront = exposure(concept, choices).upfront;
  return {
    concept,
    durations: plan.durations,
    choices,
    reserve: plan.reserve,
    upfront,
    costExclReserve: planCost(baseCost(concept, constructionWeeks(plan.durations)), upfront, 0),
  };
}

/**
 * The student's responses carried to another concept: kept for each known risk where still offered, and
 * the R12 suggestion for a risk the student had no (offered) response to.
 */
export function carryChoices(concept: Concept, choices: Choices): Choices {
  const suggested = suggestedResponses(concept);
  return Object.fromEntries(
    knownRisks(concept).map(cr => {
      const own = choices[cr.risk.id];
      const offered = own !== undefined && responseOutcomes(cr).some(o => o.response === own && o.offered);
      return [cr.risk.id, offered ? own : suggested[cr.risk.id]];
    }),
  );
}

/**
 * The final result of a swapped stage 1 plan (AD-9). Its events may differ from the student's: an event
 * that still occurs (same id and part) keeps the student's choice, re-resolved by option in the swapped
 * state as `studentSteps` does; a new event takes the AI's recommendation (R25, as in `aiPath`).
 */
function keptResult(
  plan: ReplayPlan,
  swapped: ReplayPlan,
  draws: Draws,
  difficulty: Difficulty,
  choices: readonly StudentChoice[],
): Result {
  const student = selectEvents(plan, draws).events;
  const { actual, events } = selectEvents(swapped, draws);
  const effects: Effect[] = [];
  events.forEach((event, index) => {
    const run = replay(swapped, draws, (_e, i) => effects[i] ?? null);
    const ctx = {
      concept: swapped.concept,
      choices: swapped.choices,
      W: actual[event.part],
      mode: modeAt(run, event.part),
    };
    const at = student.findIndex(e => e.id === event.id && e.part === event.part);
    if (at < 0) {
      const aiOptions = eventOptions(event, ctx);
      const { record } = recommend(swapped, draws, difficulty, effects, index, aiOptions, run.events[index].week);
      effects.push(aiOptions[record.values.index as number].effect);
      return;
    }
    const { options, chosen } = resolveChoice(event, ctx, choices[at], true);
    effects.push((chosen ?? options[0]).effect);
  });
  const { cost, week } = replay(swapped, draws, (_e, i) => effects[i]);
  return { cost, week };
}

/** A row before ranking, with its place in R30's decision order. */
type Draft = Omit<ImpactRow, 'small' | 'rank' | 'top'>;

/** S43: small only when the cost is under 3 weeks of site overhead and the weeks under 3. */
export function isSmall({ cost, weeks }: { readonly cost: number; readonly weeks: number }): boolean {
  const { overheadWeeks, delay } = params.S43.value;
  return Math.abs(cost) < overheadWeeks * params.S14.value && Math.abs(weeks) * TENTHS_PER_WEEK < delay;
}

/** R6 order, decisions without a part first. */
const partOrder = (part: Part | null) => (part === null ? -1 : PARTS.indexOf(part));

/**
 * R30: every decision of a playthrough with its impact, ranked by absolute cost (ties: the earlier part,
 * then the earlier decision). `choices` are the student's stage 2 choices in event order, as for `trust`.
 */
export function impact(
  plan: ReplayPlan,
  draws: Draws,
  difficulty: Difficulty,
  choices: readonly StudentChoice[],
): readonly ImpactRow[] {
  const { steps, effects } = studentSteps(plan, draws, choices);
  const final = replay(plan, draws, (_e, i) => effects[i]);
  const against = (swapped: Result) => ({ cost: swapped.cost - final.cost, weeks: swapped.week - final.week });
  const stage1 = (swapped: ReplayPlan) => against(keptResult(plan, swapped, draws, difficulty, choices));
  const zero = { cost: 0, weeks: 0 };

  const reference = fixed.referenceConcept.value;
  const r12 = suggestedPlan(plan.concept);
  const { actual } = selectEvents(plan, draws);
  const rows: Draft[] = [];

  const floors = { ...plan.concept, floors: reference.floors };
  rows.push({
    kind: 'floors',
    subject: 'floors',
    part: null,
    student: plan.concept.floors,
    compared: reference.floors,
    ...(floors.floors === plan.concept.floors
      ? zero
      : stage1(rebuild(plan, floors, carryChoices(floors, plan.choices)))),
  });

  const system = { ...plan.concept, system: reference.system };
  rows.push({
    kind: 'system',
    subject: 'system',
    part: null,
    student: plan.concept.system,
    compared: reference.system,
    ...(system.system === plan.concept.system
      ? zero
      : stage1(rebuild(plan, system, carryChoices(system, plan.choices)))),
  });

  // R30: what each estimate hid from the plan; the permit has no site overhead.
  for (const part of PARTS) {
    const weeks = actual[part] - plan.durations[part];
    rows.push({
      kind: 'estimate',
      subject: part,
      part,
      student: plan.durations[part],
      compared: actual[part],
      cost: part === 'permit' ? 0 : params.S14.value * weeks,
      weeks,
    });
  }

  for (const { risk } of knownRisks(plan.concept)) {
    const own = plan.choices[risk.id] ?? 'accept';
    const suggested = r12.choices[risk.id] ?? 'accept';
    rows.push({
      kind: 'response',
      subject: risk.id,
      part: risk.part,
      student: own,
      compared: suggested,
      ...(own === suggested ? zero : stage1(rebuild(plan, plan.concept, { ...plan.choices, [risk.id]: suggested }))),
    });
  }

  // R13: unused reserve is not spent, so the swap goes through the replay like any other.
  rows.push({
    kind: 'reserve',
    subject: 'reserve',
    part: null,
    student: { ...plan.reserve },
    compared: { ...r12.reserve },
    ...(plan.reserve.weeks === r12.reserve.weeks && plan.reserve.cost === r12.reserve.cost
      ? zero
      : stage1({ ...plan, reserve: r12.reserve })),
  });

  // Stage 2: the AI's recommendation in the student's state (hiring at 12), later choices kept (R27's swap).
  for (const { event, index, before, visibleAt, chosen, aiOptions } of steps) {
    const { record } = recommend(plan, draws, difficulty, before, index, aiOptions, visibleAt);
    const ai = aiOptions[record.values.index as number];
    const swapped = studentSteps(plan, draws, choices, { index, option: ai }).effects;
    rows.push({
      kind: 'event',
      subject: event.id,
      index,
      part: event.part,
      student: chosen.id,
      compared: ai.id,
      ...against(replay(plan, draws, (_e, i) => swapped[i])),
    });
  }

  const order = rows.map((row, sequence) => ({ row, sequence }));
  order.sort(
    (a, b) =>
      Math.abs(b.row.cost) - Math.abs(a.row.cost) ||
      partOrder(a.row.part) - partOrder(b.row.part) ||
      a.sequence - b.sequence,
  );
  return deepFreeze(
    order.map(({ row }, i): ImpactRow => ({ ...row, small: isSmall(row), rank: i + 1, top: i < SHOWN })),
  );
}
