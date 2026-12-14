import { expect, type Page, test } from '@playwright/test';
import { approvePlanC, watchErrors } from './helpers';

// Fix 2026-12-13 (spec-fix-final-code-points.md): at 125 % Windows scaling a 1536 × 730 window cut off the
// stage 2 3D card's footer. The real case is the full walk bar (walk button, reset and help) once the site is
// open, so this test keeps the 3D view on and measures at the first event, "Forurenset grunn" (plan (c), seed 115).
// The medium step is fixed by the URL, as in walk.spec.ts: software WebGL is slow, and the automatic drop to the low
// step would take walking (and so the walk button) away. The window is resized there, so stage 1 is played once.
test.skip(({ isMobile }) => isMobile, 'the 3D card is desktop only');
// Software WebGL in headless Chromium: stage 1 takes longer than the default 30 s.
test.setTimeout(420_000);

/** The card's content is not cut (its footer is inside it), and the stage's height. */
async function measure(page: Page): Promise<{ cut: number; stage: number; footerInside: boolean }> {
  return page.locator('[data-region="view3d"]').evaluate(card => {
    const footer = card.querySelector<HTMLElement>('.view-footer');
    const stage = card.querySelector<HTMLElement>('.view-stage');
    const box = card.getBoundingClientRect();
    const f = footer?.getBoundingClientRect();
    return {
      cut: card.scrollHeight - card.clientHeight,
      stage: stage?.getBoundingClientRect().height ?? 0,
      footerInside: !!f && f.height > 0 && f.bottom <= box.bottom + 0.5 && f.top >= box.top,
    };
  });
}

test('stage 2: the 3D card keeps its footer and a usable stage from 1280 × 680 up', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1536, height: 730 });
  await approvePlanC(page, '/?ramme&seed=115&kvalitet=middels');
  await expect(page.locator('.view-stage[data-mode="3d"] canvas')).toBeVisible({ timeout: 60_000 });
  const startRun = page.locator('[data-action="startRun"]');
  await startRun.scrollIntoViewIfNeeded();
  await startRun.click();
  await expect(page.locator('[data-region="top-bar"]')).toContainText('Stadium 2 av 3');
  await page.locator('[data-action="skipToEvent"]').click();
  await expect(page.locator('.event-title')).toHaveText('Forurenset grunn', { timeout: 30_000 });
  // The site is open: the bar holds the walk button, the reset and the help line.
  await expect(page.locator('[data-part="walk-toggle"]')).toBeVisible();

  // Elisabeth's window at 125 %: the footer fully visible, and the stage at least 160 px.
  const at125 = await measure(page);
  expect(at125.footerInside).toBe(true);
  expect(at125.cut).toBeLessThanOrEqual(1);
  expect(at125.stage).toBeGreaterThanOrEqual(160);
  await expect(page.locator('[data-region="view3d"] .view-footer')).toBeInViewport({ ratio: 1 });

  for (const [width, height] of [
    [1440, 900],
    [1280, 680],
  ] as const) {
    await page.setViewportSize({ width, height });
    const m = await measure(page);
    expect(m.footerInside, `footer at ${width} × ${height}`).toBe(true);
    expect(m.cut, `cut at ${width} × ${height}`).toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});
