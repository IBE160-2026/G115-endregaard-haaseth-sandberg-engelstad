// Options for stage 2 events (simulation rules R20, R21, R32, FR-20, FR-33). Pure builders: a part's
// uncompressed work weeks and its work mode in, options with an Effect for `replay` out, plus the
// adviser records the rules name (AD-10: data, no text). The overrun's list is here; risk, change-request
// and opportunity options are story 4.4, and the AI's ranking is story 4.5.

import { type AdviserRecord, deepFreeze } from './adviser/record';
import { eventRules, params, type Part } from './data/params';
import type { Effect, WorkMode } from './replay';
import { NOK_STEP, roundDiv } from './units';

/** R20: the warning for heavy overtime, which breaks the 10 h per week cap. Hours are h×100 per week. */
export type CapWarning = AdviserRecord<'warning', 'R20'>;
/** R32: the record that explains the site capacity when the student asks for more workers than fit. */
export type CapacityRecord = AdviserRecord<'capacity', 'R32'>;

export type OptionId = 'delay' | 'overtime' | 'heavyOvertime' | 'hire';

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
