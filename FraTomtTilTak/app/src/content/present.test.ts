import { describe, expect, it } from 'vitest';
import { APPROVAL, PRESENT, warningText } from './present';

const NBSP = String.fromCharCode(0xa0);
const figures = {
  height: 32,
  maxHeight: 28,
  footprint: 2100,
  maxFootprint: 2000,
  planCost: 180_200_000,
  targetCost: 171_000_000,
  planWeek: 72,
  targetWeek: 67,
};

describe('Legg frem texts (story 2.9)', () => {
  it('has the dialog texts EXPERIENCE.md gives', () => {
    expect(APPROVAL.lock).toBe('Planen låses som utgangspunkt for byggingen.');
    expect([APPROVAL.confirm, APPROVAL.back]).toEqual(['Godkjenn planen', 'Gå tilbake']);
  });

  it('writes each open warning with its figures', () => {
    expect(warningText('heightLimit', figures)).toBe('Over høydegrensen: 32 m, tomta tillater maks 28 m.');
    expect(warningText('costTarget', figures)).toBe(`Budsjettet er over målet: 180,2${NBSP}MNOK mot 171,0${NBSP}MNOK.`);
    expect(warningText('weekTarget', figures)).toBe('Ferdigstillelsen er etter målet: uke 72 mot uke 67.');
    expect(warningText('footprintLimit', figures)).toContain(`2${NBSP}100 m²`);
  });

  it('writes the summary values', () => {
    expect(PRESENT.conceptValue(5, 'Plasstøpt betong')).toBe('5 etasjer · Plasstøpt betong');
    expect(PRESENT.reserveValue(2, 4_500_000)).toBe(`2 uker og 4,5${NBSP}MNOK`);
    expect(PRESENT.milestoneValue('Tett bygg', 43)).toBe('Tett bygg, uke 43');
  });
});
