import { describe, expect, it } from 'vitest';
import type { Warning } from '../engine/adviser/warn';
import { APPROVAL, PRESENT, UNREALISTIC, warningText } from './present';

const NBSP = String.fromCharCode(0xa0);
const record = (ruleId: Warning['ruleId'], subject: string, values: Warning['values']): Warning => ({
  kind: 'warning',
  ruleId,
  subject,
  values,
});

describe('Legg frem texts (story 2.9)', () => {
  it('has the dialog texts EXPERIENCE.md gives', () => {
    expect(APPROVAL.lock).toBe('Planen låses som utgangspunkt for byggingen.');
    expect([APPROVAL.confirm, APPROVAL.back]).toEqual(['Godkjenn planen', 'Gå tilbake']);
  });

  it('playtest 2026-12-11: the budget warning gives both amounts with the same decimals', () => {
    const line = (plan: number) =>
      warningText(record('FR-13', 'cost', { plan, target: 171_000_000, band: 'slightly' }));
    expect(line(172_714_000)).toBe(`Budsjettet er over målet: 172,7${NBSP}MNOK mot 171,0${NBSP}MNOK.`);
    // Just over the target: 1 decimal would read as equal, so both get 3.
    expect(line(171_040_000)).toBe(`Budsjettet er over målet: 171,040${NBSP}MNOK mot 171,000${NBSP}MNOK.`);
  });

  it('writes each open warning from its warn() record, with its figures and no rule id', () => {
    const lines = [
      warningText(record('R4', 'height', { value: 32, max: 28 })),
      warningText(record('R4', 'footprint', { value: 2100, max: 2000 })),
      warningText(record('R9', 'frame', { estimate: 3, reference: 8, source: 'elvebredden' })),
      warningText(record('FR-36', 'reserve', { weeks: 0, cost: 0 })),
      warningText(record('FR-36', 'reserve', { weeks: 0, cost: 4_500_000 })),
      warningText(record('FR-36', 'reserve', { weeks: 3, cost: 0 })),
      warningText(record('FR-36', 'E2', { response: 'reduce', upfront: 600_000, expectedCost: 400_000 })),
      warningText(record('FR-13', 'cost', { plan: 180_200_000, target: 171_000_000, band: 'clearly' })),
      warningText(record('FR-13', 'week', { plan: 72, target: 67, band: 'slightly' })),
    ];
    expect(lines).toEqual([
      'Over høydegrensen: 32 m, tomta tillater maks 28 m.',
      `Over grensen for bebygd areal: 2${NBSP}100 m², tomta tillater maks 2${NBSP}000 m².`,
      'Råbygg er langt fra referansen: 3 uker mot 8 uker (Elvebredden, Byggeindustrien 2025).',
      `Reserven er tom: 0 uker og 0,0${NBSP}MNOK.`,
      `Reserven har ingen uker: 0 uker og 4,5${NBSP}MNOK.`,
      `Reserven har ingen penger: 3 uker og 0,0${NBSP}MNOK.`,
      `Vind stopper kranløft: reduser koster 0,6${NBSP}MNOK nå, mer enn risikoens forventede kostnad på 0,4${NBSP}MNOK.`,
      `Budsjettet er over målet: 180,2${NBSP}MNOK mot 171,0${NBSP}MNOK.`,
      'Ferdigstillelsen er etter målet: uke 72 mot uke 67.',
    ]);
    for (const line of lines) expect(line).not.toMatch(/\b(R\d+|FR-\d+|E\d+|reduce|undefined|NaN)\b/);
  });

  it('says plainly when the schedule as a whole is too far below the references (R1 F1)', () => {
    expect(`${UNREALISTIC.lead} ${UNREALISTIC.text(6, 58)}`).toBe(
      'Tidsplanen holder neppe. Anslagene dine gir 6 uker til sammen, referanseverdiene gir 58 uker.',
    );
    expect(UNREALISTIC.text(1, 6)).toBe('Anslagene dine gir 1 uke til sammen, referanseverdiene gir 6 uker.');
    for (const line of [UNREALISTIC.lead, UNREALISTIC.text(1, 6)])
      expect(line).not.toMatch(/!|urealistisk|\b(R\d+|FR-\d+|S\d+|undefined|NaN)\b/);
  });

  it('writes the summary values', () => {
    expect(PRESENT.conceptValue(5, 'Plasstøpt betong')).toBe('5 etasjer · Plasstøpt betong');
    expect(PRESENT.reserveValue(2, 4_500_000)).toBe(`2 uker og 4,5${NBSP}MNOK`);
    expect(PRESENT.milestoneValue('Tett bygg', 43)).toBe('Tett bygg, uke 43');
  });
});
