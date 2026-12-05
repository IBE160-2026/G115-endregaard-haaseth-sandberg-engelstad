import { describe, expect, it } from 'vitest';
import { formatDelta, formatMnok, formatNokAsMnok, formatWeek } from './format';

// nb-NO uses a non-breaking space as thousands separator and U+2212 as minus sign.
const norm = (s: string) => s.replace(/ | /g, ' ').replace('−', '-');

describe('formatMnok', () => {
  it('shows 2 decimals with a decimal comma', () => {
    expect(formatMnok(283.1)).toBe('283,10');
    expect(formatMnok(0)).toBe('0,00');
  });

  it('rounds half up despite floating-point noise', () => {
    expect(formatMnok(282.515)).toBe('282,52');
    expect(formatMnok(282.51499999999993)).toBe('282,52');
  });

  it('groups thousands', () => {
    expect(norm(formatMnok(24700))).toBe('24 700,00');
  });

  it('signs deltas', () => {
    expect(formatDelta(2.16)).toBe('+2,16');
    expect(norm(formatDelta(-0.585))).toBe('-0,59');
    expect(formatDelta(0)).toBe('0,00');
  });
});

describe('formatNokAsMnok', () => {
  it('turns whole NOK into MNOK with 1 decimal and a non-breaking space before MNOK', () => {
    expect(formatNokAsMnok(170_229_000)).toBe('170,2\u00a0MNOK');
    expect(formatNokAsMnok(171_000_000)).toBe('171,0\u00a0MNOK');
    expect(formatNokAsMnok(0)).toBe('0,0\u00a0MNOK');
  });

  it('rounds half away from zero', () => {
    expect(formatNokAsMnok(170_250_000)).toBe('170,3\u00a0MNOK');
    expect(formatNokAsMnok(170_249_999)).toBe('170,2\u00a0MNOK');
  });

  it('groups thousands', () => {
    expect(norm(formatNokAsMnok(24_700_000_000))).toBe('24 700,0 MNOK');
  });
});

describe('formatWeek', () => {
  it('writes "uke" before the number', () => {
    expect(formatWeek(67)).toBe('uke 67');
  });
});
