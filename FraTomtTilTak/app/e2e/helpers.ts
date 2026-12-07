import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * Collects uncaught errors and console errors while a test runs. The adviser status route (/api) is not served by
 * Vite, so its 404 is expected locally and left out.
 */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => {
    if (m.type() === 'error' && !m.text().includes('404')) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/**
 * Fails on axe violations with impact serious or critical, except the rule ids in `known`.
 * Use `known` only for a violation logged as an open issue; take it off the list when it is fixed, so it cannot
 * come back. Minor and moderate violations are left to review.
 */
export async function expectNoSeriousA11y(page: Page, known: string[] = []): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations
    .filter(v => (v.impact === 'serious' || v.impact === 'critical') && !known.includes(v.id))
    .map(v => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map(n => n.target.join(' ')).join(', ')}`);
  expect(serious, serious.join('\n')).toEqual([]);
}
