// The client copy of the contract (src/ai/contract.ts) must stay in step with this one (AD-13).
import { describe, expect, it } from 'vitest';
import { ADVISER_PATH, CLIENT_LIMITS, STATUS_PATH } from '../../src/ai/contract.ts';
import { LIMITS } from './contract.js';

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
