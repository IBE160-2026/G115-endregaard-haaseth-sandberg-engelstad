import { describe, expect, it } from 'vitest';
import type { Concept } from './concept';
import type { System } from './data/params';
import {
  byR12,
  exposure,
  fullImpact,
  knownRisks,
  reserveSharePercent,
  responseOutcomes,
  suggestedReserve,
  suggestedResponse,
  suggestedResponses,
} from './risks';

const steel7: Concept = { floors: 7, system: 'steel' };
const systems: System[] = ['cast', 'precast', 'steel', 'clt'];
const allConcepts = [3, 4, 5, 6, 7].flatMap(floors => systems.map(system => ({ floors, system })));

/** Example (a) step 5: the shown expected totals per response, in NOK ('—' when not offered). */
const stepFive = {
  E4: [1_020_000, 1_190_000, 1_095_000, 1_700_000],
  E5: [1_280_000, 1_280_000, 1_480_000, 1_600_000],
  E2: [175_000, 135_000, 193_000, 250_000],
  E3: [300_000, 390_000, '—', 600_000],
} as const;

describe('R10 known risks per concept', () => {
  it('R10 every concept has four: E4, E5, E2 and its system risk', () => {
    const systemRisk = { cast: 'E9', precast: 'E3', steel: 'E3', clt: 'E10' } as const;
    for (const c of allConcepts) {
      expect(knownRisks(c).map(r => r.risk.id)).toEqual(['E4', 'E5', 'E2', systemRisk[c.system]]);
    }
  });

  it('R10 E2 is 5 % × floors (15 % at 3 floors, 35 % at 7); the others keep their p', () => {
    expect(knownRisks({ floors: 3, system: 'steel' }).map(r => r.p)).toEqual([30, 40, 15, 25]);
    expect(knownRisks(steel7).map(r => r.p)).toEqual([30, 40, 35, 25]);
  });
});

describe('R11 example (a) step 5: responses, cell by cell', () => {
  const risks = knownRisks(steel7);

  it('R11 the full impact I = c + 0.300 × d: E4 3.400, E5 3.200, E2 0.500, E3 1.200', () => {
    expect(risks.map(r => fullImpact(r.risk))).toEqual([3_400_000, 3_200_000, 500_000, 1_200_000]);
  });

  it('R11 the expected totals of accept, reduce, transfer and avoid match the table', () => {
    for (const cr of risks) {
      const shown = responseOutcomes(cr).map(o => (o.offered ? o.expected : '—'));
      expect(shown, cr.risk.id).toEqual(stepFive[cr.risk.id as keyof typeof stepFive]);
    }
  });

  it('R11 transfer is not offered for E3, whose cost is 0', () => {
    const e3 = risks.find(r => r.risk.id === 'E3');
    expect(e3 && responseOutcomes(e3).find(o => o.response === 'transfer')?.offered).toBe(false);
  });

  it('R11 E2 transfer: the premium 0.0875 is shown as 0.088, and the total 0.1925 as 0.193', () => {
    const e2 = risks.find(r => r.risk.id === 'E2');
    const transfer = e2 && responseOutcomes(e2).find(o => o.response === 'transfer');
    expect([transfer?.upfront, transfer?.expected]).toEqual([88_000, 193_000]);
  });

  it('R11 reduce halves the delay rounding down (E2: ⌊1 ÷ 2⌋ = 0) and halves the cost', () => {
    const e2 = risks.find(r => r.risk.id === 'E2');
    const reduce = e2 && responseOutcomes(e2).find(o => o.response === 'reduce');
    expect([reduce?.delay, reduce?.cost]).toEqual([0, 100_000]);
  });
});

describe('R12 suggested responses and reserve', () => {
  it('R12 example (a): E4 accept, E5 reduce (tie on cost, lower expected delay), E2 reduce, E3 accept', () => {
    expect(suggestedResponses(steel7)).toEqual({ E4: 'accept', E5: 'reduce', E2: 'reduce', E3: 'accept' });
  });

  it('R12 Appendix A: E4 accept and E5 reduce everywhere; E2 reduce from 5 floors, accept at 3–4; E3 accept, E9 and E10 reduce', () => {
    for (const c of allConcepts) {
      const s = suggestedResponses(c);
      expect([s.E4, s.E5], `${c.floors} ${c.system}`).toEqual(['accept', 'reduce']);
      expect(s.E2, `${c.floors} ${c.system}`).toBe(c.floors >= 5 ? 'reduce' : 'accept');
      if (c.system === 'cast') expect(s.E9).toBe('reduce');
      if (c.system === 'clt') expect(s.E10).toBe('reduce');
      if (c.system === 'precast' || c.system === 'steel') expect(s.E3).toBe('accept');
    }
  });

  it('R12 at 5 floors E2 accept and reduce tie at 0.125, and the lower expected delay (reduce) wins', () => {
    const e2 = knownRisks({ floors: 5, system: 'steel' }).find(r => r.risk.id === 'E2');
    if (!e2) throw new Error('E2 missing');
    const [accept, reduce] = responseOutcomes(e2);
    expect([accept.expected, reduce.expected]).toEqual([125_000, 125_000]);
    expect(reduce.expectedDelay).toBeLessThan(accept.expectedDelay);
    expect(suggestedResponse(e2)).toBe('reduce');
  });

  it('R12 example (a): upfront 0.740, expected delay 4.2 weeks, expected cost 0.735', () => {
    const e = exposure(steel7, suggestedResponses(steel7));
    expect([e.upfront, e.expectedDelay, e.expectedCost]).toEqual([740_000, 420, 735_000]);
    expect(e.expectedDelayTenths).toBe(42);
    // Expected cost incl. site overhead: 1.020 + 0.640 + 0.035 + 0.300 = 1.995 (0.735 + 0.300 × 4.2).
    expect(e.expectedTotal).toBe(1_995_000);
  });

  it('R12 example (a): reserve round(0.10 × 46 + 4.2) = 9 weeks and 0.300 × 9 + 0.735 = 3.435', () => {
    expect(suggestedReserve(steel7, suggestedResponses(steel7))).toEqual({ weeks: 9, cost: 3_435_000 });
  });

  it('R12 the reserve share is the mean of S24, 10 % (the 0.10 in example (a))', () => {
    expect(reserveSharePercent()).toBe(10);
  });

  it('R11 a response that is not offered cannot be chosen', () => {
    expect(() => exposure(steel7, { E3: 'transfer' })).toThrow();
  });
});

describe('R11 and R12 edges', () => {
  it('R11 a risk without a choice is accepted: no upfront, expected delay 5.35 weeks', () => {
    const e = exposure(steel7, {});
    expect([e.upfront, e.expectedDelay]).toEqual([0, 535]);
  });

  it('R11 a choice for a risk the concept does not have is an error (E9 is cast-in-place only)', () => {
    expect(() => exposure(steel7, { E9: 'reduce' })).toThrow(/not a known risk/);
  });

  it('R10 an unknown system, a bad floor count or a probability over 100 % is an error', () => {
    expect(() => knownRisks({ floors: 7, system: 'wood' as System })).toThrow();
    expect(() => knownRisks({ floors: 0, system: 'steel' })).toThrow();
    // E2 is 5 % per floor, so 21 floors would give 105 %.
    expect(() => knownRisks({ floors: 21, system: 'steel' })).toThrow(/out of range/);
  });

  it('R12 a full tie on expected total and delay goes to the first of accept, reduce, transfer, avoid', () => {
    const e3 = knownRisks(steel7).find(r => r.risk.id === 'E3');
    if (!e3) throw new Error('E3 missing');
    const [accept, reduce] = responseOutcomes(e3);
    const tied = { ...reduce, expectedExact: accept.expectedExact, expectedDelay: accept.expectedDelay };
    expect([tied, accept].sort(byR12).map(o => o.response)).toEqual(['accept', 'reduce']);
    expect([accept, tied].sort(byR12).map(o => o.response)).toEqual(['accept', 'reduce']);
  });
});
