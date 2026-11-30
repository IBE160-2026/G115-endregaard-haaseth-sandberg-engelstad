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
