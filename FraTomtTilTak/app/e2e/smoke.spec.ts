import { expect, test } from '@playwright/test';
import { expectNoSeriousA11y, watchErrors } from './helpers';

test('landing page loads without errors and passes axe', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.locator('a[href="spill/"]').first()).toBeVisible();
  await expectNoSeriousA11y(page);
  expect(errors).toEqual([]);
});

test('the landing page link "Start spillet" opens the start screen at /spill/', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'Start spillet' }).first().click();
  await expect(page).toHaveURL(/\/spill\/$/);
  if (isMobile) {
    // The game needs a desktop screen; a phone gets the notice instead of the start screen.
    await expect(page.locator('.desktop-notice')).toBeVisible();
  } else {
    await expect(page.locator('[data-action="start"]')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('an old ?ramme link is replaced by /spill/ with its other parameters', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?ramme&seed=115');
  await expect(page).toHaveURL(/\/spill\/\?seed=115$/);
  await expect(page.locator('[data-action="start"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('the frame starts a playthrough with a fixed seed and passes axe', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  // The low 3D step (story 2.12): headless Chromium draws WebGL in software, and this test is about the
  // flow and axe, not the 3D card (e2e/city.spec.ts).
  await page.goto('/spill/?seed=1&kvalitet=lav');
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
