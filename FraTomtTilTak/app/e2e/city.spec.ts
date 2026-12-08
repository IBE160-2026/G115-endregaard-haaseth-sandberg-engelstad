import { expect, type Page, test } from '@playwright/test';

// Story 2.12: the city block loads after the plain scene and is an extra; it moves (camera, people and
// cars) unless the student asks for reduced motion. The game needs a desktop screen.
test.skip(({ isMobile }) => isMobile, 'the 3D card is desktop only');
// WebGL runs in software in headless Chromium, so the 3D card needs more than the default 30 s.
test.setTimeout(120_000);
// One at a time, so software WebGL does not starve the other test files running beside them.
test.describe.configure({ mode: 'serial' });

/**
 * Opens Konsept with a fixed seed on the low quality step (no automatic drop): headless Chromium draws
 * WebGL in software, and the high step takes over 30 s per screenshot there. People and cars (high
 * step only) are covered by city.test.ts and the manual test plan.
 */
async function openKonsept(page: Page): Promise<void> {
  await page.goto('/spill/?seed=1&kvalitet=lav');
  await page.locator('[data-action="start"]').click();
  await page.locator('[data-action="meetingSkip"]').click();
  await expect(page.locator('.view-stage[data-mode="3d"] canvas')).toBeVisible({ timeout: 30_000 });
}

/** True when two screenshots of the 3D canvas, half a second apart, are identical. */
async function stillFrame(page: Page): Promise<boolean> {
  const canvas = page.locator('.view-stage canvas');
  const a = await canvas.screenshot();
  await page.waitForTimeout(500);
  const b = await canvas.screenshot();
  return a.equals(b);
}

test('a city file that fails to load leaves the plain scene, without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/models/**', route => route.abort());
  await openKonsept(page);
  await page.waitForTimeout(3_000);
  await expect(page.locator('.view-stage')).toHaveAttribute('data-mode', '3d');
  expect(errors).toEqual([]);
});

test('the camera moves', async ({ page }) => {
  await openKonsept(page);
  await expect.poll(() => stillFrame(page), { timeout: 60_000, intervals: [1_000] }).toBe(false);
});

test('under reduced motion the scene stands still once the city has loaded', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openKonsept(page);
  await expect.poll(() => stillFrame(page), { timeout: 60_000, intervals: [1_000] }).toBe(true);
});
