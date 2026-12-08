import { expect, test } from '@playwright/test';
import { expectNoSeriousA11y, watchErrors } from './helpers';

// The walk-around prototype (story 4.12) on its own page. Software WebGL in CI is too slow for a walk, so
// this checks the page without 3D: it must say so plainly, with no errors. site.test.ts covers the walking.
test.use({ launchOptions: { args: ['--disable-3d-apis'] } });

test('the site page says plainly when 3D is not available', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/byggeplass.html');
  await expect(page.getByRole('status')).toHaveText('Byggeplassen kan ikke vises i 3D på denne maskinen.');
  await expectNoSeriousA11y(page);
  expect(errors).toEqual([]);
});
