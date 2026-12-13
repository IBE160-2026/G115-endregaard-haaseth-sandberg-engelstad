import { describe, expect, it } from 'vitest';
import { minEstimate, PARTS, referenceDurations, totalWeeks } from '../concept';
import { type Part, params, type Response, type Risk, type System } from '../data/params';
import { derive } from '../derive';
import { type Playthrough, reduce, start } from '../playthrough';
import { knownRisks, responseOutcomes, suggestedReserve, suggestedResponses } from '../risks';
import { unrealisticSchedule, warn } from './warn';

/** A fresh playthrough with the given concept and nothing else filled. */
function at(floors: number, system: System): Playthrough {
  const s = reduce(start({ seed: 115, difficulty: 'medium' }), { type: 'setFloors', at: 0, floors });
  return reduce(s, { type: 'setSystem', at: 0, system });
}

const estimate = (s: Playthrough, part: Part, weeks: number | null) =>
  reduce(s, { type: 'setDuration', at: 0, part, weeks });
const respond = (s: Playthrough, risk: Risk['id'], response: Response) =>
  reduce(s, { type: 'setResponse', at: 0, risk, response });
const reserve = (s: Playthrough, weeks: number | null, cost: number | null) =>
  reduce(reduce(s, { type: 'setReserveWeeks', at: 0, weeks }), { type: 'setReserveCost', at: 0, cost });

/** The R12 plan: reference durations, suggested responses and reserve, with optional changes. */
function suggestedDraft(
  floors: number,
  system: System,
  change: { durations?: Partial<Record<Part, number>>; reserveCost?: number } = {},
): Playthrough {
  const concept = { floors, system };
  let s = at(floors, system);
  const durations = { ...referenceDurations(concept), ...change.durations };
  for (const part of PARTS) s = estimate(s, part, durations[part]);
  const choices = suggestedResponses(concept);
  for (const [risk, response] of Object.entries(choices)) s = respond(s, risk as Risk['id'], response);
  const r = suggestedReserve(concept, choices);
  return reserve(s, r.weeks, change.reserveCost ?? r.cost);
}

const byRule = (s: Playthrough, ruleId: string) => warn(s).filter(r => r.ruleId === ruleId);

describe('R4 zoning warnings', () => {
  it('R4 8 floors warns on height: 32 m against the 28 m limit', () => {
    expect(byRule(at(8, 'steel'), 'R4')).toEqual([
      { kind: 'warning', ruleId: 'R4', subject: 'height', values: { value: 32, max: 28 } },
    ]);
  });

  it('R4 7 floors breaks no limit', () => {
    expect(byRule(at(7, 'steel'), 'R4')).toEqual([]);
  });
});

describe('R9 schedule warnings with their source (B1)', () => {
  it('R9 reference 10: estimates 8 and 12 are within the band, no warning', () => {
    expect(byRule(estimate(at(7, 'steel'), 'envelope', 8), 'R9')).toEqual([]);
    expect(byRule(estimate(at(7, 'steel'), 'envelope', 12), 'R9')).toEqual([]);
  });

  it('R9 reference 10: estimate 7 warns with the estimate, the reference and the source', () => {
    expect(byRule(estimate(at(7, 'steel'), 'envelope', 7), 'R9')).toEqual([
      {
        kind: 'warning',
        ruleId: 'R9',
        subject: 'envelope',
        values: { estimate: 7, reference: 10, source: 'elvebredden' },
      },
    ]);
  });

  it('R9 several warnings come in R6 order, and an unfilled estimate never warns', () => {
    let s = at(7, 'steel');
    s = estimate(s, 'handover', 1);
    s = estimate(s, 'permit', 20);
    s = estimate(s, 'frame', 8);
    expect(byRule(s, 'R9').map(r => [r.subject, r.values])).toEqual([
      ['permit', { estimate: 20, reference: 12, source: 'pbl-21-7' }],
      ['handover', { estimate: 1, reference: 5, source: 'elvebredden' }],
    ]);
  });

  it('R9 a frame cites Elvebredden for steel and precast, Valle Wood for CLT and TU 2015 for cast', () => {
    expect(byRule(estimate(at(7, 'steel'), 'frame', 5), 'R9')).toEqual([
      { kind: 'warning', ruleId: 'R9', subject: 'frame', values: { estimate: 5, reference: 8, source: 'elvebredden' } },
    ]);
    const frameSource = (system: System) => byRule(estimate(at(7, system), 'frame', 1), 'R9')[0].values.source;
    expect((['precast', 'clt', 'cast'] as const).map(frameSource)).toEqual(['elvebredden', 'valle-wood', 'tu-2015']);
  });
});

describe('FR-36 reserve and response warnings', () => {
  it('FR-36 a reserve of 0 weeks (cost filled) warns once', () => {
    expect(byRule(reserve(at(7, 'steel'), 0, 3_435_000), 'FR-36')).toEqual([
      { kind: 'warning', ruleId: 'FR-36', subject: 'reserve', values: { weeks: 0, cost: 3_435_000 } },
    ]);
  });

  it('FR-36 a reserve of 0 cost, or 0 and 0, warns once', () => {
    expect(byRule(reserve(at(7, 'steel'), 9, 0), 'FR-36')).toHaveLength(1);
    expect(byRule(reserve(at(7, 'steel'), 0, 0), 'FR-36')).toHaveLength(1);
  });

  it('FR-36 an unfilled or non-zero reserve does not warn', () => {
    expect(byRule(reserve(at(7, 'steel'), 0, null), 'FR-36')).toEqual([]);
    expect(byRule(reserve(at(7, 'steel'), null, 0), 'FR-36')).toEqual([]);
    expect(byRule(reserve(at(7, 'steel'), 9, 3_435_000), 'FR-36')).toEqual([]);
  });

  it('FR-36 3 floors, E2 reduce (p 15 %): upfront 100,000 is above p × I = 75,000', () => {
    expect(byRule(respond(at(3, 'steel'), 'E2', 'reduce'), 'FR-36')).toEqual([
      {
        kind: 'warning',
        ruleId: 'FR-36',
        subject: 'E2',
        values: { response: 'reduce', upfront: 100_000, expectedCost: 75_000 },
      },
    ]);
  });

  it('FR-36 4 floors, E2 reduce (p 20 %): upfront equals p × I, strictly greater is needed, no warning', () => {
    expect(byRule(respond(at(4, 'steel'), 'E2', 'reduce'), 'FR-36')).toEqual([]);
  });

  it('FR-36 7 floors with the R12 suggested responses: no response warning', () => {
    expect(byRule(suggestedDraft(7, 'steel'), 'FR-36')).toEqual([]);
  });

  it('FR-36 an offered transfer never costs more than p × I, at any height and system', () => {
    for (const floors of [3, 4, 5, 6, 7, 8])
      for (const system of ['cast', 'precast', 'steel', 'clt'] as const) {
        let s = at(floors, system);
        for (const cr of knownRisks(s.draft.concept))
          if (responseOutcomes(cr).some(o => o.response === 'transfer' && o.offered))
            s = respond(s, cr.risk.id, 'transfer');
        expect(byRule(s, 'FR-36'), `${floors} ${system}`).toEqual([]);
      }
  });

  it("FR-36 with today's figures only E2 overpays: E2 reduce warns, E4 reduce does not", () => {
    let s = at(3, 'steel');
    s = respond(s, 'E2', 'reduce');
    s = respond(s, 'E4', 'reduce');
    // E4 reduce at p 30 %: 680,000 up front against 1,020,000, no warning; E2 warns.
    expect(byRule(s, 'FR-36').map(r => r.subject)).toEqual(['E2']);
  });
});

describe('FR-13 missed targets', () => {
  it('FR-13 the R12 plan at 7 floors steel meets both targets, no warning', () => {
    expect(byRule(suggestedDraft(7, 'steel'), 'FR-13')).toEqual([]);
  });

  it('FR-13 a complete plan at week 68 warns on the week, with its band', () => {
    const s = suggestedDraft(7, 'steel', { durations: { interior: 11 } });
    expect(byRule(s, 'FR-13')).toEqual([
      { kind: 'warning', ruleId: 'FR-13', subject: 'week', values: { plan: 68, target: 67, band: 'slightly' } },
    ]);
  });

  it('FR-13 a complete plan over 171 MNOK warns on the cost, with its band', () => {
    const s = suggestedDraft(7, 'steel', { reserveCost: 20_000_000 });
    const plan = derive(s).plan;
    expect(byRule(s, 'FR-13')).toEqual([
      {
        kind: 'warning',
        ruleId: 'FR-13',
        subject: 'cost',
        values: { plan: plan?.cost, target: 171_000_000, band: 'clearly' },
      },
    ]);
  });

  it('FR-13 cost and week both missed: cost first, then week', () => {
    const s = suggestedDraft(7, 'steel', { durations: { interior: 11 }, reserveCost: 20_000_000 });
    expect(byRule(s, 'FR-13').map(r => r.subject)).toEqual(['cost', 'week']);
  });

  it('FR-13 an incomplete plan never warns on targets', () => {
    const s = estimate(suggestedDraft(7, 'steel', { reserveCost: 20_000_000 }), 'interior', null);
    expect(byRule(s, 'FR-13')).toEqual([]);
  });
});

describe('AD-10 warning records are data', () => {
  it('AD-10 a fresh playthrough gives only R4 records, if any', () => {
    expect(warn(start({ seed: 115, difficulty: 'medium' }))).toEqual([]);
    expect(warn(at(8, 'clt')).map(r => r.ruleId)).toEqual(['R4']);
  });

  it('AD-10 R4 records come first, then R9, the FR-36 reserve and FR-13', () => {
    let s = suggestedDraft(8, 'steel', { durations: { envelope: 7 }, reserveCost: 20_000_000 });
    s = respond(s, 'E2', 'reduce');
    s = reserve(s, 0, 20_000_000);
    expect(warn(s).map(r => [r.ruleId, r.subject])).toEqual([
      ['R4', 'height'],
      ['R9', 'envelope'],
      ['FR-36', 'reserve'],
      ['FR-13', 'cost'],
    ]);
  });

  it('AD-10 R9, the FR-36 reserve, an FR-36 response and FR-13 come in that order', () => {
    let s = suggestedDraft(3, 'steel', { durations: { envelope: 7 }, reserveCost: 20_000_000 });
    s = respond(s, 'E2', 'reduce');
    s = reserve(s, 0, 20_000_000);
    expect(warn(s).map(r => [r.ruleId, r.subject])).toEqual([
      ['R9', 'envelope'],
      ['FR-36', 'reserve'],
      ['FR-36', 'E2'],
      ['FR-13', 'cost'],
    ]);
  });

  it('AD-10 every record has kind, ruleId, subject and values, whole numbers and no string outside ids', () => {
    const ids = new Set<string>([
      'height',
      'footprint',
      'reserve',
      'cost',
      'week',
      ...PARTS,
      'reduce',
      'transfer',
      'E2',
      'E3',
      'E4',
      'E5',
      'E9',
      'E10',
      'on',
      'slightly',
      'clearly',
      // B1: the source an R9 record cites.
      'elvebredden',
      'valle-wood',
      'tu-2015',
      'pbl-21-7',
    ]);
    const states = [
      suggestedDraft(8, 'steel', { durations: { envelope: 7, interior: 14 }, reserveCost: 20_000_000 }),
      reserve(respond(at(3, 'cast'), 'E2', 'reduce'), 0, 0),
    ];
    for (const s of states) {
      const records = warn(s);
      expect(records.length).toBeGreaterThan(1);
      for (const r of records) {
        expect(Object.keys(r).sort()).toEqual(['kind', 'ruleId', 'subject', 'values']);
        expect(r.kind).toBe('warning');
        expect(['R4', 'R9', 'FR-36', 'FR-13']).toContain(r.ruleId);
        expect(ids.has(r.subject), r.subject).toBe(true);
        for (const v of Object.values(r.values)) {
          if (typeof v === 'string') expect(ids.has(v), v).toBe(true);
          if (typeof v === 'number') expect(Number.isSafeInteger(v), String(v)).toBe(true);
        }
      }
    }
  });

  it('AD-10 the same input gives the same, deeply frozen output', () => {
    const s = suggestedDraft(8, 'steel', { durations: { envelope: 7 }, reserveCost: 20_000_000 });
    const first = warn(s);
    expect(warn(s)).toEqual(first);
    expect(Object.isFrozen(first)).toBe(true);
    for (const r of first) {
      expect(Object.isFrozen(r)).toBe(true);
      expect(Object.isFrozen(r.values)).toBe(true);
    }
  });
});

// R1 follow-up F1: the schedule as a whole against the references, by the R9 test (S25) on the R6 sums.
describe('unrealisticSchedule: the whole schedule far below the references (R1 F1)', () => {
  const concept = { floors: 7, system: 'steel' } as const;
  const reference = totalWeeks(referenceDurations(concept));

  /** The suggested draft with the estimates cut by `cut` weeks in all, from the permit on, each part at its shortest. */
  function cutBy(cut: number): Playthrough {
    const durations: Record<Part, number> = { ...referenceDurations(concept) };
    let left = cut;
    for (const part of PARTS) {
      const take = Math.min(left, durations[part] - minEstimate(part));
      durations[part] -= take;
      left -= take;
    }
    if (left > 0) throw new Error('Cut too large');
    return suggestedDraft(concept.floors, concept.system, { durations });
  }

  it('F1 the shortest estimate per part gives both sums, frozen, with R9 warnings open', () => {
    let s = at(concept.floors, concept.system);
    for (const part of PARTS) s = estimate(s, part, minEstimate(part));
    const r = unrealisticSchedule(s);
    // Simulation rules §1.1: the permit estimate is at least 12 weeks (S20), each of the five other parts at least 1.
    expect(r).toEqual({ estimate: 12 + 5, reference });
    expect(Object.isFrozen(r)).toBe(true);
    expect(byRule(s, 'R9').length).toBeGreaterThan(0);
  });

  it('F1 the boundary is the R9 one: S25 % below is within, one week more is far below', () => {
    const within = Math.floor((reference * params.S25.value) / 100);
    expect(unrealisticSchedule(cutBy(within))).toBeNull();
    expect(unrealisticSchedule(cutBy(within + 1))).toEqual({ estimate: reference - within - 1, reference });
  });

  it('F1 one part far off with the sum within S25 % gives an R9 warning but no headline', () => {
    const s = suggestedDraft(concept.floors, concept.system, { durations: { handover: 1 } });
    expect(byRule(s, 'R9').map(r => r.subject)).toEqual(['handover']);
    expect(unrealisticSchedule(s)).toBeNull();
  });

  it('F1 a sum far above the references gives no headline', () => {
    const s = suggestedDraft(concept.floors, concept.system, {
      durations: { permit: referenceDurations(concept).permit + reference },
    });
    expect(unrealisticSchedule(s)).toBeNull();
  });

  it('F1 an unfilled estimate gives no headline', () => {
    let s = at(concept.floors, concept.system);
    for (const part of PARTS.slice(1)) s = estimate(s, part, 1);
    expect(unrealisticSchedule(s)).toBeNull();
  });

  it('F1 the reference durations themselves give no headline', () => {
    expect(unrealisticSchedule(cutBy(0))).toBeNull();
  });
});
