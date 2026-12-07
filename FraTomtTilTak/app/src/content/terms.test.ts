import { describe, expect, it } from 'vitest';
import { termPattern } from '../ui/terms';
import { TERM_IDS, TERMS } from './terms';

describe('term explanations (story 2.10)', () => {
  it('has the eight listed terms', () => {
    expect(TERM_IDS.map(id => TERMS[id].name)).toEqual([
      'BTA',
      'BRA',
      '%BYA',
      'Kritisk linje',
      'CLT',
      'Reserve',
      'Rigg og drift',
      'MNOK',
    ]);
  });

  it('explains each in at most two short sentences, without exclamation marks', () => {
    for (const id of TERM_IDS) {
      const { explanation, matches } = TERMS[id];
      expect(explanation.length).toBeGreaterThan(20);
      expect(explanation.length).toBeLessThanOrEqual(140);
      expect(explanation.split(/[.?]\s/).length).toBeLessThanOrEqual(2);
      expect(explanation).not.toContain('!');
      expect(explanation.endsWith('.')).toBe(true);
      expect(matches.length).toBeGreaterThan(0);
      expect(termPattern(id).test(TERMS[id].name), id).toBe(true);
    }
  });
});
