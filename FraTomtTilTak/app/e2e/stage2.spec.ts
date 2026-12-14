import { expect, test } from '@playwright/test';
import { approvePlanC, expectNoSeriousA11y, watchErrors } from './helpers';

// Stage 2 (stories 4.6 and 4.7) in the real app: plan (c) from src/ui/run.test.ts with seed 115, approved,
// then the run. The game is desktop only, so the phone project skips this file.
test.skip(({ isMobile }) => isMobile, 'the game shows a desktop notice on phones');

// No WebGL: the 3D card falls back to its static illustration (story 2.4). In CI, software WebGL made stage 1
// alone take most of the time limit, and this test is about the panel and the top bar, not the 3D card.
test.use({ launchOptions: { args: ['--disable-3d-apis'] } });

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
  // Stage 2 polish: Rådgiver's chips for the build, a dark Pause pill and the events card in the form column.
  await expect(page.locator('[data-region="adviser-chips"]')).toContainText('Hva betyr prognosen?');
  await expect(page.locator('[data-action="togglePlay"]')).toHaveClass(/button-primary/);
  await expect(page.locator('[data-region="consequence"]')).toContainText('Hendelser så langt');

  // Space on the page toggles the run; the button follows. The run is paused while axe runs: on a loaded
  // machine axe took longer than the weeks to the first event, and the card replaced the Pause button.
  const toggle = page.locator('[data-action="togglePlay"]');
  await expect(toggle).toHaveText('Pause');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Space');
  await expect(toggle).toHaveText('Fortsett');
  await expectNoSeriousA11y(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Space');
  await expect(toggle).toHaveText('Pause');

  // Seed 115 with plan (c): the first event is contaminated ground in week 12, and the run waits for a choice.
  await page.locator('[data-action="skipToEvent"]').click();
  await expect(page.locator('.event-title')).toHaveText('Forurenset grunn');
  await expect(page.getByText('Uke 12', { exact: true })).toBeVisible();
  await expectNoSeriousA11y(page);
  expect(errors).toEqual([]);
});

test('R1 F2: Space pauses after a mouse click on a dotted term, and a held Space toggles once', async ({ page }) => {
  // Manual test round 1 (b8f2bdd): a click on "MNOK" or "Reserve" in the top bar left focus on the term mark, and
  // Space did nothing; a held Space flipped the run on every auto-repeat. Both reproduced here in Chromium.
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await approvePlanC(page);
  await page.locator('[data-action="startRun"]').click();
  const toggle = page.locator('[data-action="togglePlay"]');
  await expect(toggle).toHaveText('Pause');

  for (const name of ['MNOK', 'Reserve']) {
    const term = page.locator('[data-region="top-bar"] .term', { hasText: name }).first();
    await term.click();
    await expect(term).toBeFocused();
    await page.keyboard.press('Space');
    await expect(toggle).toHaveText('Fortsett');
    await page.keyboard.press('Space');
    await expect(toggle).toHaveText('Pause');
  }

  // A held key: Playwright marks every keydown after the first as a repeat, as the browser does. One repeat is
  // the case that undid the pause before the fix.
  await page.locator('[data-region="form"] .step-title').click();
  await page.keyboard.down('Space');
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await expect(toggle).toHaveText('Fortsett');
  expect(errors).toEqual([]);
});

test('a full run ends on the debrief with the eight sections, the rail links and Rådgiver, and passes axe', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors = watchErrors(page);
  await approvePlanC(page);
  await page.locator('[data-action="startRun"]').click();
  // Every event decided with its first option, until stage 3 (story 5.4). The run is kept paused, so only
  // "Hopp til neste hendelse" moves it: nothing changes under a click, however slow the machine.
  const debrief = page.locator('[data-region="form"] .debrief');
  const option = page.locator('input[data-input="eventOption"]').first();
  const toggle = page.locator('[data-action="togglePlay"]');
  const pause = async () => {
    await toggle.waitFor();
    if ((await toggle.textContent()) === 'Pause') await toggle.click();
    await expect(toggle).toHaveText('Fortsett');
  };
  await pause();
  for (let i = 0; i < 20 && !(await debrief.isVisible()); i++) {
    await page.locator('[data-action="skipToEvent"]').click();
    await debrief.or(option).first().waitFor();
    if (await debrief.isVisible()) break;
    await option.check();
    await page.locator('[data-action="confirmChoice"]').click();
    // F7: AI-veien is the AI's own plan; Rådgiver's recommendation is told on Din vei; no third line.
    await expect(page.locator('.paths-panel [data-path="ai"] .path-note')).toContainText(
      'samme tomt og samme trekning',
    );
    await expect(page.locator('.paths-panel [data-path="mine"] .path-note')).toContainText('Rådgiver anbefalte');
    await expect(page.locator('.paths-panel [data-path="adviser"]')).toHaveCount(0);
    await page.locator('[data-action="continueRun"]').click();
    await debrief.or(toggle).first().waitFor();
    if (await debrief.isVisible()) break;
    await pause();
  }
  await expect(page.locator('[data-region="top-bar"]')).toContainText('Stadium 3 av 3', { timeout: 30_000 });
  const titles = debrief.locator('h2.debrief-title');
  await expect(titles).toHaveText([
    'Resultat',
    'Budsjettbroen',
    'Det som betydde mest',
    'Plan mot faktisk',
    'Risikoer',
    'Din vei mot AI-veien',
    'AI-tillit',
    'Konklusjon',
  ]);
  await expect(page.locator('[data-region="step-rail"] a')).toHaveCount(8);
  await expect(page.locator('[data-region="adviser"]')).toBeVisible();
  await expect(page.locator('.waterfall-chart svg')).toBeVisible();
  await expectNoSeriousA11y(page);
  // Debrief round 2: the big result figures stay inside their cards at the smallest desktop sizes.
  for (const size of [
    { width: 1024, height: 600 },
    { width: 1366, height: 768 },
  ]) {
    await page.setViewportSize(size);
    const overflow = await page
      .locator('.debrief-result-item dd')
      .evaluateAll(dds => dds.filter(dd => dd.scrollWidth > dd.clientWidth + 1).length);
    expect(overflow, `result figures overflow at ${size.width}×${size.height}`).toBe(0);
  }
  expect(errors).toEqual([]);
});
