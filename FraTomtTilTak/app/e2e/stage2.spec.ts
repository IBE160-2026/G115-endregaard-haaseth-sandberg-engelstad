import { expect, type Page, test } from '@playwright/test';
import { expectNoSeriousA11y, watchErrors } from './helpers';

// Stage 2 (stories 4.6 and 4.7) in the real app: plan (c) from src/ui/run.test.ts with seed 115, approved,
// then the run. The game is desktop only, so the phone project skips this file.
test.skip(({ isMobile }) => isMobile, 'the game shows a desktop notice on phones');

// No WebGL: the 3D card falls back to its static illustration (story 2.4). In CI, software WebGL made stage 1
// alone take most of the time limit, and this test is about the panel and the top bar, not the 3D card.
test.use({ launchOptions: { args: ['--disable-3d-apis'] } });

/** Sets a field the way a user's edit does, firing input and change. */
async function setField(page: Page, selector: string, value?: string): Promise<void> {
  await page.locator(selector).evaluate((el: HTMLInputElement, v) => {
    if (el.type === 'radio') el.checked = true;
    else el.value = v ?? '';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

/** Plays stage 1 with plan (c): 7 floors in steel, the estimates, every known risk accepted, 4 weeks and 3 MNOK. */
async function approvePlanC(page: Page): Promise<void> {
  await page.goto('/?ramme&seed=115');
  await page.locator('[data-action="start"]').click();
  await page.locator('[data-action="meetingSkip"]').click();
  await setField(page, '#floors-slider', '7');
  await setField(page, 'input[data-input="system"][value="steel"]');
  await page.locator('[data-action="conceptNext"]').click();
  const estimates = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };
  for (const [part, weeks] of Object.entries(estimates)) await setField(page, `#duration-${part}`, String(weeks));
  await page.locator('[data-action="scheduleNext"]').click();
  const risks = await page.$$eval('input[data-risk][value="accept"]', els =>
    els.map(e => (e as HTMLElement).dataset.risk),
  );
  for (const risk of new Set(risks)) await setField(page, `input[data-risk="${risk}"][value="accept"]`);
  await setField(page, '#reserve-weeks', '4');
  await setField(page, '#reserve-cost', '3');
  // Plan (c) in full gives this plan (stage 1 counts the reserve in); a field that did not take shows here.
  await expect(page.locator('[data-region="top-bar"]')).toContainText('166,4 MNOK / 171,0 MNOK');
  await expect(page.locator('[data-region="top-bar"]')).toContainText('uke 53 / uke 67');
  await page.locator('[data-action="riskNext"]').click();
  await page.locator('[data-action="approve"]').click();
  await page.locator('[data-action="confirmApprove"]').click();
}

test('stage 2 runs, pauses with Space, stops at the first event and passes axe', async ({ page }) => {
  // It plays all of stage 1 first and runs axe twice, which takes longer than the 30 s default.
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await approvePlanC(page);
  await page.locator('[data-action="startRun"]').click();

  const header = page.locator('[data-region="top-bar"]');
  await expect(header).toContainText('Stadium 2 av 3: Gjennomføring');
  await expect(header).toContainText('163,4 MNOK');
  await expect(header).toContainText('uke 49');
  await expectNoSeriousA11y(page);

  // Space on the page toggles the run; the button follows.
  const toggle = page.locator('[data-action="togglePlay"]');
  await expect(toggle).toHaveText('Pause');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Space');
  await expect(toggle).toHaveText('Fortsett');
  await page.keyboard.press('Space');
  await expect(toggle).toHaveText('Pause');

  // Seed 115 with plan (c): the first event is contaminated ground in week 12, and the run waits for a choice.
  await page.locator('[data-action="skipToEvent"]').click();
  await expect(page.locator('.event-title')).toHaveText('Forurenset grunn');
  await expect(page.getByText('Uke 12', { exact: true })).toBeVisible();
  await expectNoSeriousA11y(page);
  expect(errors).toEqual([]);
});
