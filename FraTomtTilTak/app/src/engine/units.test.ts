import { describe, expect, it } from 'vitest';
import { ceilDiv, floorDiv, NOK_PER_MNOK, roundDiv, toThousandNok, toWholeWeeks } from './units';

describe('§0 roundDiv: half away from zero', () => {
  it('§0 8.5 → 9 (half up)', () => expect(roundDiv(85, 10)).toBe(9));
  it('§0 8.4 → 8 (below half)', () => expect(roundDiv(84, 10)).toBe(8));
  it('§0 547.62 → 548 (area in whole m²)', () => expect(roundDiv(54762, 100)).toBe(548));
  it('§0 −8.5 → −9 (negative half, as on a calculator)', () => expect(roundDiv(-85, 10)).toBe(-9));
  it('§0 −8.4 → −8', () => expect(roundDiv(-84, 10)).toBe(-8));
  it('§0 a negative divisor gives the same magnitude', () => expect(roundDiv(85, -10)).toBe(-9));
  it('§0 exact division and zero', () => {
    expect(roundDiv(120, 10)).toBe(12);
    expect(Object.is(roundDiv(-4, 10), 0)).toBe(true);
  });
  it('§0 money stays whole NOK: 146,250 × 13 ÷ 1 is exact', () => expect(roundDiv(146_250 * 13, 1)).toBe(1_901_250));
});

describe('§0 floorDiv: rounds down', () => {
  it('floorDiv for a halved delay: 5 weeks gives 2 weeks (25 tenths ÷ 10, as R11 rounds)', () =>
    expect(floorDiv(25, 10)).toBe(2));
  it('§0 floor of an exact quotient', () => expect(floorDiv(40, 10)).toBe(4));
  it('§0 floor goes toward −∞', () => expect(floorDiv(-25, 10)).toBe(-3));
});

describe('§0 programmer errors throw', () => {
  it('§0 division by zero', () => {
    expect(() => roundDiv(1, 0)).toThrow();
    expect(() => floorDiv(1, 0)).toThrow();
  });
  it('§0 non-integer arguments', () => {
    expect(() => roundDiv(1.5, 2)).toThrow();
    expect(() => floorDiv(3, 0.5)).toThrow();
  });
  it('§0 integers beyond 2^53 lose whole units, so they throw', () => {
    expect(() => roundDiv(2 ** 60, 3)).toThrow();
    expect(() => floorDiv(2 ** 60, 3)).toThrow();
  });
});

describe('§0 exact near the top of the safe range', () => {
  const max = Number.MAX_SAFE_INTEGER; // 2^53 − 1, odd
  it('§0 the float quotient (2^53 − 1) ÷ 2 rounds up to 2^52; the floor is still 2^52 − 1', () => {
    expect(floorDiv(max, 2)).toBe(2 ** 52 - 1);
    expect(floorDiv(-max, 2)).toBe(-(2 ** 52));
  });
  it('§0 and roundDiv rounds that half away from zero', () => {
    expect(roundDiv(max, 2)).toBe(2 ** 52);
    expect(roundDiv(-max, 2)).toBe(-(2 ** 52));
  });
});

describe('§0 rule outputs: whole weeks and thousands of NOK', () => {
  it('§0 tenths to whole weeks, half up', () => {
    expect(toWholeWeeks(84)).toBe(8);
    expect(toWholeWeeks(105)).toBe(11);
    expect(toWholeWeeks(130)).toBe(13);
  });
  it('§0 NOK to the nearest 1,000, half away from zero', () => {
    expect(toThousandNok(1_901_250)).toBe(1_901_000);
    expect(toThousandNok(87_500)).toBe(88_000);
    expect(toThousandNok(-87_500)).toBe(-88_000);
    expect(toThousandNok(68_034_000)).toBe(68_034_000);
  });
});

describe('§0 ceilDiv rounds up', () => {
  it('§0 70.35 → 71 and 170.229 MNOK → 171', () => {
    expect(ceilDiv(7035, 100)).toBe(71);
    expect(ceilDiv(170_229_000, NOK_PER_MNOK)).toBe(171);
    expect(ceilDiv(171_000_000, NOK_PER_MNOK)).toBe(171);
    expect(ceilDiv(-5, 2)).toBe(-2);
  });
});
