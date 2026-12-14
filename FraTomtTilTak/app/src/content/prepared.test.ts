import { describe, expect, it } from 'vitest';
// A test may read the facts from ai/ (the spine arrows bind sources, not tests).
import { factsFor } from '../ai/facts';
import { suggest } from '../engine/adviser/suggest';
import { warn } from '../engine/adviser/warn';
import type { Part, Response, Risk } from '../engine/data/params';
import { type Command, reduce, STEP_ORDER, start } from '../engine/playthrough';
import { finished } from '../../test/finish';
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
  it('stage 2 has its own five chips, the last the critical-path term (stage 2 polish, R1 follow-up F5)', () => {
    expect(chipsFor('bygging').map(c => c.question)).toEqual([
      'Hva betyr prognosen?',
      'Hva er reserven til?',
      'Hva gjør jeg når en hendelse kommer?',
      'Hva har skjedd, og hva fører valgene til?',
      'Hva er kritisk linje?',
    ]);
    expect(preparedById('term-kritiskLinje-bygging')?.render([])).toBe(TERMS.kritiskLinje.explanation);
  });

  it('stage 3 has its own three chips, and none of stage 2’s', () => {
    expect(chipsFor('debrief').map(c => c.question)).toEqual([
      'Hvorfor endte jeg der jeg endte?',
      'Hva betydde mest?',
      'Hvor godt fulgte jeg rådene dine?',
    ]);
    for (const c of chipsFor('bygging')) expect(chipsFor('debrief')).not.toContain(c);
  });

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

describe('every non-term answer teaches (story 3.11)', () => {
  const fresh = start({ seed: 115, difficulty: 'medium' });
  // Two open warnings: interior far over its reference, and a reserve of zero weeks and zero cost.
  const commands: Command[] = [
    { type: 'setDuration', at: 0, part: 'interior', weeks: 30 },
    { type: 'setReserveWeeks', at: 0, weeks: 0 },
    { type: 'setReserveCost', at: 0, cost: 0 },
  ];
  const warned = commands.reduce(reduce, fresh);
  // Seven floors: konsept-lonner's branch at the height limit.
  const atLimit = reduce(fresh, { type: 'setFloors', at: 0, floors: 7 });
  const taught = PREPARED.filter(a => !a.id.startsWith('term-'));
  // Stage 2's answers read the run, so they need an approved plan (stage 2 polish).
  const approved = (() => {
    let state = fresh;
    for (const r of suggest(state, 'tidsplan'))
      state = reduce(state, { type: 'setDuration', at: 0, part: r.subject as Part, weeks: Number(r.values.weeks) });
    for (const r of suggest(state, 'risiko'))
      state =
        r.subject === 'reserve'
          ? [
              { type: 'setReserveWeeks', at: 0, weeks: Number(r.values.weeks) } as const,
              { type: 'setReserveCost', at: 0, cost: Number(r.values.cost) } as const,
            ].reduce(reduce, state)
          : reduce(state, {
              type: 'setResponse',
              at: 0,
              risk: r.subject as Risk['id'],
              response: r.values.response as Response,
            });
    return reduce(state, { type: 'approvePlan', at: 0 });
  })();
  // Stage 3's answers read the debrief, so they need a finished run. Its branches a real run rarely reaches (no
  // advice followed, no advice at all, no ranked decision) are rendered from its facts with one value swapped.
  const done = factsFor(finished(approved), 'debrief');
  const swapped = (id: string) => done.map(f => (f.id === id ? { ...f, value: 'nei' } : f));
  const debriefFacts = [done, swapped('trust.anyFollowed'), swapped('trust.any'), swapped('impact.any')];
  /** Each answer as the student reads it, on a fresh plan and on one with open warnings. */
  const texts = taught.flatMap(a =>
    [
      ...new Set(
        a.step === 'debrief'
          ? debriefFacts.map(facts => a.render(facts))
          : (a.step === 'bygging' ? [approved] : [fresh, warned, atLimit]).map(state =>
              a.render(factsFor(state, a.step)),
            ),
      ),
    ].map(t => [a.id, t] as const),
  );

  // R3 follow-up F13 added konsept-billigst and risiko-tiltak.
  it('covers every answer that teaches: the ones konsept-lonner set the pattern for, itself, and the two from F13', () => {
    expect(taught).toHaveLength(22);
    expect(warn(warned).length).toBeGreaterThan(1);
  });

  it.each(texts)('%s gives a reason («fordi» or «derfor»)', (_id, text) => {
    expect(text).toMatch(/\b(fordi|[Dd]erfor)\b/);
  });

  it.each(texts)('%s ends with what to weigh, or a question', (_id, text) => {
    const last =
      text
        .trim()
        .split(/(?<=[.?!])\s+(?=[A-ZÆØÅ])/)
        .at(-1) ?? '';
    expect(last).toMatch(/\?$|\bveie\b/);
  });

  // Two answers are longer: konsept-lonner, the model, walks through a full calculation, and tidsplan-referanse
  // carries story 3.10's reason for each duration and two reference projects. The open warnings' own texts are
  // quoted into leggFrem-varsler and do not count.
  const long: Record<string, number> = { 'konsept-lonner': 190, 'tidsplan-referanse': 230 };
  const quoted = factsFor(warned, 'leggFrem').filter(f => f.id.startsWith('warning.'));
  it.each(texts.filter(([id]) => !(id in long)))(
    '%s is a short lesson: about sixty to a hundred and thirty words',
    (_id, text) => {
      const own = quoted.reduce((t, f) => t.replace(f.value, ''), text).trim();
      const words = own.split(/\s+/).length;
      expect(words).toBeGreaterThanOrEqual(60);
      expect(words).toBeLessThanOrEqual(130);
    },
  );

  it.each(texts.filter(([id]) => id in long))('%s stays within its longer ceiling', (id, text) => {
    expect(text.split(/\s+/).length).toBeLessThanOrEqual(long[id]);
  });

  it('runs konsept-lonner through both branches: below and at the height limit', () => {
    expect(texts.filter(([id]) => id === 'konsept-lonner')).toHaveLength(2);
  });

  // The templates name laws in words. A section number may only come from a fact (story 3.10's permit reason).
  it('names laws in words and never by section number in a template', () => {
    const templates = taught.map(a => a.render.toString()).join(' ');
    expect(templates).toContain('plan- og bygningsloven');
    expect(templates).not.toMatch(/§/);
  });
});

describe('the floors chip follows the engine', () => {
  it('«Hvorfor maks … etasjer?» names the most floors the height limit allows', () => {
    const facts = factsFor(start({ seed: 115, difficulty: 'medium' }), 'konsept');
    const label = preparedById('konsept-etasjer')!.question;
    expect(label).toBe(`Hvorfor maks ${factValue(facts, 'maxFloors')} etasjer?`);
  });
});
