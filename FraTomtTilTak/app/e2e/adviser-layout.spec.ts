import { expect, type Page, test } from '@playwright/test';
import { approvePlanC, watchErrors } from './helpers';

// Story 3.11: the adviser sits under the 3D card (the Gantt card in Tidsplan) with its chips and input on
// screen, and the page itself does not scroll. Narrow screens (2026-12-08): the same holds at the smallest
// supported window, 1024 × 600 (a laptop with display scaling), and nothing makes the page scroll sideways.
// The game is desktop only.
test.skip(({ isMobile }) => isMobile, 'the game shows a desktop notice on phones');
test.use({ launchOptions: { args: ['--disable-3d-apis'] } });

/** The page is no wider and no taller than the window. */
async function expectPageFits(page: Page): Promise<void> {
  const size = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
  }));
  expect(size.width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  expect(size.height).toBeLessThanOrEqual(page.viewportSize()?.height ?? 0);
}

/**
 * The 3D card's footer is never cut: whole when shown, and shown in a card of 250 px or more. Below that it gives
 * way when it does not fit (styles.css, `@container view-card`; here the drawing, as WebGL is off). `toBeVisible` alone passed with the footer cut by 20 px at 1280 × 600
 * (manual check 2026-12-13).
 */
async function expectFooterWhole(page: Page): Promise<void> {
  const { card, footer, shown } = await page.evaluate(() => {
    const c = document.querySelector('[data-region="view3d"]') as HTMLElement;
    const f = c.querySelector('.view-footer') as HTMLElement;
    const cr = c.getBoundingClientRect();
    const fr = f.getBoundingClientRect();
    return { card: cr, footer: { bottom: fr.bottom }, shown: getComputedStyle(f).display !== 'none' };
  });
  if (card.height >= 250) expect(shown).toBe(true);
  if (shown) expect(footer.bottom).toBeLessThanOrEqual(card.bottom);
}

/** The adviser's chips and input are in the viewport, and the page fits the window. */
async function expectAdviserOnScreen(page: Page): Promise<void> {
  await expect(page.locator('[data-region="adviser-chips"] .adviser-chip').first()).toBeInViewport();
  await expect(page.locator('#adviser-question')).toBeInViewport();
  await expect(page.locator('[data-action="ask"]')).toBeInViewport();
  await expectPageFits(page);
}

for (const [width, height] of [
  [1280, 720],
  [1024, 600],
  // A wide but short window: the adviser row's lower minimum applies without the tighter frame.
  [1280, 600],
] as const) {
  test.describe(`at ${width} × ${height}`, () => {
    test.use({ viewport: { width, height } });

    test('the adviser is on screen under the 3D card in Konsept and Tidsplan', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('/?ramme&seed=115');
      await page.locator('[data-action="start"]').click();
      await page.locator('[data-action="meetingSkip"]').click();

      // Konsept: the 3D card above the adviser, its footer whole where it fits.
      await expect(page.locator('[data-region="view3d"]')).toBeVisible();
      await expectFooterWhole(page);
      await expectAdviserOnScreen(page);

      // Tidsplan: the Gantt card takes the 3D card's place.
      await page.locator('[data-action="conceptNext"]').click();
      await expect(page.locator('[data-region="gantt"]')).toBeVisible();
      await expectAdviserOnScreen(page);
      expect(errors).toEqual([]);
    });

    test('stage 2 fits the window, with the run button, key figures and the first event card on screen', async ({
      page,
    }) => {
      test.setTimeout(90_000);
      const errors = watchErrors(page);
      await approvePlanC(page);
      // The form column scrolls by itself (story 3.11); the button must be reachable there, not off the page.
      const startRun = page.locator('[data-action="startRun"]');
      await startRun.scrollIntoViewIfNeeded();
      await expect(startRun).toBeInViewport();
      await startRun.click();
      await expect(page.locator('[data-region="top-bar"]')).toContainText('Stadium 2 av 3');
      for (const figure of await page.locator('[data-region="top-bar"] .key-figure').all()) {
        await expect(figure).toBeInViewport({ ratio: 1 });
        // No label or value is cut off inside its card.
        const clipped = await figure.evaluate(el =>
          [...el.querySelectorAll<HTMLElement>('.key-figure-label, .key-figure-value')].some(
            e => e.scrollWidth > e.clientWidth + 1,
          ),
        );
        expect(clipped).toBe(false);
      }
      await expectPageFits(page);

      // Seed 115 with plan (c): the first event waits for a choice; its options are reachable in the form column.
      await page.locator('[data-action="skipToEvent"]').click();
      await expect(page.locator('.event-title')).toHaveText('Forurenset grunn');
      const lastOption = page.locator('.event-options input').last();
      await lastOption.scrollIntoViewIfNeeded();
      await expect(lastOption).toBeInViewport();
      await expectPageFits(page);
      expect(errors).toEqual([]);
    });
  });
}

test('below 1024 px the desktop notice replaces the frame', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.goto('/?ramme&seed=115');
  await expect(page.locator('.desktop-notice').first()).toBeVisible();
  await expect(page.locator('[data-action="start"]')).toBeHidden();
});
