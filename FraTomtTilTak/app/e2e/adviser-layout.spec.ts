import { expect, type Page, test } from '@playwright/test';
import { watchErrors } from './helpers';

// Story 3.11: at the smallest supported window, 1280 × 720, the adviser sits under the 3D card (the Gantt card
// in Tidsplan) with its chips and input on screen, and the page itself does not scroll. The game is desktop only.
test.skip(({ isMobile }) => isMobile, 'the game shows a desktop notice on phones');
test.use({ viewport: { width: 1280, height: 720 }, launchOptions: { args: ['--disable-3d-apis'] } });

/** The adviser's chips and input are in the viewport, and the page is no taller than the window. */
async function expectAdviserOnScreen(page: Page): Promise<void> {
  await expect(page.locator('[data-region="adviser-chips"] .adviser-chip').first()).toBeInViewport();
  await expect(page.locator('#adviser-question')).toBeInViewport();
  await expect(page.locator('[data-action="ask"]')).toBeInViewport();
  const fits = await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight);
  expect(fits).toBe(true);
}

test('at 1280 × 720 the adviser is on screen under the 3D card in Konsept and Tidsplan', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?ramme&seed=115');
  await page.locator('[data-action="start"]').click();
  await page.locator('[data-action="meetingSkip"]').click();

  // Konsept: the 3D card with its footer above the adviser.
  await expect(page.locator('[data-region="view3d"] .view-footer')).toBeVisible();
  await expectAdviserOnScreen(page);

  // Tidsplan: the Gantt card takes the 3D card's place.
  await page.locator('[data-action="conceptNext"]').click();
  await expect(page.locator('[data-region="gantt"]')).toBeVisible();
  await expectAdviserOnScreen(page);
  expect(errors).toEqual([]);
});
