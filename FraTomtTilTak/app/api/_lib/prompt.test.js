// The prompt (story 3.9, FR-17, AD-12): scenario, rules and approved facts, and no figure of its own.
import { describe, expect, it } from 'vitest';
import { SYSTEM_PROMPT, userMessage } from './prompt.js';

describe('SYSTEM_PROMPT', () => {
  it('holds the scenario: the client, the steps of stage one, stage two and the bands', () => {
    for (const piece of ['Oslo', 'konsept', 'tidsplan', 'risiko', 'leggFrem', 'Stage two', 'På mål', 'Klart over'])
      expect(SYSTEM_PROMPT).toContain(piece);
  });

  it('holds the rules: facts only, no other figures, reasons in basis, steer when off topic', () => {
    expect(SYSTEM_PROMPT).toContain('only on the approved facts');
    expect(SYSTEM_PROMPT).toContain('"basis"');
    expect(SYSTEM_PROMPT).toContain('"onTopic" to false');
  });

  it('has no digits, so every figure the model may write comes from the facts', () => {
    expect(SYSTEM_PROMPT).not.toMatch(/\d/);
  });
});

describe('userMessage', () => {
  it('carries the step, the approved facts, the history and the question', () => {
    const msg = userMessage({
      v: 1,
      playthroughId: 'p',
      step: 'tidsplan',
      question: 'Hvor lang tid tar råbygget?',
      history: [{ role: 'user', text: 'Hei' }],
      facts: [{ id: 'frame', label: 'Råbygg, referanse', value: '18 uker' }],
    });
    expect(msg).toContain('<step>tidsplan</step>');
    expect(msg).toContain('- Råbygg, referanse: 18 uker');
    expect(msg).toContain('Student: Hei');
    expect(msg).toContain('<question>Hvor lang tid tar råbygget?</question>');
  });
});
