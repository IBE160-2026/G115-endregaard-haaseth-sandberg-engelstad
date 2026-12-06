import { describe, expect, it } from 'vitest';
import { suggest } from '../engine/adviser/suggest';
import { warn } from '../engine/adviser/warn';
import type { System } from '../engine/data/params';
import { type Playthrough, reduce, type Step, start } from '../engine/playthrough';
import { type AdviserText, ADVISER, forslagText, greetingText, varselText, vurderingText } from './adviser';

const NBSP = String.fromCharCode(0xa0);

function at(floors: number, system: System): Playthrough {
  const s = reduce(start({ seed: 115, difficulty: 'medium' }), { type: 'setFloors', at: 0, floors });
  return reduce(s, { type: 'setSystem', at: 0, system });
}

const forslag = (floors: number, step: Step) => forslagText(step, suggest(at(floors, 'cast'), step));

/** The house rules for every message: a basis line, no rule id, no exclamation mark, bands only. */
function expectHouseRules(t: AdviserText | null) {
  expect(t).not.toBeNull();
  const { text, basis } = t as AdviserText;
  expect(basis).toMatch(/^Grunnlag: .+\.$/);
  for (const s of [text, basis]) {
    expect(s).not.toMatch(/\b(R\d+|FR-\d+|S\d+|AD-\d+)\b/);
    expect(s).not.toContain('!');
    expect(s).not.toMatch(/\b(on|slightly|clearly|undefined|NaN)\b/);
  }
}

describe('adviser window texts (story 3.3)', () => {
  it('greets with the EXPERIENCE.md line', () => {
    expect(greetingText().text).toBe('Hei, jeg er Rådgiver. Jeg foreslår, advarer og svarer – men du bestemmer.');
    expect(ADVISER.header).toBe('Rådgiver');
    expectHouseRules(greetingText());
  });

  it('Konsept at 7 floors: steel and CLT are close, both work, about 1 MNOK', () => {
    const t = forslag(7, 'konsept');
    expectHouseRules(t);
    expect(t?.text).toBe(
      `Ved 7 etasjer er to bæresystemer nesten like: Stål og Massivtre (CLT). Forskjellen er rundt 1,0${NBSP}MNOK, så begge fungerer.`,
    );
  });

  it('Konsept at 8 floors says the suggestion is made at 7', () => {
    const t = forslag(8, 'konsept');
    expectHouseRules(t);
    expect(t?.text).toMatch(/^Du har valgt 8 etasjer, som tomta ikke tillater, så jeg regner med 7\. Ved 7 etasjer/);
  });

  it('Konsept, an option that is not close: one system is suggested', () => {
    const record = suggest(at(7, 'steel'), 'konsept')[0];
    const t = forslagText('konsept', [{ ...record, values: { ...record.values, close: false } }]);
    expectHouseRules(t);
    expect(t?.text).toBe(
      `Ved 7 etasjer foreslår jeg Stål. Det nest beste er Massivtre (CLT), med rundt 1,0${NBSP}MNOK i forskjell.`,
    );
  });

  it('Tidsplan lists the six reference durations', () => {
    const t = forslag(7, 'tidsplan');
    expectHouseRules(t);
    expect(t?.text).toBe(
      'Jeg foreslår disse varighetene: Prosjektering og tillatelse 12 uker, Grunnarbeid 13 uker, Råbygg 14 uker, Tett bygg 10 uker, Teknikk og innredning 10 uker og Overlevering 5 uker.',
    );
  });

  it('Risiko og reserve gives a response per known risk and the reserve', () => {
    const t = forslagText('risiko', suggest(at(7, 'steel'), 'risiko'));
    expectHouseRules(t);
    expect(t?.text).toBe(
      `Jeg foreslår disse tiltakene: Arkeologiske funn: aksepter; Forurenset grunn: reduser; Vind stopper kranløft: reduser; Streik hos utenlandsk leverandør: aksepter. Sett av en reserve på 9 uker og 3,435${NBSP}MNOK.`,
    );
  });

  it('Oppdrag and Legg frem have no Forslag', () => {
    expect(forslagText('oppdrag', [])).toBeNull();
    expect(forslagText('leggFrem', [])).toBeNull();
  });

  it('Varsel for 8 floors names the 28 m limit', () => {
    const [record] = warn(at(8, 'steel'));
    const t = varselText(record);
    expectHouseRules(t);
    expect(t?.text).toContain('32 m');
    expect(t?.text).toContain('maks 28 m');
  });

  it('Varsel for a footprint breach and for missed targets', () => {
    const base = { kind: 'warning' as const, ruleId: 'R4' as const };
    const footprint = varselText({ ...base, subject: 'footprint', values: { value: 2100, max: 2000 } });
    expectHouseRules(footprint);
    expect(footprint?.text).toContain(`2${NBSP}100 m²`);
    const cost = varselText({
      kind: 'warning',
      ruleId: 'FR-13',
      subject: 'cost',
      values: { plan: 180_200_000, target: 171_000_000, band: 'clearly' },
    });
    expectHouseRules(cost);
    expect(cost?.text).toBe(
      `Budsjettet er over målet: 180,2${NBSP}MNOK mot 171,0${NBSP}MNOK, Klart over. Du kan likevel legge frem planen.`,
    );
    const week = varselText({
      kind: 'warning',
      ruleId: 'FR-13',
      subject: 'week',
      values: { plan: 68, target: 67, band: 'slightly' },
    });
    expectHouseRules(week);
    expect(week?.text).toBe(
      'Ferdigstillelsen er etter målet: uke 68 mot uke 67, Litt over. Du kan likevel legge frem planen.',
    );
  });

  it('schedule and reserve warnings wait for part 2', () => {
    expect(
      varselText({ kind: 'warning', ruleId: 'R9', subject: 'envelope', values: { estimate: 7, reference: 10 } }),
    ).toBeNull();
    expect(
      varselText({ kind: 'warning', ruleId: 'FR-36', subject: 'reserve', values: { weeks: 0, cost: 0 } }),
    ).toBeNull();
  });

  it('Vurdering gives both bands and the open warnings, pointing to the approval', () => {
    const two = vurderingText('on', 'slightly', 2);
    expectHouseRules(two);
    expect(two.text).toBe(
      'Planen er På mål på budsjett og Litt over på ferdigstillelse. Du har 2 åpne varsler; de står i godkjenningen.',
    );
    expect(two.basis).toBe('Grunnlag: målene og båndene i simuleringsreglene.');
    expect(vurderingText('clearly', 'on', 1).text).toContain('Du har 1 åpent varsel; det står i godkjenningen.');
    expect(vurderingText('on', 'on', 0).text).toContain('Du har ingen åpne varsler.');
  });
});
