// AD-18 / SM-3: every rule in simulation-rules.md has a test. A rule counts as covered when the title
// of a test that runs (`it` or `test`, also via `.each`, `.only` or `.concurrent`) in src or api
// starts with its id and a space or colon (`R16 …`, `R16: …`). `.todo`, `.skip` and `describe`
// titles do not count, and comments are ignored, so a rule is covered only by an executed test.
// A test that checks something else (a parameter, a helper) must not start its title with a rule id.
// Rules not built yet are on `pending`, which only shrinks: the story that builds a rule adds its
// test and removes it here. The list is empty by the end of Epic 5.
import { describe, expect, it } from 'vitest';
import rules from '../../../planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md?raw';

/** Rules without a real test yet, by the story or epic that builds them. */
const pending = [
  // Story 1.12, building-block model (R1, R3 and R5 have parameter tests, not rule tests)
  'R1',
  'R2',
  'R3',
  'R4',
  'R5',
  'R6',
  'R7',
  'R8',
  'R9',
  // Story 1.13, risks, responses, reserve, targets and bands (R11 has only a floorDiv test)
  'R11',
  'R12',
  'R13',
  'R14',
  'R29',
  // Epics 2–5: stage 2, the adviser and the debrief
  'R16',
  'R17',
  'R18',
  'R19',
  'R20',
  'R21',
  'R22',
  'R23',
  'R24',
  'R25',
  'R26',
  'R27',
  'R28',
  'R30',
  'R31',
  'R32',
  'R33',
  'R34',
];

/** The size of `pending` when it was last changed. Lower it when a rule leaves; it never grows. */
const PENDING_CEILING = 32;

// This file is left out: its planted snippets are not tests.
const srcTests = import.meta.glob(['../**/*.test.ts', '!./rule-coverage.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const apiTests = import.meta.glob(['../../api/**/*.test.js'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** Rule ids from the `**R<n>.` headings in §3, in document order. */
const ruleIds = (text: string) => [...text.matchAll(/^\*\*(R\d+)\./gm)].map(m => m[1]);

/** The text without `//` line comments and `/* … *\/` blocks (strings are kept: titles are strings). */
const withoutComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/**
 * Rule ids that start the title of a test that runs: `it(` or `test(` (also `.only`, `.concurrent`)
 * and the title call after `it.each(…)` / `test.each(…)`. Not `.todo`, `.skip`, `.skipIf` or `describe`.
 */
function coveredIds(text: string): Set<string> {
  const code = withoutComments(text);
  const direct = /\b(?:it|test)(?:\.(?:only|concurrent))*\(\s*['"`](R\d+)[\s:]/g;
  const each = /\b(?:it|test)(?:\.(?:only|concurrent))*\.each\([\s\S]*?\)\(\s*['"`](R\d+)[\s:]/g;
  return new Set([...code.matchAll(direct), ...code.matchAll(each)].map(m => m[1]));
}

/** What is wrong with coverage, as messages. Empty when every rule is tested or pending. */
function coverageProblems(ids: string[], covered: Set<string>, pendingIds: string[]): string[] {
  const problems: string[] = [];
  for (const id of ids) {
    if (!covered.has(id) && !pendingIds.includes(id)) problems.push(`${id} has no test and is not pending`);
  }
  for (const id of pendingIds) {
    if (!ids.includes(id)) problems.push(`${id} is pending but is not a rule in §3`);
    else if (covered.has(id)) problems.push(`${id} has a test now, so take it off pending`);
  }
  if (new Set(pendingIds).size !== pendingIds.length) problems.push('pending lists an id twice');
  return problems;
}

describe('AD-18 the coverage checker', () => {
  it('counts titles of it, test and it.each', () => {
    const text = [
      "it('R91 a test', () => {});",
      'test(`R92: a test`, () => {});',
      "it.only('R93 only', () => {});",
      "it.each([1, 2])('R94 case %s', () => {});",
      "it('R960 is not R96 ', () => {});",
    ].join('\n');
    expect([...coveredIds(text)].sort()).toEqual(['R91', 'R92', 'R93', 'R94', 'R960']);
  });

  it('does not count todo, skip, describe, comments or a title that does not start with the id', () => {
    const text = [
      "it.todo('R81 not built yet');",
      "it.skip('R82 skipped', () => {});",
      "describe('R83 a group of todos', () => { it.todo('x'); });",
      "describe.skip('R84 a skipped group', () => {});",
      "// it('R85 commented out', () => {});",
      "/* it('R86 in a block comment', () => {}); */",
      "it('Rule R87 is not at the start', () => {});",
      "test.skipIf(true)('R88 skipped by a condition', () => {});",
    ].join('\n');
    expect([...coveredIds(text)]).toEqual([]);
  });

  it('fails on a rule with no test that is not pending', () => {
    expect(coverageProblems(['R91', 'R92'], new Set(['R91']), [])).toEqual(['R92 has no test and is not pending']);
  });

  it('fails on a pending rule that now has a test, so the list shrinks', () => {
    expect(coverageProblems(['R91'], new Set(['R91']), ['R91'])).toEqual([
      'R91 has a test now, so take it off pending',
    ]);
  });

  it('fails on a pending id that is not a rule, and on a duplicate', () => {
    expect(coverageProblems(['R91'], new Set(['R91']), ['R99', 'R99'])).toEqual([
      'R99 is pending but is not a rule in §3',
      'R99 is pending but is not a rule in §3',
      'pending lists an id twice',
    ]);
  });
});

describe('AD-18 every rule in simulation-rules.md has a test or is pending', () => {
  const ids = ruleIds(rules);
  const covered = new Set([...Object.values(srcTests), ...Object.values(apiTests)].flatMap(t => [...coveredIds(t)]));

  it('reads the rules and the test files of src and api', () => {
    expect(ids.length).toBeGreaterThanOrEqual(34);
    expect(Object.keys(srcTests).length).toBeGreaterThan(10);
    expect(Object.keys(apiTests).length).toBeGreaterThan(0);
  });

  it('no rule is untested, and pending holds only untested rules', () => {
    expect(coverageProblems(ids, covered, pending)).toEqual([]);
  });

  it('pending never grows', () => {
    expect(pending.length).toBeLessThanOrEqual(PENDING_CEILING);
  });
});
