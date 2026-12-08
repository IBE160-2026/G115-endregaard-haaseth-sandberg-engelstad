import { describe, expect, it } from 'vitest';
import { ADVISER_TERMS, TERMS } from '../content/terms';
import { STEP_ORDER, start } from '../engine/playthrough';
import { contextFactsFor, factsFor } from './facts';
import { termFacts } from './termFacts';

/** The server's limits (api/_lib/contract.js LIMITS; src may not import api, see architecture.test.ts). */
const LIMITS = { facts: 100, factChars: 200 };

describe('the term explanations as facts (story 3.16)', () => {
  it('one fact per term, the popover text word for word, then the five words only Rådgiver explains', () => {
    const facts = termFacts();
    expect(facts).toHaveLength(13);
    expect(facts.find(f => f.id === 'term.riggOgDrift')).toEqual({
      id: 'term.riggOgDrift',
      label: 'Begrep: Rigg og drift',
      value: TERMS.riggOgDrift.explanation,
    });
    for (const id of ['aksepter', 'reduser', 'overfor', 'unnga', 'milepael'] as const)
      expect(facts.find(f => f.id === `term.${id}`)?.value).toBe(ADVISER_TERMS[id].explanation);
  });

  it('the new explanations follow the content rules: "du", no figures, no exclamation marks', () => {
    for (const t of Object.values(ADVISER_TERMS)) {
      expect(t.explanation).not.toMatch(/[0-9!]/);
      expect(t.explanation).toMatch(/\b(du|deg)\b/i);
    }
  });

  it('transfer moves the cost but not the delay (R11)', () => {
    expect(ADVISER_TERMS.overfor.explanation).toMatch(/Forsinkelsen rammer deg likevel/);
  });

  it('every step carries all of them, and the request stays inside the contract limits', () => {
    const state = start({ seed: 115, difficulty: 'medium' });
    for (const step of STEP_ORDER) {
      const facts = factsFor(state, step);
      expect(facts.filter(f => f.id.startsWith('term.'))).toHaveLength(13);
      expect(
        contextFactsFor(state, step).filter(f => f.id.startsWith('term.')),
        step,
      ).toHaveLength(13);
      expect(facts.length).toBeLessThanOrEqual(LIMITS.facts);
      for (const f of facts)
        expect(Math.max(f.label.length, f.value.length), f.id).toBeLessThanOrEqual(LIMITS.factChars);
    }
  });
});
