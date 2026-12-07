import { describe, expect, it } from 'vitest';
import rules from '../../../planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md?raw';
import {
  baseCost,
  buildingCost,
  type Concept,
  constructionWeeks,
  estimateWarning,
  footprint,
  grossArea,
  heightFactor,
  meetsTargets,
  netArea,
  planCost,
  planWeek,
  plotArea,
  plotCost,
  referenceDurations,
  siteOverhead,
  totalWeeks,
  zoningBreaches,
} from './concept';
import type { System } from './data/params';

/** "178.920" MNOK → whole NOK, parsed exactly. Money in the appendix always has 3 decimals. */
const nok = (mnok: string) => {
  if (!/^\d+\.\d{3}$/.test(mnok)) throw new Error(`Not an MNOK amount with 3 decimals: ${mnok}`);
  return Number(mnok.replace('.', '')) * 1_000;
};

/** Appendix A of the rules, read from the document: one row per floor count. */
function appendixA() {
  const start = rules.indexOf('## Appendix A');
  expect(start, 'Appendix A not found').toBeGreaterThan(-1);
  const next = rules.indexOf('\n## ', start + 1);
  const systems: System[] = ['cast', 'precast', 'steel', 'clt'];
  return rules
    .slice(start, next < 0 ? undefined : next)
    .split('\n')
    .map(line => line.split('|').map(cell => cell.trim().replaceAll('*', '')))
    .filter(cells => /^\d+$/.test(cells[1] ?? ''))
    .map(cells => ({
      floors: Number(cells[1]),
      plotArea: Number(cells[2].replace(',', '')),
      plotCost: cells[3],
      lifts: cells[4],
      bases: cells.slice(6, 10).map((cell, i) => ({ system: systems[i], cell })),
    }));
}

describe('R1–R8 Appendix A: every concept at reference durations', () => {
  const rows = appendixA();

  it('R1 gross area 2,300 m² and net area 2,070 m²', () => {
    expect(grossArea()).toBe(2_300);
    expect(netArea()).toBe(2_070);
  });

  it('R2 the appendix has floors 3–8', () => {
    expect(rows.map(r => r.floors)).toEqual([3, 4, 5, 6, 7, 8]);
  });

  for (const row of appendixA()) {
    const allowed = row.floors <= 7;
    it(`R2 ${row.floors} floors: plot area ${row.plotArea} m², plot cost ${row.plotCost}`, () => {
      const concept: Concept = { floors: row.floors, system: 'steel' };
      expect(plotArea(concept)).toBe(row.plotArea);
      expect(plotCost(concept)).toBe(nok(row.plotCost));
    });

    if (!allowed) {
      it(`R4 ${row.floors} floors are not allowed: height ${row.floors * 4} m > 28 m`, () => {
        for (const { system } of row.bases) {
          expect(zoningBreaches({ floors: row.floors, system })).toEqual([
            { limit: 'height', value: row.floors * 4, max: 28 },
          ]);
        }
      });
      continue;
    }

    it(`R5 ${row.floors} floors: lift cost ${row.lifts}`, () => {
      expect(buildingCost({ floors: row.floors, system: 'steel' }).liftCost).toBe(nok(row.lifts));
    });

    for (const { system, cell } of row.bases) {
      const [, base, weeks] = /^([\d.]+) \((\d+)\)$/.exec(cell) ?? [];
      it(`R8 ${row.floors} floors, ${system}: base cost ${base}, ${weeks} weeks`, () => {
        const concept: Concept = { floors: row.floors, system };
        expect(zoningBreaches(concept)).toEqual([]);
        expect(baseCost(concept)).toBe(nok(base));
        expect(totalWeeks(referenceDurations(concept))).toBe(Number(weeks));
      });
    }
  }

  it('R3 fewer floors always cost more plot than more floors, whatever the system', () => {
    const costs = [3, 4, 5, 6, 7, 8].map(floors => plotCost({ floors, system: 'steel' }));
    for (let i = 1; i < costs.length; i++) expect(costs[i - 1]).toBeGreaterThan(costs[i]);
    // The plot depends on floors only, so every system pays the same.
    for (const system of ['cast', 'precast', 'clt'] as const) {
      expect([3, 4, 5, 6, 7, 8].map(floors => plotCost({ floors, system }))).toEqual(costs);
    }
  });

  it('R5 fire class: 0 at 3–4 floors; from 5 floors cast 1.500, precast 1.500, steel 3.300, CLT 2.500', () => {
    const fire = (floors: number, system: System) => buildingCost({ floors, system }).fire;
    for (const system of ['cast', 'precast', 'steel', 'clt'] as const) {
      expect(fire(3, system)).toBe(0);
      expect(fire(4, system)).toBe(0);
    }
    expect([fire(5, 'cast'), fire(5, 'precast'), fire(5, 'steel'), fire(5, 'clt')]).toEqual([
      1_500_000, 1_500_000, 3_300_000, 2_500_000,
    ]);
  });

  it('R4 8 floors break the height limit, and the figures are still computed (a breach is data)', () => {
    const eight: Concept = { floors: 8, system: 'steel' };
    expect(buildingCost(eight).lifts).toBe(2);
    expect(buildingCost(eight).liftCost).toBe(2 * 300_000 * 8);
    expect(referenceDurations(eight).frame).toBe(10);
    expect(Number.isSafeInteger(baseCost(eight))).toBe(true);
  });
});

describe('R4–R9 edges', () => {
  it('R4 an allowed concept has no breach, and the footprint limit is data too', () => {
    expect(zoningBreaches({ floors: 7, system: 'steel' })).toEqual([]);
    // One floor needs 3,833 m² of plot, more than the 2,000 m² site (S10).
    expect(zoningBreaches({ floors: 1, system: 'steel' })).toEqual([{ limit: 'footprint', value: 3_833, max: 2_000 }]);
  });

  it('R6 7 floors precast: frame 7 × 1.5 = 10.5 rounds half up to 11 weeks', () => {
    expect(referenceDurations({ floors: 7, system: 'precast' }).frame).toBe(11);
  });

  it('R6 the reference durations of 7 floors steel are 12, 13, 8, 10, 10, 5', () => {
    expect(referenceDurations({ floors: 7, system: 'steel' })).toEqual({
      permit: 12,
      ground: 13,
      frame: 8,
      envelope: 10,
      interior: 10,
      handover: 5,
    });
  });

  it('R2 footprint of 7 floors is 2,300 ÷ 7 = 328.57 → 329 m²', () => {
    expect(footprint({ floors: 7, system: 'steel' })).toBe(329);
  });

  it('R9 with a reference of 10, estimates of 8 and 12 do not warn, and 7 does', () => {
    expect(estimateWarning(8, 10)).toBe(false);
    expect(estimateWarning(12, 10)).toBe(false);
    expect(estimateWarning(7, 10)).toBe(true);
  });

  it('R9 exactly 20 % does not warn at other references either (handover 4 against 5)', () => {
    expect(estimateWarning(4, 5)).toBe(false);
    expect(estimateWarning(3, 5)).toBe(true);
  });

  it('R9 an estimate or reference that is not a whole number of weeks, or a reference of 0, is a programmer error', () => {
    expect(() => estimateWarning(8.5, 10)).toThrow();
    expect(() => estimateWarning(Number.NaN, 10)).toThrow();
    expect(() => estimateWarning(8, 0)).toThrow();
    expect(() => estimateWarning(8, -10)).toThrow();
  });

  it('R8 plan cost adds the upfront cost: example (a) 166.054 + 0.740 + 3.435 = 170.229', () => {
    expect(planCost(baseCost({ floors: 7, system: 'steel' }), 740_000, 3_435_000)).toBe(170_229_000);
  });

  it('R7 and R8 reject negative or fractional weeks and costs', () => {
    expect(() => siteOverhead(-1)).toThrow();
    expect(() => siteOverhead(4.5)).toThrow();
    expect(() => planCost(1_000, -1, 0)).toThrow();
    expect(() => planWeek({ permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 }, -1)).toThrow();
    expect(() => totalWeeks({ permit: 12, ground: 10.5, frame: 7, envelope: 8, interior: 8, handover: 4 })).toThrow();
  });

  it('R8 a plan meets the targets only when both week and cost are within them', () => {
    const target = { week: 67, cost: 171_000_000 };
    expect(meetsTargets({ week: 67, cost: 171_000_000 }, target)).toBe(true);
    expect(meetsTargets({ week: 68, cost: 170_000_000 }, target)).toBe(false);
    expect(meetsTargets({ week: 53, cost: 171_001_000 }, target)).toBe(false);
  });

  it('R5 an unknown system or a bad floor count is a programmer error', () => {
    expect(() => buildingCost({ floors: 7, system: 'wood' as System })).toThrow();
    expect(() => buildingCost({ floors: 7, system: 'toString' as System })).toThrow(/Unknown structural system/);
    expect(() => plotArea({ floors: 0, system: 'steel' })).toThrow();
    expect(() => plotArea({ floors: 2.5, system: 'steel' })).toThrow();
  });

  it('R6 construction weeks are parts 2–6', () => {
    expect(constructionWeeks(referenceDurations({ floors: 7, system: 'steel' }))).toBe(46);
  });
});

describe('R5 the S44 height premium (story 2.13)', () => {
  it('R5 the height factor is (1 + P(n)) ÷ (1 + P(7)): 1 at the reference plan’s 7 floors, below 1 under it', () => {
    const shown = [3, 4, 5, 6, 7].map(n => {
      const { num, den } = heightFactor(n);
      return Math.round((num / den) * 10_000) / 10_000;
    });
    expect(shown).toEqual([0.9653, 0.9733, 0.9819, 0.9909, 1]);
    const seven = heightFactor(7);
    expect(seven.num).toBe(seven.den);
  });

  it('R5 one and two floors carry no premium: their factor is 1 ÷ (1 + P(7))', () => {
    for (const n of [1, 2]) {
      const { num, den } = heightFactor(n);
      expect(num * 1_460).toBe(den * 1_400);
    }
  });
});
