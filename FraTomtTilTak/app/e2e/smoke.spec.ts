import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** Collects uncaught errors and console errors while a test runs. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/**
 * Fails on axe violations with impact serious or critical, except the rule ids in `known`.
 * Use `known` only for a violation logged as an open issue; take it off the list when it is fixed, so it cannot
 * come back. Minor and moderate violations are left to review.
 */
async function expectNoSeriousA11y(page: Page, known: string[] = []): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations
    .filter(v => (v.impact === 'serious' || v.impact === 'critical') && !known.includes(v.id))
    .map(v => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map(n => n.target.join(' ')).join(', ')}`);
  expect(serious, serious.join('\n')).toEqual([]);
}

// The adviser status route (/api) is not served by Vite, so its 404 is expected locally.
const real = (errors: string[]) => errors.filter(e => !e.includes('404'));

test('landing page loads without errors and passes axe', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.locator('a[href="spill/"]').first()).toBeVisible();
  await expectNoSeriousA11y(page);
  expect(errors).toEqual([]);
});

test('the static prototype under /spill/ loads without errors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/spill/');
  await expect(page.locator('body')).not.toBeEmpty();
  expect(errors).toEqual([]);
});

test('the frame starts a playthrough with a fixed seed and passes axe', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  // The low 3D step (story 2.12): headless Chromium draws WebGL in software, and this test is about the
  // flow and axe, not the 3D card (e2e/city.spec.ts).
  await page.goto('/?ramme&seed=1&kvalitet=lav');
  if (isMobile) {
    // The game needs a desktop screen; a phone gets the notice instead of the start screen.
    await expect(page.locator('.desktop-notice')).toBeVisible();
    await expect(page.locator('[data-action="start"]')).toBeHidden();
  } else {
    await expectNoSeriousA11y(page);
    await page.locator('[data-action="start"]').click();
    await expect(page.locator('[data-action="start"]')).toHaveCount(0);
    await expectNoSeriousA11y(page);
  }
  expect(real(errors)).toEqual([]);
});
