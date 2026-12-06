// @vitest-environment jsdom
// Story 3.6: the free-text answer when no prepared answer fits renders the fixed line, not nothing.
import { describe, expect, it } from 'vitest';
import { BASIS, NO_PREPARED_ANSWER, PREPARED_CAPTION, PREPARED_LABEL } from '../content/adviser';
import { adviserMessageHtml } from './adviserWindow';

describe('adviserMessageHtml: a free-text svar without a prepared answer', () => {
  it('shows the fixed line, the "Forberedt svar" caption and a Grunnlag line', () => {
    const html = adviserMessageHtml({ kind: 'svar', answerId: null, facts: [], prepared: true });
    const li = document.createElement('ol');
    li.innerHTML = html;
    const item = li.querySelector<HTMLElement>('li.adviser-message')!;
    expect(item.dataset.kind).toBe('svar');
    expect(item.dataset.prepared).toBe('true');
    expect(item.querySelector('.adviser-message-label')?.textContent).toBe(PREPARED_LABEL);
    expect(item.textContent).toContain(PREPARED_CAPTION);
    expect(item.querySelector('.adviser-message-text')?.textContent).toBe(NO_PREPARED_ANSWER);
    expect(item.lastElementChild?.textContent).toBe(BASIS.prepared);
    expect(item.lastElementChild?.textContent).toMatch(/^Grunnlag: .+\.$/);
  });
});
