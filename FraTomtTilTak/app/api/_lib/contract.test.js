// The client copy of the contract (src/ai/contract.ts) must stay in step with this one (AD-13).
import { describe, expect, it } from 'vitest';
import { ADVISER_PATH, CLIENT_LIMITS, STATUS_PATH } from '../../src/ai/contract.ts';
import { LIMITS, parseRequest } from './contract.js';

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
