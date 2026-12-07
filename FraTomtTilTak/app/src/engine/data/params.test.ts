import { describe, expect, it } from 'vitest';
import rules from '../../../../planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md?raw';
import { roundDiv } from '../units';
import { eventRules, fixed, type Part, params, responses, risks, type System } from './params';

/** The text of the rules from `from` up to `to`, failing clearly if either heading is gone. */
function section(from: string, to: string): string {
  const start = rules.indexOf(from);
  expect(start, `rules: "${from}" not found`).toBeGreaterThan(-1);
  const end = rules.indexOf(to, start + from.length);
  expect(end, `rules: "${to}" not found after "${from}"`).toBeGreaterThan(start);
  return rules.slice(start, end);
}

/** The cells of each table row in `text` whose first cell matches `id`. */
const rows = (text: string, id: RegExp) =>
  text
    .split('\n')
    .map(line => line.split('|').map(cell => cell.trim()))
    .filter(cells => cells.length > 2 && id.test(cells[1]));

/** The S-ids in the parameter table of rules §2.1, in document order. */
const documentedSIds = () => rows(section('### 2.1 Parameter table', '### 2.2'), /^S\d+$/).map(cells => cells[1]);

const flags = ['sourced', 'estimate', 'design', 'derived'];

const numbers = (v: unknown): number[] =>
  typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(numbers) : [];

describe('AD-5 params.ts holds every S-value from the rules', () => {
  it('every S-id in rules §2.1 is in params, and params has no others', () => {
    const documented = documentedSIds();
    expect(documented.length).toBeGreaterThanOrEqual(43);
    const missing = documented.filter(id => !(id in params));
    expect(missing, `missing in params.ts: ${missing.join(', ')}`).toEqual([]);
    expect(Object.keys(params).sort()).toEqual([...documented].sort());
  });

  it('each value has a unit, a source and a valid flag', () => {
    for (const [id, p] of Object.entries({ ...params, ...fixed })) {
      expect(p.unit, id).not.toBe('');
      expect(p.source, id).not.toBe('');
      expect(flags, id).toContain(p.flag);
    }
  });

  it('every number is an integer (rules §0, AD-3)', () => {
    for (const [id, p] of Object.entries({ ...params, ...fixed })) {
      for (const n of numbers(p.value)) expect(Number.isInteger(n), `${id}: ${n}`).toBe(true);
    }
  });
});

describe('AD-5 values the rules compute from others match their formulas', () => {
  it('S2 = S1 × workplaces = 2,300 m² (the area in R1)', () => {
    expect(params.S2.value).toBe(params.S1.value * fixed.workplaces.value);
  });

  it('S7 = S5 × S6 = 140,000 NOK per m² plot (the price in R3)', () => {
    expect(params.S7.value).toBe(roundDiv(params.S5.value * params.S6.value, 100));
  });

  it('S12 = (S11 × S2 − S14 × 44 weeks) ÷ S2 ≈ 29,260, rounded to whole thousands = 29,000 (as R5 derives it)', () => {
    // R5's derivation takes the site overhead out over 44 construction weeks; that figure is only
    // part of the explanation, not a parameter, so it lives here and not in params.ts.
    const r5ConstructionWeeks = 44;
    const exact = params.S11.value * params.S2.value - params.S14.value * r5ConstructionWeeks;
    expect(roundDiv(exact, params.S2.value * 1_000) * 1_000).toBe(params.S12.value);
  });

  it('S31 = S30 per four weeks ÷ 4 = 6.25 h', () => {
    expect(params.S31.value).toBe(roundDiv(params.S30.value.per4Weeks, 4));
  });
});

describe('R10 the risk table', () => {
  const table = rows(section('**R10. Known risks**', '**R11.'), /^E\d+$/);
  const partsInOrder: Part[] = ['permit', 'ground', 'frame', 'envelope', 'interior', 'handover'];
  /** "1.000" MNOK → 1,000,000 NOK, exact (the rules give money to 3 decimals). */
  const nok = (mnok: string) => Number(mnok.replace('.', '')) * 1_000;

  it('R10 holds the six known risks E4, E5, E2, E9, E3, E10, in the rules order', () => {
    expect(table.map(cells => cells[1])).toEqual(['E4', 'E5', 'E2', 'E9', 'E3', 'E10']);
    expect(risks.map(r => r.id)).toEqual(table.map(cells => cells[1]));
  });

  it('R10 every figure equals the row in the rules', () => {
    for (const [, id, , appliesTo, p, part, delay, cost, alternative] of table) {
      const risk = risks.find(r => r.id === id);
      expect(risk, id).toBeDefined();
      if (!risk) continue;

      const perFloor = /p = (\d+) % × floors/.exec(appliesTo);
      expect([risk.p, risk.pPerFloor], `${id} p`).toEqual(
        perFloor ? [0, Number(perFloor[1])] : [Number(/^(\d+) %$/.exec(p)?.[1]), 0],
      );

      const systems: System[] = [];
      if (/cast-in-place/i.test(appliesTo)) systems.push('cast');
      if (/precast/i.test(appliesTo)) systems.push('precast');
      if (/steel/i.test(appliesTo)) systems.push('steel');
      if (/CLT/.test(appliesTo)) systems.push('clt');
      expect(risk.appliesTo, `${id} applies to`).toEqual(/^(Always|All)\b/.test(appliesTo) ? 'all' : systems);

      expect(risk.part, `${id} part`).toBe(partsInOrder[Number(part.split(' ')[0]) - 1]);
      expect(risk.delay, `${id} delay`).toBe(Number(/^(\d+) wk$/.exec(delay)?.[1]) * 10);
      expect(risk.cost, `${id} cost`).toBe(nok(cost));

      const alt = /delay (halved|0), \+(\d+\.\d{3})/.exec(alternative);
      expect(alt, `${id} alternative`).not.toBeNull();
      if (!alt) continue;
      expect(risk.alternative, `${id} alternative`).toEqual({
        delay: alt[1] === 'halved' ? 'halved' : 'zero',
        cost: nok(alt[2]),
      });
    }
  });

  it('R10 every concept gets exactly one system risk', () => {
    for (const system of ['cast', 'precast', 'steel', 'clt'] as const) {
      const own = risks.filter(r => r.appliesTo !== 'all' && r.appliesTo.includes(system));
      expect(own, system).toHaveLength(1);
    }
  });

  it('values are integers with a source and a flag', () => {
    for (const r of risks) {
      for (const n of [r.p, r.pPerFloor, r.delay, r.cost, r.alternative.cost]) {
        expect(Number.isInteger(n), `${r.id}: ${n}`).toBe(true);
      }
      expect(r.source, r.id).not.toBe('');
      expect(flags, r.id).toContain(r.flag);
    }
  });
});

describe('R11 the response table', () => {
  it('R11 reduce 20 % of I and half the cost, transfer 125 % × p × c, avoid 50 % of I', () => {
    expect(responses.reduce.value).toEqual({ upfrontOfImpact: 20, costIfOccurs: 50, delayDivisor: 2 });
    expect(responses.transfer.value).toEqual({ premium: 125 });
    expect(responses.avoid.value).toEqual({ upfrontOfImpact: 50 });
    for (const [id, p] of Object.entries(responses)) {
      expect(p.source, id).not.toBe('');
      expect(flags, id).toContain(p.flag);
    }
  });

  it('R11 the factors match the table in the rules', () => {
    const table = section('**R11. Responses and risk exposure**', '**R12.');
    expect(table).toContain('| Reduce | 0.20 × I | ⌊d ÷ 2⌋ weeks (rounded **down**), c ÷ 2 |');
    expect(table).toContain('| Transfer | 1.25 × p × c');
    expect(table).toContain('| Avoid | 0.50 × I | Removed');
  });
});

describe('R14 the reference plan', () => {
  it('R14 fixed.referenceConcept is the 7 floors, steel that R14 names', () => {
    expect(section('**R14. Targets**', '**The puzzle')).toContain('**The reference plan:** 7 floors, steel');
    expect(fixed.referenceConcept.value).toEqual({ floors: 7, system: 'steel' });
  });

  it('R11 the accept row and transfer\'s "not offered when c = 0" are in the rules as coded', () => {
    const table = section('**R11. Responses and risk exposure**', '**R12.');
    expect(table).toContain('| Accept | 0 | d weeks, c |');
    expect(table).toContain('Not offered when c = 0');
  });
});

describe('event selection constants', () => {
  it('the event rule constants match the text of R17, R20, R22, R23 and R33', () => {
    expect(section('**R17. External risk events**', '**R18.')).toContain('At most two occur');
    expect(section('**R23. Change request (E8)**', '**R33.')).toContain('at the start of part 5');
    const r33 = section('**R33. Opportunities**', '**R24.');
    expect(r33).toContain('If `n = 4`, no opportunity occurs. If `n = 3`');
    expect(r33).toContain('`floor(u × 2)` with slot 16: 0 gives O1, 1 gives O2');
    expect(r33).toContain('| O1 | *Gjenbruk av steinmasser* | Part 2, groundworks |');
    expect(r33).toContain('| O2 | *Rabatt mot senere fasadeleveranse* | Part 4, envelope |');
    expect(eventRules.maxExternal.value).toBe(2);
    expect(eventRules.heavyOvertimeMultiple.value).toBe(2);
    expect(eventRules.halvedDivisor.value).toBe(2);
    expect(section('**R22. External risk event options**', '**R23.')).toContain('"Delay halved" means ⌊delay ÷ 2⌋');
    expect(section('**R20. Overtime**', '**R21.')).toContain(
      'choosing overtime a second time for the same part makes it 12.5 h a week',
    );
    expect(eventRules.maxEvents.value).toBe(4);
    expect(eventRules.changeRequestPart.value).toBe('interior');
    expect(eventRules.opportunities.value).toEqual([
      { id: 'O1', part: 'ground' },
      { id: 'O2', part: 'envelope' },
    ]);
    for (const [id, p] of Object.entries(eventRules)) {
      expect(p.source, id).not.toBe('');
      expect(flags, id).toContain(p.flag);
    }
  });
});
