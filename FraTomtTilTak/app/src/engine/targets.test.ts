import { describe, expect, it } from 'vitest';
import rules from '../../../planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md?raw';
import type { System } from './data/params';
import { meetsTargets } from './concept';
import { type Band, bandLimits, costBand, suggestedPlan, targets, weekBand } from './targets';

const mark: Record<string, Band> = { '✓': 'on', '≈': 'slightly', '✗': 'clearly' };
const nok = (mnok: string) => {
  if (!/^\d+\.\d{3}$/.test(mnok)) throw new Error(`Not an MNOK amount with 3 decimals: ${mnok}`);
  return Number(mnok.replace('.', '')) * 1_000;
};

/** R14's puzzle table, read from the document: plan week and cost with their band marks per concept. */
function puzzleTable() {
  const start = rules.indexOf('**R14. Targets**');
  const end = rules.indexOf('### Stage 2', start);
  expect(start, 'R14 not found').toBeGreaterThan(-1);
  expect(end, 'the end of R14 not found').toBeGreaterThan(start);
  const systems: System[] = ['cast', 'precast', 'steel', 'clt'];
  return rules
    .slice(start, end)
    .split('\n')
    .map(line => line.split('|').map(cell => cell.trim().replaceAll('*', '')))
    .filter(cells => /^\d+$/.test(cells[1] ?? ''))
    .flatMap(cells =>
      systems.map((system, i) => {
        const m = /^(\d+) ([✓≈✗]) · ([\d.]+) ([✓≈✗])$/.exec(cells[2 + i]);
        if (!m) throw new Error(`Cannot read R14 cell: ${cells[2 + i]}`);
        return {
          concept: { floors: Number(cells[1]), system },
          week: Number(m[1]),
          weekBand: mark[m[2]],
          cost: nok(m[3]),
          costBand: mark[m[4]],
        };
      }),
    );
}

describe('R14 targets from the reference plan', () => {
  it('R14 example (a) step 7: plan week 67 and plan cost 170.229', () => {
    const plan = suggestedPlan({ floors: 7, system: 'steel' });
    expect([plan.week, plan.cost]).toEqual([67, 170_229_000]);
    // Excl. reserve: 166.054 base + 0.740 upfront = 166.794 (R13 measures reserve use from it).
    expect(plan.costExclReserve).toBe(166_794_000);
  });

  it('R14 target week 67 and target cost 171 MNOK (170.229 rounded up), derived each time', () => {
    expect(targets()).toEqual({ week: 67, cost: 171_000_000 });
  });

  it('R14 the puzzle table: every concept with suggested responses and reserve, and its band marks', () => {
    const table = puzzleTable();
    expect(table).toHaveLength(20);
    const t = targets();
    for (const row of table) {
      const plan = suggestedPlan(row.concept);
      const label = `${row.concept.floors} ${row.concept.system}`;
      expect([plan.week, plan.cost], label).toEqual([row.week, row.cost]);
      expect([weekBand(plan.week, t), costBand(plan.cost, t)], label).toEqual([row.weekBand, row.costBand]);
    }
  });
});

describe('R29 result bands', () => {
  const t = { week: 67, cost: 171_000_000 };

  it('R29 the slightly-over limits are 179.550 MNOK and week 71 (70.35 rounded up)', () => {
    expect(bandLimits(t)).toEqual({ week: 71, cost: 179_550_000 });
  });

  it('R29 example (j): 171.000/67 on target, 174.354/69 and 179.550/71 slightly over, 179.551/72 clearly over', () => {
    const rows: [number, number, Band][] = [
      [171_000_000, 67, 'on'],
      [174_354_000, 69, 'slightly'],
      [179_550_000, 71, 'slightly'],
      [179_551_000, 72, 'clearly'],
    ];
    for (const [cost, week, band] of rows) {
      expect([costBand(cost, t), weekBand(week, t)], `${cost} / ${week}`).toEqual([band, band]);
    }
  });
});

describe('R14 and R29 edges', () => {
  it('R14 the targets follow the reference plan: 4 floors steel would give week 64 and 221 MNOK', () => {
    expect(targets(suggestedPlan({ floors: 4, system: 'steel' }))).toEqual({ week: 64, cost: 221_000_000 });
  });

  it('R8 only the reference plan meets both targets (the puzzle table: ✓ on week and cost once)', () => {
    const t = targets();
    const meeting = [3, 4, 5, 6, 7]
      .flatMap(floors => (['cast', 'precast', 'steel', 'clt'] as const).map(system => ({ floors, system })))
      .filter(c => meetsTargets(suggestedPlan(c), t));
    expect(meeting).toEqual([{ floors: 7, system: 'steel' }]);
  });

  it('R29 a cost or week that is not a whole number ≥ 0 is an error, not a band', () => {
    const t = { week: 67, cost: 171_000_000 };
    expect(() => costBand(Number.NaN, t)).toThrow();
    expect(() => costBand(-1, t)).toThrow();
    expect(() => weekBand(67.5, t)).toThrow();
  });
});
