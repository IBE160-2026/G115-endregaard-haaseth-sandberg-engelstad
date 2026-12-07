import { describe, expect, it } from 'vitest';
// A test may read the facts from ai/ (the spine arrows bind sources, not tests).
import { factsFor } from '../ai/facts';
import { STEP_ORDER, start } from '../engine/playthrough';
import { chipsFor, factValue, PREPARED, preparedById } from './prepared';
import { TERMS } from './terms';

/** The approved chip list (spec 3.5), per step: the chip labels in order. */
const CHIPS = {
  oppdrag: ['Hva er målene?', 'Hva skal jeg gjøre i stage 1?', 'Hva betyr MNOK?'],
  konsept: [
    'Hvorfor maks 7 etasjer?',
    'Hva skiller bæresystemene?',
    'Lønner det seg med én etasje til?',
    'Hva betyr %BYA?',
    'Hva er CLT?',
  ],
  tidsplan: [
    'Hvor kommer referansevarighetene fra?',
    'Når advarer du om et anslag?',
    'Hva koster en uke ekstra?',
    'Hva er kritisk linje?',
  ],
  risiko: [
    'Hvordan regnes forventet kostnad?',
    'Hvor stor reserve foreslår du?',
    'Hva er en reserve?',
    'Hva er rigg og drift?',
  ],
  leggFrem: ['Hva betyr båndene?', 'Hvilke varsler er åpne?', 'Hva skjer når jeg godkjenner?'],
};

const TERM_CHIPS = {
  oppdrag: ['mnok'],
  konsept: ['bya', 'clt'],
  tidsplan: ['kritiskLinje'],
  risiko: ['reserve', 'riggOgDrift'],
  leggFrem: [],
};

describe('prepared answers (story 3.5)', () => {
  it.each(STEP_ORDER)('%s has the approved 3–5 chips', step => {
    const chips = chipsFor(step);
    expect(chips.length).toBeGreaterThanOrEqual(3);
    expect(chips.length).toBeLessThanOrEqual(5);
    expect(chips.map(c => c.question)).toEqual(CHIPS[step]);
    expect(chips.filter(c => c.id.startsWith('term-')).map(c => c.id)).toEqual(TERM_CHIPS[step].map(t => `term-${t}`));
  });

  it('ids are unique, and each is found by id', () => {
    expect(new Set(PREPARED.map(a => a.id)).size).toBe(PREPARED.length);
    for (const a of PREPARED) expect(preparedById(a.id)).toBe(a);
    expect(preparedById('nope')).toBeUndefined();
  });

  it('no template holds a digit: every figure comes from a fact', () => {
    for (const a of PREPARED) {
      // Vitest names imports `__vite_ssr_import_3__`; that digit is not in the source.
      const source = a.render.toString().replace(/__vite_ssr_import_\d+__/g, '');
      expect(source, a.id).not.toMatch(/\d/);
      expect(a.basis, a.id).not.toMatch(/\d/);
    }
  });

  it('every basis is one "Grunnlag: …" line with no rule id', () => {
    for (const a of PREPARED) {
      expect(a.basis).toMatch(/^Grunnlag: [^.]+\.$/);
      expect(a.basis).not.toMatch(/\b(R\d+|FR-\d+|S\d+|NFR-\d+)\b/);
    }
  });

  it('a term chip answers with the popover text, word for word', () => {
    for (const [step, ids] of Object.entries(TERM_CHIPS)) {
      for (const id of ids as (keyof typeof TERMS)[]) {
        const a = preparedById(`term-${id}`)!;
        expect(a.step).toBe(step);
        expect(a.render([])).toBe(TERMS[id].explanation);
      }
    }
  });

  it('a missing fact throws', () => {
    expect(() => factValue([], 'targetWeek')).toThrow(/targetWeek/);
    for (const a of PREPARED.filter(x => !x.id.startsWith('term-') && x.id !== 'oppdrag-steg')) {
      expect(() => a.render([]), a.id).toThrow(/Missing fact/);
    }
  });
});

describe('the floors chip follows the engine', () => {
  it('«Hvorfor maks … etasjer?» names the most floors the height limit allows', () => {
    const facts = factsFor(start({ seed: 115, difficulty: 'medium' }), 'konsept');
    const label = preparedById('konsept-etasjer')!.question;
    expect(label).toBe(`Hvorfor maks ${factValue(facts, 'maxFloors')} etasjer?`);
  });
});
