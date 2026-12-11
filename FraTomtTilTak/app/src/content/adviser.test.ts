import { describe, expect, it } from 'vitest';
import { suggest } from '../engine/adviser/suggest';
import { type Warning, warn } from '../engine/adviser/warn';
import type { Part, System } from '../engine/data/params';
import { references } from '../engine/data/references';
import { type Playthrough, reduce, type Step, start } from '../engine/playthrough';
import { formatNokAsMnokFine } from './format';
import {
  type AdviserText,
  ADVISER,
  ASK,
  forslagText,
  greetingText,
  MESSAGE_LABEL,
  modelBasis,
  PREPARED_CAPTION,
  PREPARED_LABEL,
  steerText,
  varselText,
  vurderingText,
} from './adviser';
import { STEPS } from './frame';

const NBSP = String.fromCharCode(0xa0);

function at(floors: number, system: System): Playthrough {
  const s = reduce(start({ seed: 115, difficulty: 'medium' }), { type: 'setFloors', at: 0, floors });
  return reduce(s, { type: 'setSystem', at: 0, system });
}

/** The concept most texts are worded for: 7 floors in steel. */
const STEEL_7 = { floors: 7, system: 'steel' } as const;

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

  it('Tidsplan lists the six reference durations and says why (story 3.10)', () => {
    const t = forslag(7, 'tidsplan');
    expectHouseRules(t);
    expect(t?.text).toBe(
      'Jeg foreslår disse varighetene: Prosjektering og tillatelse 12 uker, Grunnarbeid 13 uker, Råbygg 14 uker, Tett bygg 10 uker, Teknikk og innredning 10 uker og Overlevering 5 uker. ' +
        'Prosjektering og tillatelse tar 12 uker: det er kommunens lovfestede frist for å behandle en søknad om rammetillatelse (plan- og bygningsloven § 21-7). ' +
        'Råbygg tar 7 etasjer × 2,0 uker = 14 uker: plasstøpte betongrammer tar typisk om lag dobbelt så lang tid som massivtre (TU 2015); tallet er et anslag. ' +
        'Grunnarbeid 13 uker (25 %), tett bygg 10 uker (20 %), teknikk og innredning 10 uker (20 %) og overlevering 5 uker (10 %) er andeler av en referansebyggetid på 52 uker. ' +
        'Fordelingen er fra ett prosjekt, Elvebredden i Kongsvinger, så den er et anslag.',
    );
  });

  it('names the rate and its source in the frame reason: Elvebredden, Valle Wood for CLT, TU 2015 for cast (story 3.10, B1)', () => {
    const frame = (system: System) => {
      const records = suggest(at(5, system), 'tidsplan');
      return forslagText('tidsplan', records)?.text ?? '';
    };
    expect(frame('steel')).toContain('5 etasjer × 1,2 uker = 6 uker: Elvebredden i Kongsvinger, stål og hulldekker');
    expect(frame('precast')).toContain('× 1,5 uker = 8 uker: Elvebredden i Kongsvinger');
    expect(frame('cast')).toContain('(TU 2015)');
    expect(frame('clt')).toContain('Valle Wood i Oslo');
    for (const s of ['cast', 'precast', 'steel', 'clt'] as const) expect(frame(s)).toMatch(/anslag/);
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
    const t = varselText(record, { floors: 8, system: 'steel' });
    expectHouseRules(t);
    expect(t?.text).toContain('32 m');
    expect(t?.text).toContain('maks 28 m');
  });

  it('Varsel for a footprint breach and for missed targets', () => {
    const base = { kind: 'warning' as const, ruleId: 'R4' as const };
    const footprint = varselText({ ...base, subject: 'footprint', values: { value: 2100, max: 2000 } }, STEEL_7);
    expectHouseRules(footprint);
    expect(footprint?.text).toContain(`2${NBSP}100 m²`);
    const cost = varselText(
      {
        kind: 'warning',
        ruleId: 'FR-13',
        subject: 'cost',
        values: { plan: 180_200_000, target: 171_000_000, band: 'clearly' },
      },
      STEEL_7,
    );
    expectHouseRules(cost);
    expect(cost?.text).toBe(
      `Budsjettet er over målet: 180,2${NBSP}MNOK mot 171,0${NBSP}MNOK, Klart over. Du kan likevel legge frem planen.`,
    );
    const week = varselText(
      {
        kind: 'warning',
        ruleId: 'FR-13',
        subject: 'week',
        values: { plan: 68, target: 67, band: 'slightly' },
      },
      STEEL_7,
    );
    expectHouseRules(week);
    expect(week?.text).toBe(
      'Ferdigstillelsen er etter målet: uke 68 mot uke 67, Litt over. Du kan likevel legge frem planen.',
    );
  });

  it('Varsel for an estimate far from its reference states the estimate, the reference and its source', () => {
    const s = reduce(at(7, 'steel'), { type: 'setDuration', at: 0, part: 'frame', weeks: 3 });
    const [record] = warn(s);
    expect(record).toMatchObject({ ruleId: 'R9', subject: 'frame' });
    const t = varselText(record, STEEL_7);
    expectHouseRules(t);
    expect(t.text).toBe(
      `Råbygg er langt fra referansen: du har 3 uker, referansen er 8 uker. Referansen er 7 etasjer × 1,2 uker, et anslag. Til sammenligning brukte Elvebredden i Kongsvinger, stål og hulldekker, om lag 3 uker per etasje på om lag 1${NBSP}400 m² (rapportert, Byggeindustrien 2025); dine etasjer er på 329 m². Sjekk estimatet; du kan likevel gå videre.`,
    );
    expect(t.basis).toBe('Grunnlag: referansevarighetene for kontorbygg i simuleringsreglene.');
  });

  it('Varsel for a zero reserve states the reserve and which half is 0', () => {
    const reserveVarsel = (weeks: number, cost: number) => {
      let s = reduce(at(7, 'steel'), { type: 'setReserveWeeks', at: 0, weeks });
      s = reduce(s, { type: 'setReserveCost', at: 0, cost });
      const [record] = warn(s);
      expect(record).toMatchObject({ ruleId: 'FR-36', subject: 'reserve' });
      const t = varselText(record, STEEL_7);
      expectHouseRules(t);
      return t.text;
    };
    expect(reserveVarsel(0, 0)).toBe(
      `Reserven er 0 uker og 0,0${NBSP}MNOK. Uten reserve i tid og penger har planen ingenting å ta av hvis en risiko inntreffer. Du kan likevel gå videre.`,
    );
    expect(reserveVarsel(0, 2_000_000)).toBe(
      `Reserven er 0 uker og 2,0${NBSP}MNOK. Uten reserve i tid har planen ingen uker å ta av hvis en risiko forsinker byggingen. Du kan likevel gå videre.`,
    );
    expect(reserveVarsel(3, 0)).toBe(
      `Reserven er 3 uker og 0,0${NBSP}MNOK. Uten reserve i penger har planen ingenting å betale med hvis en risiko inntreffer. Du kan likevel gå videre.`,
    );
  });

  it('Varsel for overpaying names the upfront and the expected cost', () => {
    const s = reduce(at(3, 'cast'), { type: 'setResponse', at: 0, risk: 'E2', response: 'reduce' });
    const record = warn(s).find(r => r.ruleId === 'FR-36');
    expect(record).toBeDefined();
    const t = varselText(record as Warning, { floors: 3, system: 'cast' });
    expectHouseRules(t);
    const v = (record as Warning).values;
    expect(t.text).toContain('Vind stopper kranløft: reduser koster ');
    expect(t.text).toContain(formatNokAsMnokFine(Number(v.upfront)));
    expect(t.text).toContain(formatNokAsMnokFine(Number(v.expectedCost)));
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

describe('free text texts (story 3.6)', () => {
  it('the field, Send and the header caption', () => {
    expect(ASK.send).toBe('Send');
    expect(ASK.label.length).toBeGreaterThan(0);
    expect(ADVISER.status).toBe('Forberedte svar');
    expect(PREPARED_LABEL).toBe(`${MESSAGE_LABEL.svar} · ${PREPARED_CAPTION}`);
    expect(PREPARED_CAPTION).toBe('Forberedt svar');
  });

  it.each(Object.keys(STEPS) as Step[])('%s: the off-topic steer names the step and asks about it', step => {
    const t = steerText(step);
    expectHouseRules(t);
    expect(t.text).toMatch(/^Det kan jeg ikke svare på her\. I dette steget, /);
    expect(t.text).toContain(STEPS[step]);
    expect(t.text).toMatch(/ – vil du vite [^?]+\?/);
    expect(t.text).not.toMatch(/\d/);
  });
});

describe('live adviser texts (story 3.9)', () => {
  it('the typing line is calm, first person and has no exclamation mark', () => {
    expect(ADVISER.typing).toBe('Rådgiver skriver …');
    expect(ADVISER.typing).not.toContain('!');
  });

  it("modelBasis words the model's basis as one Grunnlag line ending in one full stop", () => {
    expect(modelBasis('Råbygg, referanse')).toBe('Grunnlag: Råbygg, referanse.');
    expect(modelBasis(' Råbygg, referanse. ')).toBe('Grunnlag: Råbygg, referanse.');
    expect(modelBasis('målene!')).toBe('Grunnlag: målene.');
    expect(modelBasis(' ')).toBe('Grunnlag: de godkjente tallene for dette steget.');
  });
});

describe('B1: the R9 Varsel cites its source', () => {
  /** The Varsel for one estimate on a 7-floor concept, checked against the house rules. */
  function r9Varsel(system: System, part: Part, weeks: number): string {
    const s = reduce(at(7, system), { type: 'setDuration', at: 0, part, weeks });
    const record = warn(s).find(r => r.ruleId === 'R9' && r.subject === part);
    expect(record, `${system} ${part} ${weeks}`).toBeDefined();
    const t = varselText(record as Warning, { floors: 7, system });
    expectHouseRules(t);
    return t.text;
  }

  it('steel frame 5 against 8: Elvebredden, 3 weeks per ~1,400 m² floor, reported, Byggeindustrien 2025, beside 329 m²', () => {
    expect(r9Varsel('steel', 'frame', 5)).toBe(
      `Råbygg er langt fra referansen: du har 5 uker, referansen er 8 uker. Referansen er 7 etasjer × 1,2 uker, et anslag. Til sammenligning brukte Elvebredden i Kongsvinger, stål og hulldekker, om lag 3 uker per etasje på om lag 1${NBSP}400 m² (rapportert, Byggeindustrien 2025); dine etasjer er på 329 m². Sjekk estimatet; du kan likevel gå videre.`,
    );
  });

  it('precast frame: the same as steel, Elvebredden', () => {
    expect(r9Varsel('precast', 'frame', 1)).toContain(
      `Til sammenligning brukte Elvebredden i Kongsvinger, stål og hulldekker, om lag 3 uker per etasje på om lag 1${NBSP}400 m² (rapportert, Byggeindustrien 2025); dine etasjer er på 329 m².`,
    );
  });

  it('CLT frame: Valle Wood planned 2.5 weeks per ~960 m² floor and took longer (TU 2018)', () => {
    expect(r9Varsel('clt', 'frame', 1)).toContain(
      'Til sammenligning planla Valle Wood i Oslo, massivtre, om lag 2,5 uker per etasje på om lag 960 m² og brukte lenger tid (planlagt, TU 2018); dine etasjer er på 329 m².',
    );
  });

  it('cast frame: the game rate as an estimate, then a generic comparison with TU 2015 and no project name', () => {
    const text = r9Varsel('cast', 'frame', 1);
    expect(text).toContain(
      'Referansen er 7 etasjer × 2,0 uker, et anslag. Ingen navngitte kontorbygg i plasstøpt betong har oppgitt byggetid, så sammenligningen er generell: plasstøpte betongrammer tar typisk om lag dobbelt så lang tid som massivtre (TU 2015).',
    );
    for (const r of references) expect(text).not.toContain(r.name);
  });

  it('a share part (ground 10 against 13): 25 % of 52 weeks, a split estimated from Elvebredden (Byggeindustrien 2025)', () => {
    expect(r9Varsel('cast', 'ground', 10)).toBe(
      'Grunnarbeid er langt fra referansen: du har 10 uker, referansen er 13 uker. Referansen er 25 % av en referansebyggetid på 52 uker; fordelingen er et anslag fra ett prosjekt, Elvebredden i Kongsvinger (Byggeindustrien 2025). Sjekk estimatet; du kan likevel gå videre.',
    );
  });

  it('the permit: plan- og bygningsloven § 21-7', () => {
    expect(r9Varsel('steel', 'permit', 20)).toContain(
      'Referansen er kommunens lovfestede frist for å behandle en søknad om rammetillatelse (plan- og bygningsloven § 21-7, Oslo kommune).',
    );
  });
});
