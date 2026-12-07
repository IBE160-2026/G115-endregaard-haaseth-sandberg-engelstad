import { describe, expect, it } from 'vitest';
import { formatNokAsMnokFine, formatWeeks, formatWeeksTenths } from './format';
import {
  exposureText,
  missingRiskReason,
  optionText,
  RESPONSE_NAME,
  RISK,
  RISK_NAME,
  riskFacts,
  riskRows,
  riskWarningInfo,
} from './risk';

const NBSP = String.fromCharCode(0xa0);

describe('risk texts (story 2.8)', () => {
  it('names the six known risks and the four responses', () => {
    expect(Object.keys(RISK_NAME)).toEqual(['E4', 'E5', 'E2', 'E9', 'E3', 'E10']);
    expect(Object.values(RESPONSE_NAME)).toEqual(['Aksepter', 'Reduser', 'Overfør', 'Unngå']);
  });

  it('formats small and round MNOK amounts', () => {
    expect(formatNokAsMnokFine(63_000)).toBe(`0,063${NBSP}MNOK`);
    expect(formatNokAsMnokFine(4_500_000)).toBe(`4,5${NBSP}MNOK`);
    expect(formatNokAsMnokFine(0)).toBe(`0,0${NBSP}MNOK`);
    expect(formatWeeksTenths(8)).toBe('0,8 uker');
    expect(formatWeeks(1)).toBe('1 uke');
    expect(formatWeeks(4)).toBe('4 uker');
  });

  it('writes the facts and the options', () => {
    expect(riskFacts(25, 'Råbygg', 1, 200_000)).toBe(`25 % sjanse · Råbygg · 1 uke, 0,2${NBSP}MNOK`);
    expect(optionText({ response: 'accept', upfront: 0, occurs: true, delay: 1, cost: 200_000 })).toEqual({
      name: 'Aksepter',
      now: 'ingen kostnad nå',
      effect: `hvis den inntreffer: 1 uke, 0,2${NBSP}MNOK`,
    });
    expect(optionText({ response: 'avoid', upfront: 250_000, occurs: false, delay: 0, cost: 0 })).toEqual({
      name: 'Unngå',
      now: `0,25${NBSP}MNOK nå`,
      effect: 'risikoen fjernes',
    });
  });

  it('the intro names the site overhead a week of delay adds', () => {
    expect(RISK.intro(300_000)).toContain(`0,3${NBSP}MNOK i rigg og drift`);
  });

  it('counts what is missing', () => {
    expect(missingRiskReason(4, true, true)).toBe('Velg tiltak for 4 risikoer og fyll inn reserve.');
    expect(missingRiskReason(1, false, false)).toBe('Velg tiltak for 1 risiko til.');
    expect(missingRiskReason(2, false, true)).toBe('Velg tiltak for 2 risikoer og fyll inn reserve i MNOK.');
    expect(missingRiskReason(0, true, false)).toBe('Fyll inn reserve i uker.');
    expect(missingRiskReason(0, false, false)).toBe('');
  });

  it('shows exposure and the plan rows', () => {
    expect(exposureText(1_234_000, 8)).toBe(`1,234${NBSP}MNOK · 0,8 uker`);
    expect(exposureText(30_000, 1)).toBe(`0,03${NBSP}MNOK · 0,1 uker`);
    const rows = riskRows({
      expectedTotal: 1_234_000,
      delayTenths: 8,
      upfront: 100_000,
      planCost: null,
      planWeek: null,
    });
    expect(rows.map(r => r.value)).toEqual([`1,234${NBSP}MNOK`, '0,8 uker', `0,1${NBSP}MNOK`, '–', '–']);
    const done = riskRows({ expectedTotal: 0, delayTenths: 0, upfront: 0, planCost: 171_000_000, planWeek: 62 });
    expect(done.slice(3).map(r => r.value)).toEqual([`171,0${NBSP}MNOK`, 'uke 62']);
  });
});

describe('the FR-36 InfoBars (story 3.3 part 2)', () => {
  const reserve = (weeks: number, cost: number) =>
    riskWarningInfo({ kind: 'warning', ruleId: 'FR-36', subject: 'reserve', values: { weeks, cost } });

  it('a reserve with neither weeks nor money', () => {
    expect(reserve(0, 0)).toEqual({
      lead: 'Tom reserve.',
      text: `Reserven er 0 uker og 0,0${NBSP}MNOK; planen har ingenting å ta av hvis en risiko inntreffer.`,
    });
  });

  it('a reserve with money but no weeks', () => {
    expect(reserve(0, 2_000_000)).toEqual({
      lead: 'Ingen uker i reserven.',
      text: `Reserven er 0 uker og 2,0${NBSP}MNOK; planen har ingen uker å ta av hvis en risiko forsinker byggingen.`,
    });
  });

  it('a reserve with weeks but no money', () => {
    expect(reserve(3, 0)).toEqual({
      lead: 'Ingen penger i reserven.',
      text: `Reserven er 3 uker og 0,0${NBSP}MNOK; planen har ingenting å betale med hvis en risiko inntreffer.`,
    });
  });

  it('an overpaid response names the risk, the upfront and the expected cost', () => {
    const info = riskWarningInfo({
      kind: 'warning',
      ruleId: 'FR-36',
      subject: 'E2',
      values: { response: 'reduce', upfront: 600_000, expectedCost: 400_000 },
    });
    expect(info).toEqual({
      lead: 'Tiltaket koster mer enn den forventede kostnaden.',
      text: `Vind stopper kranløft: reduser koster 0,6${NBSP}MNOK nå; den forventede kostnaden av risikoen er 0,4${NBSP}MNOK.`,
    });
  });
});
