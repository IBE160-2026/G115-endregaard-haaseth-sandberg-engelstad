import { expect, type Locator, test } from '@playwright/test';
import { approvePlanC, watchErrors } from './helpers';

// Story 4.12, rest of the review (2026-12-11): walking in the real 3D view, with WebGL. The unit tests use a fake
// view, so this is the only test where view3d itself walks. Plan (c) with seed 115 stops at "Forurenset grunn" in
// week 12, when the site is open. The medium step is fixed by the URL, so the automatic drop never ends the walk.
test.skip(({ isMobile }) => isMobile, 'the 3D card is desktop only');
// Software WebGL in headless Chromium: stage 1 and the walk take longer than the default 30 s.
test.setTimeout(420_000);
test.describe.configure({ mode: 'serial' });

/** True when two boxes overlap. */
async function overlap(a: Locator, b: Locator): Promise<boolean> {
  const [x, y] = [await a.boundingBox(), await b.boundingBox()];
  if (!x || !y) return false;
  return x.x < y.x + y.width && y.x < x.x + x.width && x.y < y.y + y.height && y.y < x.y + x.height;
}

test('walking: the view moves, the event card stays beside it, Pause stays in reach, and Esc returns', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await approvePlanC(page, '/?ramme&seed=115&kvalitet=middels');
  await expect(page.locator('.view-stage[data-mode="3d"] canvas')).toBeVisible({ timeout: 60_000 });
  await page.locator('[data-action="startRun"]').click();
  const toggle = page.locator('[data-action="togglePlay"]');
  await expect(toggle).toHaveText('Pause');
  await toggle.click();
  await page.locator('[data-action="skipToEvent"]').click();
  const event = page.locator('.event-card');
  await expect(page.locator('.event-title')).toHaveText('Forurenset grunn', { timeout: 30_000 });

  // Walking starts at the hut door with focus on the stage; the event card is beside the view, never under it.
  const walk = page.locator('[data-part="walk-toggle"]');
  await expect(walk).toBeVisible();
  await walk.click();
  const frame = page.locator('.app-frame');
  const stage = page.locator('.view-stage');
  await expect(frame).toHaveClass(/is-walking/);
  await expect(stage).toBeFocused();
  await expect(event).toBeInViewport();
  expect(await overlap(event, page.locator('[data-region="view3d"]'))).toBe(false);

  // view3d walks: holding W moves the camera, so the picture changes.
  const canvas = stage.locator('canvas');
  const before = await canvas.screenshot();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(800);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(300);
  expect((await canvas.screenshot()).equals(before)).toBe(false);

  // A decision on the card while walking: walking goes on, and focus comes back to the stage.
  await page.locator('input[data-input="eventOption"]').first().check();
  await page.locator('[data-action="confirmChoice"]').click();
  await page.locator('[data-action="continueRun"]').click();
  await expect(frame).toHaveClass(/is-walking/);

  // Between events the run's panel stays beside the walk: Pause/Fortsett and the skip are visible and work.
  await expect(toggle).toBeInViewport();
  await expect(page.locator('[data-action="skipToEvent"]')).toBeInViewport();
  await expect(page.locator('[data-region="consequence"]')).toBeHidden();
  expect(await overlap(toggle, page.locator('[data-region="view3d"]'))).toBe(false);
  const label = await toggle.textContent();
  await toggle.click();
  await expect(toggle).not.toHaveText(label ?? '');

  // Esc on the stage returns to the overview, with focus on the button.
  await stage.focus();
  await page.keyboard.press('Escape');
  await expect(frame).not.toHaveClass(/is-walking/);
  await expect(walk).toBeFocused();
  expect(errors).toEqual([]);
});

// R3 follow-up F15 (Trond, 2026-12-14): on the low quality step the walk buttons vanished without a word. This is
// the only test where the real view (not a fake) reports that walking is off because of the quality step.
test('F15: on the low quality step both walk buttons show disabled, with the reason, and do not start a walk', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await approvePlanC(page, '/?ramme&seed=115&kvalitet=lav');
  await expect(page.locator('.view-stage[data-mode="3d"] canvas')).toBeVisible({ timeout: 60_000 });
  await page.locator('[data-action="startRun"]').click();
  await page.locator('[data-action="togglePlay"]').click();
  await page.locator('[data-action="skipToEvent"]').click();
  await expect(page.locator('.event-title')).toHaveText('Forurenset grunn', { timeout: 30_000 });

  const why = page.locator('[data-part="walk-blocked"]');
  await expect(why).toBeVisible();
  await expect(why).toContainText('laveste kvalitet');
  for (const name of ['walk-toggle', 'walk-cta']) {
    const button = page.locator(`[data-part="${name}"]`);
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await expect(button).toHaveAttribute('aria-describedby', (await why.getAttribute('id')) ?? '');
    await button.click({ force: true });
  }
  await expect(page.locator('.app-frame')).not.toHaveClass(/is-walking/);
  expect(errors).toEqual([]);
});
