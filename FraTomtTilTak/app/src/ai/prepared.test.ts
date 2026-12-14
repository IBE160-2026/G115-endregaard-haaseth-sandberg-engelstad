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

describe('story 2.13 free text about one more floor', () => {
  it.each([
    'jo, men hvis 1 ekstra etasje koster 1 million, vil jo det være veldig gunstig med tanke på å selge eller leie ut, sant?',
    'Lønner det seg å bygge en etasje til?',
    'hvor mange etasjer bør jeg velge i forhold til byggekostnad og salg?',
  ])('«%s» gets the floor calculation, not the off-topic answer', question => {
    expect(isOffTopic(question, PREPARED)).toBe(false);
    expect(nearestPrepared(question, 'konsept', PREPARED)?.id).toBe('konsept-lonner');
  });
});

describe('free text about the goals on Oppdrag (2026-12-13)', () => {
  it.each([
    ['Hva betyr målet for kostnad?', 'oppdrag-maal'],
    ['Hva betyr målet for tid?', 'oppdrag-maal'],
    ['Hva er kostnadsmålet?', 'oppdrag-maal'],
    ['Hva betyr MNOK?', 'term-mnok'],
    ['Hva skal jeg gjøre i stage 1?', 'oppdrag-steg'],
  ])('«%s» gets %s', (question, id) => {
    expect(nearestPrepared(question, 'oppdrag', PREPARED)?.id).toBe(id);
  });

  it.each([
    ['Hva er forventet kostnad?', 'risiko', 'risiko-forventet'],
    ['Hvor lang tid tar råbygget?', 'tidsplan', null],
  ])('«%s» on %s stays on its own step', (question, step, id) => {
    const found = nearestPrepared(question, step, PREPARED);
    expect(found?.step).toBe(step);
    if (id) expect(found?.id).toBe(id);
  });
});

describe('«Hva betyr X?» does not reach a term chip on «hva betyr» alone (2026-12-13)', () => {
  it('content words win over filler words', () => {
    const own = [a('term', 'oppdrag', 'Hva betyr MNOK?'), a('goal', 'oppdrag', 'Hva er målene?', ['kostnad'])];
    expect(nearestPrepared('Hva betyr kostnad?', 'oppdrag', own)?.id).toBe('goal');
  });

  // Off topic, so ui/adviser.ts steers back to the step instead of showing the MNOK or %BYA chip.
  it.each(['Hva betyr margin?', 'Hva betyr fristen?', 'Hva betyr omfang?'])('«%s» is off topic', question => {
    expect(isOffTopic(question, PREPARED)).toBe(true);
  });

  it.each([
    ['Hva betyr reserven?', 'oppdrag', 'term-reserve'],
    ['Hva betyr reserven?', 'risiko', 'term-reserve'],
    ['Hva betyr MNOK?', 'konsept', 'term-mnok'],
    ['Hva betyr BRA?', 'oppdrag', 'term-bra'],
    ['Hva betyr %BYA?', 'konsept', 'term-bya'],
  ])('«%s» on %s still gets %s', (question, step, id) => {
    expect(nearestPrepared(question, step, PREPARED)?.id).toBe(id);
  });
});

describe('story 2.13 the new keywords leave the other Konsept answers in place', () => {
  it.each([
    ['Hvorfor kan jeg ikke bygge høyere enn sju etasjer?', 'konsept-etasjer'],
    ['Hva skiller bæresystemene?', 'konsept-system'],
    ['Hva betyr BRA?', 'term-bra'],
    ['Hva betyr %BYA?', 'term-bya'],
  ])('«%s» still gets %s', (question, id) => {
    expect(nearestPrepared(question, 'konsept', PREPARED)?.id).toBe(id);
  });
});
