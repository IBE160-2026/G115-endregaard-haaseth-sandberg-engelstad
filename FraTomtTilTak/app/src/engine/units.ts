// Integer units and the only rounding helpers the engine uses (simulation rules §0, AD-3).
// Money is whole NOK, probabilities and shares are whole percent, durations are tenths of a week,
// hours are hundredths of an hour, area is whole m² and height whole m. Rules work on integers
// and round once, at their end, through these two functions, so 8.5 never becomes 8.4999….

function assertIntegers(a: number, b: number): void {
  // Safe integers only: above 2^53 floats lose whole units and the rounding would be silently wrong.
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b))
    throw new Error(`Expected safe integers, got ${a} and ${b}`);
  if (b === 0) throw new Error('Division by zero');
}

/** ⌊n ÷ d⌋ for n ≥ 0, d > 0, corrected where the float quotient rounds up to the next integer. */
function floorNonNegative(n: number, d: number): number {
  const q = Math.floor(n / d);
  return q * d > n ? q - 1 : q;
}

/** a ÷ b rounded to the nearest integer, half away from zero (8.5 → 9, 8.4 → 8, −8.5 → −9). */
export function roundDiv(a: number, b: number): number {
  assertIntegers(a, b);
  const sign = Math.sign(a) * Math.sign(b);
  const n = Math.abs(a);
  const d = Math.abs(b);
  const q = floorNonNegative(n, d);
  const result = 2 * (n - q * d) >= d ? q + 1 : q;
  return result === 0 ? 0 : sign * result;
}

/** ⌊a ÷ b⌋, the mathematical floor. Used where a rule rounds down, e.g. a halved risk delay (R11). */
export function floorDiv(a: number, b: number): number {
  assertIntegers(a, b);
  const n = Math.abs(a);
  const d = Math.abs(b);
  const q = floorNonNegative(n, d);
  // Same signs: the floor is q. Opposite signs: −q, one lower when there is a remainder.
  const result = Math.sign(a) * Math.sign(b) >= 0 ? q : q * d === n ? -q : -q - 1;
  return result === 0 ? 0 : result;
}

/** Tenths of a week in one week (rules §0: durations are tenths inside a rule). */
export const TENTHS_PER_WEEK = 10;

/** NOK in the smallest money step a rule outputs: 3 decimals of MNOK, i.e. 1,000 NOK (rules §0). */
export const NOK_STEP = 1_000;

/** A rule's duration output: tenths of a week rounded to whole weeks, half up (8.4 → 8, 10.5 → 11). */
export function toWholeWeeks(tenths: number): number {
  return roundDiv(tenths, TENTHS_PER_WEEK);
}

/** A rule's money output: whole NOK rounded to the nearest 1,000 NOK, half away from zero. */
export function toThousandNok(nok: number): number {
  return roundDiv(nok, NOK_STEP) * NOK_STEP;
}

/** NOK in one MNOK. */
export const NOK_PER_MNOK = 1_000_000;

/** ⌈a ÷ b⌉ for integers, e.g. a target rounded up to whole MNOK (R14) or a week limit (R29). */
export function ceilDiv(a: number, b: number): number {
  const result = -floorDiv(-a, b);
  return result === 0 ? 0 : result;
}
