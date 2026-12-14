// The client copy of the contract (src/ai/contract.ts) must stay in step with this one (AD-13).
import { describe, expect, it } from 'vitest';
import { ADVISER_PATH, CLIENT_LIMITS, STATUS_PATH } from '../../src/ai/contract.ts';
import { contextFactsFor } from '../../src/ai/facts.ts';
import { suggest } from '../../src/engine/adviser/suggest.ts';
import { reduce, start } from '../../src/engine/playthrough.ts';
import { finished } from '../../test/finish.ts';
import { LIMITS, parseRequest } from './contract.js';

// R3 follow-up F13 (review 2026-12-14): the client's largest fact list must pass the server's own limit, read from
// LIMITS and not from a copy of the number.
describe('the whole plan in stage 3 fits the server limit on facts', () => {
  it('a real stage 3 fact list is accepted, and one fact over the limit is rejected', () => {
    let state = start({ seed: 115, difficulty: 'medium' });
    state = reduce(state, { type: 'setSystem', at: 0, system: 'steel' });
    state = reduce(state, { type: 'setFloors', at: 0, floors: 7 });
    for (const r of suggest(state, 'tidsplan'))
      state = reduce(state, { type: 'setDuration', at: 0, part: r.subject, weeks: Number(r.values.weeks) });
    for (const r of suggest(state, 'risiko')) {
      if (r.subject === 'reserve') {
        state = reduce(state, { type: 'setReserveWeeks', at: 0, weeks: Number(r.values.weeks) });
        state = reduce(state, { type: 'setReserveCost', at: 0, cost: Number(r.values.cost) });
      } else state = reduce(state, { type: 'setResponse', at: 0, risk: r.subject, response: r.values.response });
    }
    const facts = contextFactsFor(finished(reduce(state, { type: 'approvePlan', at: 0 })), 'debrief');
    expect(facts.length).toBeGreaterThan(100);
    expect(facts.length).toBeLessThanOrEqual(LIMITS.facts);
    const body = { v: 1, playthroughId: 'p', step: 'debrief', question: 'Hvorfor?', history: [], facts };
    expect(parseRequest(body)?.facts).toHaveLength(facts.length);
    const filler = Array.from({ length: LIMITS.facts + 1 - facts.length }, (_, i) => ({
      id: `x${i}`,
      label: 'x',
      value: 'x',
    }));
    expect(parseRequest({ ...body, facts: [...facts, ...filler] })).toBeNull();
  });
});

describe('AD-13 the client contract mirrors the server contract', () => {
  it('AD-13 question length, history length and calls per playthrough are the same on both sides', () => {
    expect(CLIENT_LIMITS.questionChars).toBe(LIMITS.questionChars);
    expect(CLIENT_LIMITS.historyItems).toBe(LIMITS.historyItems);
    expect(CLIENT_LIMITS.callsPerPlaythrough).toBe(LIMITS.callsPerPlaythrough);
  });

  it('AD-14 the server gives up on the model before the client aborts', () => {
    expect(LIMITS.modelTimeoutMs).toBeLessThan(CLIENT_LIMITS.timeoutMs);
  });

  it('AD-13 the client calls the two routes under api/adviser', () => {
    expect([STATUS_PATH, ADVISER_PATH]).toEqual(['/api/adviser/status', '/api/adviser']);
  });
});

describe('story 3.17: retry in the request', () => {
  const base = {
    v: 1,
    playthroughId: 'p',
    step: 'tidsplan',
    question: 'Hvor lang tid tar råbygget?',
    history: [],
    facts: [{ id: 'frameWeeks', label: 'Råbygg', value: '18 uker' }],
  };

  it('the client sends within the server limits', () => {
    expect(CLIENT_LIMITS.retryFigures).toBe(LIMITS.retryFigures);
    expect(CLIENT_LIMITS.retryFigureChars).toBe(LIMITS.retryFigureChars);
    expect(CLIENT_LIMITS.retryAnswerChars).toBe(LIMITS.retryAnswerChars);
    expect(CLIENT_LIMITS.historyChars).toBe(LIMITS.historyChars);
  });

  it('a request without retry has none; a valid retry is kept', () => {
    expect(parseRequest(base)).not.toHaveProperty('retry');
    const retry = { figures: ['12,5'], answer: 'Råbygget tar 12,5 uker.' };
    expect(parseRequest({ ...base, retry })?.retry).toEqual(retry);
  });

  it.each([
    ['no figures', { figures: [], answer: 'x' }],
    ['too many figures', { figures: Array(11).fill('1'), answer: 'x' }],
    ['a figure too long', { figures: ['1'.repeat(21)], answer: 'x' }],
    ['an answer too long', { figures: ['1'], answer: 'x'.repeat(2001) }],
    ['not an object', 'retry'],
  ])('a malformed retry (%s) makes the request invalid', (_, retry) => {
    expect(parseRequest({ ...base, retry })).toBeNull();
  });
});
