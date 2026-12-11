// Options for stage 2 events (simulation rules R20, R21, R32, FR-20, FR-33). Pure builders: a part's
// uncompressed work weeks and its work mode in, options with an Effect for `replay` out, plus the
// adviser records the rules name (AD-10: data, no text). The overrun's list is here; risk, change-request
// and opportunity options are story 4.4, and the AI's ranking is story 4.5.

import { type AdviserRecord, deepFreeze } from './adviser/record';
import type { Concept } from './concept';
import { eventRules, params, type Part } from './data/params';
import type { Draws } from './draws';
import type { GameEvent } from './events';
import { type Effect, type Policy, type ReplayPlan, replay, type WorkMode } from './replay';
import { type Choices, knownRisks, responseOutcomes } from './risks';
import { floorDiv, NOK_STEP, roundDiv, toWholeWeeks } from './units';

/** R20: the warning for heavy overtime, which breaks the 10 h per week cap. Hours are h×100 per week. */
export type CapWarning = AdviserRecord<'warning', 'R20'>;
/** R32: the record that explains the site capacity when the student asks for more workers than fit. */
export type CapacityRecord = AdviserRecord<'capacity', 'R32'>;

export type OptionId =
  | 'delay'
  | 'overtime'
  | 'heavyOvertime'
  | 'hire'
  | 'impact'
  | 'alternative'
  | 'now'
  | 'later'
  | 'take'
  | 'decline';

export interface Option {
  readonly id: OptionId;
  readonly effect: Effect;
  /** Hired workers, for the hire option. */
  readonly h?: number;
  /** R20: the cap warning that comes with heavy overtime. */
  readonly warning?: CapWarning;
}

/** A hire request the site cannot take (R32): no option, only the record. */
export interface Refused {
  readonly refused: CapacityRecord;
}

const PERCENT = 100;

function checkWork(W: number): void {
  if (!Number.isSafeInteger(W) || W < 1) throw new RangeError(`Work weeks must be a whole number ≥ 1, got ${W}`);
}

/** NOK rounded once to 1,000, from an exact amount × `divisor`. */
const thousands = (exact: number, divisor: number) => roundDiv(exact, divisor * NOK_STEP) * NOK_STEP;

/** R20: overtime hours per week (h×100): S31 for overtime, twice S31 for heavy overtime. */
const extraHours = (heavy: boolean) => (heavy ? eventRules.heavyOvertimeMultiple.value : 1) * params.S31.value;

/** R20: compressed work weeks with overtime, round(W × S26 ÷ (S26 + extra hours)). */
function overtimeWeeks(W: number, heavy: boolean): number {
  return roundDiv(W * params.S26.value, params.S26.value + extraHours(heavy));
}

/** R20: the premium for D overtime weeks, S27 × extra hours × S28 × S29 per week, rounded once. */
function overtimeCost(D: number, heavy: boolean): number {
  const exact = params.S27.value * extraHours(heavy) * params.S28.value * params.S29.value * D;
  return thousands(exact, PERCENT * PERCENT);
}

/**
 * `W` is always the part's uncompressed work weeks, its actual duration from `selectEvents` (not
 * `PartRun.work`, which overtime has already compressed): both levels and the premium paid are measured
 * from it.
 * R20: overtime on a part, or heavy overtime when the part already has overtime. Heavy overtime replaces
 * overtime: its effect's cost is the heavy premium less the overtime premium already paid, so the run's
 * total is D × 0.078. Null when the part is hired or already on heavy overtime (no combining, R20).
 */
export function overtimeOption(part: Part, W: number, mode: WorkMode | null): Option | null {
  checkWork(W);
  if (mode === 'hire' || mode === 'heavyOvertime') return null;
  if (mode === 'overtime') {
    const D = overtimeWeeks(W, true);
    const paid = overtimeCost(overtimeWeeks(W, false), false);
    const warning: CapWarning = {
      kind: 'warning',
      ruleId: 'R20',
      subject: part,
      values: { hours: extraHours(true), cap: params.S30.value.perWeek },
    };
    return deepFreeze({
      id: 'heavyOvertime',
      effect: { cost: overtimeCost(D, true) - paid, idle: 0, work: D, mode: 'heavyOvertime' },
      warning,
    });
  }
  const D = overtimeWeeks(W, false);
  return deepFreeze({ id: 'overtime', effect: { cost: overtimeCost(D, false), idle: 0, work: D, mode: 'overtime' } });
}

/** R32: the most workers the stepper allows, the largest S37 step with S27 + h ≤ S36. */
export function maxHire(): number {
  const room = params.S36.value - params.S27.value;
  return room - (room % params.S37.value);
}

/**
 * R21 and R32: hiring h workers on a part. D = round(W × S27 ÷ (S27 + h × S33 output)), and the extra cost
 * is the unproductive share of the hired hours, h × S26 × S28 × (100 − output) % per week, times D. An h
 * over the site capacity is refused with a capacity record. Null when the part has overtime (no
 * combining, R20) or already hired. An h that is not a step of S37 from S32's minimum is a programmer error.
 */
export function hireOption(part: Part, W: number, h: number, mode: WorkMode | null): Option | Refused | null {
  checkWork(W);
  const { min } = params.S32.value;
  const step = params.S37.value;
  if (!Number.isSafeInteger(h) || h < min || (h - min) % step !== 0) {
    throw new RangeError(`Hired workers must be ${min}, ${min + step}, … in steps of ${step}, got ${h}`);
  }
  const crew = params.S27.value;
  if (crew + h > params.S36.value) {
    return deepFreeze({
      refused: {
        kind: 'capacity',
        ruleId: 'R32',
        subject: part,
        values: { h, crew, capacity: params.S36.value },
      },
    });
  }
  // No combining with overtime (R20), and a part is hired once: a second hire would replace the first.
  if (mode !== null) return null;
  const output = params.S33.value.output;
  const D = roundDiv(W * crew * PERCENT, crew * PERCENT + h * output);
  const exact = h * params.S26.value * params.S28.value * (PERCENT - output) * D;
  const cost = thousands(exact, PERCENT * PERCENT);
  return deepFreeze({ id: 'hire', h, effect: { cost, idle: 0, work: D, mode: 'hire' } });
}

/** True when a hire result is a refusal (R32), not an option. */
export const isRefused = (result: Option | Refused | null): result is Refused => result !== null && 'refused' in result;

/**
 * FR-20: the estimate overrun's options, in the order the card lists them: take the delay, overtime (or
 * heavy overtime), then hiring at the student's h (default S32.start). An option that cannot combine
 * with the part's mode is left out. A refused h leaves hiring out; `hireOption` gives its record.
 */
export function overrunOptions(part: Part, W: number, mode: WorkMode | null, h = params.S32.value.start): Option[] {
  const options: Option[] = [{ id: 'delay', effect: { cost: 0, idle: 0 } }];
  const overtime = overtimeOption(part, W, mode);
  if (overtime) options.push(overtime);
  const hire = hireOption(part, W, h, mode);
  if (hire && !isRefused(hire)) options.push(hire);
  return deepFreeze(options);
}

/** The two effects an option can merge: the event's own impact, plus a work-mode option on the part. */
const combine = (impact: Effect, extra: Effect): Effect => ({
  ...extra,
  cost: impact.cost + extra.cost,
  idle: impact.idle + extra.idle,
});

/**
 * R22 with R11: the options of a known risk that fires, in order: take the impact of the stage 1
 * response (its delay as idle weeks, R19); the R10 alternative applied to the delay after the response,
 * at the response's cost plus the alternative's; overtime on the part (heavy if it already has overtime),
 * where the impact still applies and overtime wins back work weeks. Overtime is left out on a hired part.
 * `W` is the part's uncompressed work weeks (see overtimeOption).
 */
export function riskOptions(
  concept: Concept,
  choices: Choices,
  id: GameEvent['id'],
  part: Part,
  W: number,
  mode: WorkMode | null,
): Option[] {
  const conceptRisk = knownRisks(concept).find(r => r.risk.id === id);
  if (!conceptRisk) throw new RangeError(`${id} is not a known risk of this concept`);
  const response = choices[conceptRisk.risk.id] ?? 'accept';
  const outcome = responseOutcomes(conceptRisk).find(o => o.response === response);
  if (!outcome?.occurs) throw new RangeError(`${id} was avoided, so it cannot fire`);
  const impact: Effect = { cost: outcome.cost, idle: outcome.delay };
  const { alternative } = conceptRisk.risk;
  const altDelay = alternative.delay === 'zero' ? 0 : floorDiv(outcome.delay, eventRules.halvedDivisor.value);
  const options: Option[] = [
    { id: 'impact', effect: impact },
    { id: 'alternative', effect: { cost: outcome.cost + alternative.cost, idle: altDelay } },
  ];
  const overtime = overtimeOption(part, W, mode);
  if (overtime) options.push({ ...overtime, effect: combine(impact, overtime.effect) });
  return deepFreeze(options);
}

/** R23: the change request, approve now (S34.now, idle weeks at its part) or later (S34.later). */
export function changeRequestOptions(): Option[] {
  const { now, later } = params.S34.value;
  return deepFreeze([
    { id: 'now', effect: { cost: now.cost, idle: toWholeWeeks(now.delay) } },
    { id: 'later', effect: { cost: later.cost, idle: toWholeWeeks(later.delay) } },
  ]);
}

/** R33: take an opportunity (S39 for O1, S40 for O2: the saving and an idle week) or decline it. */
export function opportunityOptions(id: 'O1' | 'O2'): Option[] {
  const saving = (id === 'O1' ? params.S39 : params.S40).value;
  return deepFreeze([
    { id: 'take', effect: { cost: saving.cost, idle: toWholeWeeks(saving.delay) } },
    { id: 'decline', effect: { cost: 0, idle: 0 } },
  ]);
}

/** What `eventOptions` needs to know about the playthrough at the event. */
export interface EventContext {
  readonly concept: Concept;
  readonly choices: Choices;
  /** The part's uncompressed work weeks: `selectEvents(...).actual[part]`. */
  readonly W: number;
  /** The part's work mode so far (`modeAt`). */
  readonly mode: WorkMode | null;
  /** The student's hired workers on the stepper (default S32.start). */
  readonly h?: number;
}

/** FR-20: the 2–4 options of any event, in the order its card lists them. */
export function eventOptions(event: GameEvent, ctx: EventContext): Option[] {
  switch (event.id) {
    case 'E1':
      return overrunOptions(event.part, ctx.W, ctx.mode, ctx.h);
    case 'E8':
      return changeRequestOptions();
    case 'O1':
    case 'O2':
      return opportunityOptions(event.id);
    default:
      return riskOptions(ctx.concept, ctx.choices, event.id, event.part, ctx.W, ctx.mode);
  }
}

/** One option with what it means later: the forecast with no further events, full (R24) and visible (R34). */
export interface ForecastOption {
  readonly option: Option;
  readonly full: { readonly cost: number; readonly week: number };
  readonly visible: { readonly cost: number; readonly week: number };
  /** Each part's finish week in the visible forecast (R34), for the milestones' R31 state (R1 follow-up F8). */
  readonly visibleFinish: Readonly<Record<Part, number>>;
}

/**
 * R24 and R34 for the options of event `index`, from the student's state: the events before it as decided
 * in `decisions`, this one as each option, and no further events.
 */
export function forecastOptions(
  plan: ReplayPlan,
  draws: Draws,
  decisions: readonly Effect[],
  index: number,
  options: readonly Option[],
  visibleAt: number,
): ForecastOption[] {
  if (decisions.length < index) throw new RangeError(`Event ${index} needs the ${index} decisions before it`);
  return deepFreeze(
    options.map(option => {
      const policy: Policy = (_event, i) => (i < index ? decisions[i] : i === index ? option.effect : null);
      const full = replay(plan, draws, policy);
      const visible = replay(plan, draws, policy, { visibleAt });
      return {
        option,
        full: { cost: full.cost, week: full.week },
        visible: { cost: visible.cost, week: visible.week },
        visibleFinish: Object.fromEntries(
          Object.entries(visible.parts).map(([part, run]) => [part, run.finish]),
        ) as Record<Part, number>,
      };
    }),
  );
}
