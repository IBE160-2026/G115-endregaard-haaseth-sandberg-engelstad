import { expect, test } from '@playwright/test';
import { expectNoSeriousA11y, watchErrors } from './helpers';

test('landing page loads without errors and passes axe', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.locator('a[href="?spill"]').first()).toBeVisible();
  await expectNoSeriousA11y(page);
  expect(errors).toEqual([]);
});

test('"Start spillet" on the landing page opens the real game (retro A5)', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.locator('.cta a[href="?spill"]').click();
  // A phone gets the desktop notice instead of the start screen (as in the frame test below).
  await expect(page.locator(isMobile ? '.desktop-notice' : '[data-action="start"]')).toBeVisible();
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
  expect(errors).toEqual([]);
});
