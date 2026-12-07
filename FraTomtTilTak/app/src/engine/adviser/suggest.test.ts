import { describe, expect, it } from 'vitest';
import type { System } from '../data/params';
import { type Playthrough, reduce, STEP_ORDER, type Step, start } from '../playthrough';
import { suggest } from './suggest';

/** A fresh playthrough with the given concept. */
function at(floors: number, system: System): Playthrough {
  const s = reduce(start({ seed: 115, difficulty: 'medium' }), { type: 'setFloors', at: 0, floors });
  return reduce(s, { type: 'setSystem', at: 0, system });
}

const SYSTEMS: System[] = ['cast', 'precast', 'steel', 'clt'];

describe('R30 the Konsept suggestion (option A, a proposal for the group)', () => {
  it.each(SYSTEMS)('R30 Konsept at 7 floors, student on %s: steel, runner-up CLT, 0.981, close', system => {
    expect(suggest(at(7, system), 'konsept')).toEqual([
      {
        kind: 'suggestion',
        ruleId: 'R30',
        subject: 'concept',
        values: { system: 'steel', runnerUp: 'clt', floors: 7, requestedFloors: 7, difference: 981_000, close: true },
      },
    ]);
  });

  it('R30 Konsept at 5 floors: precast, runner-up steel, 2.510, close', () => {
    const [record] = suggest(at(5, 'cast'), 'konsept');
    expect(record.values).toEqual({
      system: 'precast',
      runnerUp: 'steel',
      floors: 5,
      requestedFloors: 5,
      difference: 2_510_000,
      close: true,
    });
  });

  it('R30 Konsept at 8 floors is made at 7 floors, the highest allowed, and says so', () => {
    const [record] = suggest(at(8, 'clt'), 'konsept');
    expect(record.values).toMatchObject({ system: 'steel', runnerUp: 'clt', floors: 7, requestedFloors: 8 });
  });

  it('R30 Konsept at every allowed height: the pairs and differences of the decision, all close', () => {
    const rows = [3, 4, 5, 6, 7].map(floors => {
      const { system, runnerUp, difference, close } = suggest(at(floors, 'steel'), 'konsept')[0].values;
      return [floors, system, runnerUp, difference, close];
    });
    expect(rows).toEqual([
      [3, 'cast', 'precast', 2_135_000, true],
      [4, 'cast', 'precast', 1_856_000, true],
      [5, 'precast', 'steel', 2_510_000, true],
      [6, 'steel', 'clt', 962_000, true],
      [7, 'steel', 'clt', 981_000, true],
    ]);
  });
});

describe('R12 the Tidsplan and Risiko suggestions', () => {
  it('R12 Tidsplan at 7 floors steel: the six R6 reference durations, in R6 order', () => {
    expect(suggest(at(7, 'steel'), 'tidsplan')).toEqual(
      (
        [
          ['permit', 12],
          ['ground', 13],
          ['frame', 8],
          ['envelope', 10],
          ['interior', 10],
          ['handover', 5],
        ] as const
      ).map(([subject, weeks]) => ({
        kind: 'suggestion',
        ruleId: 'R12',
        subject,
        // Story 3.10: the frame carries floors and system for its reason.
        values: subject === 'frame' ? { weeks, floors: 7, system: 'steel' } : { weeks },
      })),
    );
  });

  it('R12 Risiko at 7 floors steel: E4 accept, E5 reduce, E2 reduce, E3 accept, reserve 9 weeks and 3.435 (example (a))', () => {
    expect(suggest(at(7, 'steel'), 'risiko')).toEqual([
      { kind: 'suggestion', ruleId: 'R12', subject: 'E4', values: { response: 'accept' } },
      { kind: 'suggestion', ruleId: 'R12', subject: 'E5', values: { response: 'reduce' } },
      { kind: 'suggestion', ruleId: 'R12', subject: 'E2', values: { response: 'reduce' } },
      { kind: 'suggestion', ruleId: 'R12', subject: 'E3', values: { response: 'accept' } },
      { kind: 'suggestion', ruleId: 'R12', subject: 'reserve', values: { weeks: 9, cost: 3_435_000 } },
    ]);
  });

  it('R12 Oppdrag and Legg frem have no suggestion here', () => {
    expect(suggest(at(7, 'steel'), 'oppdrag')).toEqual([]);
    expect(suggest(at(7, 'steel'), 'leggFrem')).toEqual([]);
  });

  it('R12 an unknown step throws', () => {
    expect(() => suggest(at(7, 'steel'), 'bygg' as Step)).toThrow();
  });
});

describe('AD-10 suggestion records are data', () => {
  const ids = new Set<string>([
    'concept',
    'reserve',
    'cast',
    'precast',
    'steel',
    'clt',
    'permit',
    'ground',
    'frame',
    'envelope',
    'interior',
    'handover',
    'accept',
    'reduce',
    'transfer',
    'avoid',
    'E2',
    'E3',
    'E4',
    'E5',
    'E9',
    'E10',
  ]);

  it('every record has kind, ruleId, subject and values, whole numbers and no string outside ids', () => {
    for (const floors of [3, 4, 5, 6, 7, 8]) {
      for (const system of SYSTEMS) {
        for (const step of STEP_ORDER) {
          for (const r of suggest(at(floors, system), step)) {
            expect(Object.keys(r).sort()).toEqual(['kind', 'ruleId', 'subject', 'values']);
            expect(r.kind).toBe('suggestion');
            expect(ids.has(r.subject), r.subject).toBe(true);
            for (const v of Object.values(r.values)) {
              if (typeof v === 'string') expect(ids.has(v), v).toBe(true);
              if (typeof v === 'number') expect(Number.isSafeInteger(v), String(v)).toBe(true);
            }
          }
        }
      }
    }
  });

  it('the same input gives the same, deeply frozen output', () => {
    const state = at(6, 'precast');
    for (const step of STEP_ORDER) {
      const first = suggest(state, step);
      expect(suggest(state, step)).toEqual(first);
      expect(Object.isFrozen(first)).toBe(true);
      for (const r of first) {
        expect(Object.isFrozen(r)).toBe(true);
        expect(Object.isFrozen(r.values)).toBe(true);
      }
    }
  });
});
