import { describe, expect, it } from 'vitest';
import type { Step } from '../engine/playthrough';
import { nearestPrepared, PREPARED, type PreparedAnswer } from './prepared';

const a = (id: string, step: Step, question: string, keywords?: string[]): PreparedAnswer => ({
  id,
  step,
  question,
  keywords,
  render: () => id,
  basis: 'Grunnlag: en test.',
});
const answers = [
  a('reserve', 'risiko', 'Hvor stor reserve trenger jeg?'),
  a('frame', 'tidsplan', 'Hvor lang tid tar råbygget?'),
  a('crew', 'tidsplan', 'Hjelper det med flere arbeidere?', ['mannskap', 'overtid']),
];

describe('nearestPrepared', () => {
  it('picks the answer with the most shared words', () => {
    expect(nearestPrepared('Hvorfor tar råbygget så lang tid?', 'tidsplan', answers)?.id).toBe('frame');
  });
  it('matches on keywords', () => {
    expect(nearestPrepared('Bør jeg bruke overtid?', 'tidsplan', answers)?.id).toBe('crew');
  });
  it('can pick an answer from another step when it matches better', () => {
    expect(nearestPrepared('Hvor stor reserve?', 'tidsplan', answers)?.id).toBe('reserve');
  });
  it("with no overlap, gives the current step's first answer", () => {
    expect(nearestPrepared('Hva er favorittfargen din?', 'tidsplan', answers)?.id).toBe('frame');
  });
  it('returns null when there are no answers', () => {
    expect(nearestPrepared('Hei', 'tidsplan', [])).toBeNull();
  });
});

describe('nearestPrepared over the content list (story 3.5)', () => {
  it('finds each chip by its own question, on its own step', () => {
    for (const answer of PREPARED) expect(nearestPrepared(answer.question, answer.step, PREPARED)?.id).toBe(answer.id);
  });
  it('finds a term chip by the term', () => {
    expect(nearestPrepared('Hva er rigg og drift egentlig?', 'risiko', PREPARED)?.id).toBe('term-riggOgDrift');
  });
});
