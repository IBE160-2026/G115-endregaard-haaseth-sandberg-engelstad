// Rådgiver's calculator (story 3.15): the server copy, and parity with the client copy (src/ai/calc.ts).
import { describe, expect, it } from 'vitest';
import { calculate as clientCalculate, checkedFacts } from '../../src/ai/calc.ts';
import { guard } from '../../src/ai/guard.ts';
import { CALC_TOOL, calculate } from './calc.js';

const facts = [
  { id: 'targetCost', label: 'Kostnadsmål', value: '171,0 MNOK' },
  { id: 'forecastCost', label: 'Prognose kostnad', value: '163,4 MNOK' },
  { id: 'reserveWeeks', label: 'Reserve, tid', value: '4 uker' },
  { id: 'totalWeeks', label: 'Byggetid', value: '49 uker' },
  { id: 'targetWeek', label: 'Tidsmål', value: 'uke 67' },
  { id: 'forecastWeek', label: 'Prognose ferdig', value: 'uke 49' },
  { id: 'big', label: 'Kostnad', value: '1 234,5 MNOK' },
  { id: 'zero', label: 'Reserve, penger', value: '0,0 MNOK' },
  { id: 'status', label: 'Plan', value: 'Klar til godkjenning' },
  { id: 'frameSteel', label: 'Råbygg, Stål', value: '6 uker' },
  { id: 'frameClt', label: 'Råbygg, Massivtre (CLT)', value: '5 uker' },
  { id: 'oneWeek', label: 'Forsinkelse', value: '1 uke' },
  { id: 'delay', label: 'Forventet forsinkelse', value: '5,1 uker' },
];

const CASES = [
  [
    { op: 'difference', facts: ['targetCost', 'forecastCost'] },
    { ok: true, result: '7,6 MNOK' },
  ],
  [
    { op: 'difference', facts: ['forecastCost', 'targetCost'] },
    { ok: true, result: '−7,6 MNOK' },
  ],
  [
    { op: 'sum', facts: ['targetCost', 'forecastCost', 'big'] },
    { ok: true, result: '1 568,9 MNOK' },
  ],
  [
    { op: 'share', facts: ['reserveWeeks', 'totalWeeks'] },
    { ok: true, result: '8 %' },
  ],
  [
    { op: 'ratio', facts: ['targetCost', 'forecastCost'] },
    { ok: true, result: '1,0' },
  ],
  [
    { op: 'difference', facts: ['targetWeek', 'forecastWeek'] },
    { ok: true, result: '18 uker' },
  ],
  // A count of weeks: "uke" for exactly one, else "uker", whatever the facts said.
  [
    { op: 'difference', facts: ['frameSteel', 'frameClt'] },
    { ok: true, result: '1 uke' },
  ],
  [
    { op: 'difference', facts: ['frameClt', 'frameSteel'] },
    { ok: true, result: '−1 uke' },
  ],
  [
    { op: 'sum', facts: ['oneWeek', 'frameClt'] },
    { ok: true, result: '6 uker' },
  ],
  [
    { op: 'difference', facts: ['frameSteel', 'oneWeek'] },
    { ok: true, result: '5 uker' },
  ],
  [
    { op: 'difference', facts: ['frameSteel', 'delay'] },
    { ok: true, result: '0,9 uker' },
  ],
  [{ op: 'difference', facts: ['targetCost', 'reserveWeeks'] }, { ok: false }],
  [{ op: 'sum', facts: ['targetWeek', 'forecastWeek'] }, { ok: false }],
  [{ op: 'share', facts: ['targetCost', 'zero'] }, { ok: false }],
  [{ op: 'difference', facts: ['targetCost', 'nope'] }, { ok: false }],
  [{ op: 'difference', facts: ['targetCost', 'status'] }, { ok: false }],
  [{ op: 'difference', facts: ['targetCost'] }, { ok: false }],
  [{ op: 'power', facts: ['targetCost', 'forecastCost'] }, { ok: false }],
];

describe('the calculator (story 3.15)', () => {
  it.each(CASES)('%j gives %j', (input, want) => {
    expect(calculate(input, facts)).toMatchObject(want);
  });

  it('the client copy gives exactly the same, result and error alike', () => {
    for (const [input] of CASES) expect(clientCalculate(input, facts)).toEqual(calculate(input, facts));
  });

  it('the tool is strict, with the four operations and ids only', () => {
    expect(CALC_TOOL.strict).toBe(true);
    expect(CALC_TOOL.input_schema.properties.op.enum).toEqual(['sum', 'difference', 'share', 'ratio']);
    expect(CALC_TOOL.input_schema.additionalProperties).toBe(false);
  });
});

describe('the guard with calculations (story 3.15)', () => {
  const diff = { op: 'difference', facts: ['targetCost', 'forecastCost'], result: '7,6 MNOK' };

  it('a listed calculation the client computes the same lets its figure pass', () => {
    const reply = 'Prognosen er 7,6 MNOK under kostnadsmålet på 171,0 MNOK.';
    expect(guard([reply], facts)).toBe(false);
    expect(guard([reply], checkedFacts(facts, [diff]))).toBe(true);
  });

  it('a forged calculation adds nothing, so its figure still fails', () => {
    const forged = { ...diff, result: '9,9 MNOK' };
    expect(guard(['Det er 9,9 MNOK igjen.'], checkedFacts(facts, [forged]))).toBe(false);
  });

  it('a figure no fact or calculation gives fails as before', () => {
    expect(guard(['Det er 12,5 MNOK igjen.'], checkedFacts(facts, [diff]))).toBe(false);
  });
});
