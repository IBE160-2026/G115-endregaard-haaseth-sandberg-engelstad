import { describe, expect, it } from 'vitest';
import type { Step } from '../engine/playthrough';
import { isOffTopic, nearestPrepared, PREPARED, type PreparedAnswer } from './prepared';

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

describe('isOffTopic (story 3.6)', () => {
  it('is true when the question shares no word over 2 letters with any question or keyword', () => {
    expect(isOffTopic('Hvem vant fotballkampen?', answers)).toBe(true);
    expect(isOffTopic('', answers)).toBe(true);
    // Words of 2 letters or fewer do not count, as in nearestPrepared.
    expect(isOffTopic('Er du ok?', answers)).toBe(true);
  });
  it('is false when a question or a keyword shares a word, on any step', () => {
    expect(isOffTopic('Hvorfor tar råbygget så lang tid?', answers)).toBe(false);
    expect(isOffTopic('overtid', answers)).toBe(false);
    expect(isOffTopic('reserve', answers)).toBe(false);
  });
  it('over the content list: every chip question is on topic, a football question is not', () => {
    for (const answer of PREPARED) expect(isOffTopic(answer.question, PREPARED)).toBe(false);
    expect(isOffTopic('hvem vant fotballkampen?', PREPARED)).toBe(true);
  });
  it.each(['Hva er klokka?', 'Hvordan blir været i morgen?', 'Hvor ligger Paris?'])(
    'common question words do not count: «%s» is off topic',
    question => {
      expect(isOffTopic(question, PREPARED)).toBe(true);
      // nearestPrepared still counts them.
      expect(nearestPrepared(question, 'konsept', PREPARED)).not.toBeNull();
    },
  );
  it.each([
    'Hva er rigg og drift?',
    'Hvor stor reserve trenger jeg?',
    'Hva koster en ekstra uke?',
    'Hvorfor er det en høydegrense?',
  ])('a real question that starts with a question word is on topic: «%s»', question => {
    expect(isOffTopic(question, PREPARED)).toBe(false);
  });
});
