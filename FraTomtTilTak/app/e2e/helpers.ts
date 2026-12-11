import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * Collects uncaught errors and console errors while a test runs. The adviser status route (/api) is not served by
 * Vite, so its 404 is expected locally and left out.
 */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => {
    if (m.type() === 'error' && !m.text().includes('404')) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/**
 * Fails on axe violations with impact serious or critical, except the rule ids in `known`.
 * Use `known` only for a violation logged as an open issue; take it off the list when it is fixed, so it cannot
 * come back. Minor and moderate violations are left to review.
 */
export async function expectNoSeriousA11y(page: Page, known: string[] = []): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations
    .filter(v => (v.impact === 'serious' || v.impact === 'critical') && !known.includes(v.id))
    .map(v => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map(n => n.target.join(' ')).join(', ')}`);
  expect(serious, serious.join('\n')).toEqual([]);
}

/** Sets a field the way a user's edit does, firing input and change. */
export async function setField(page: Page, selector: string, value?: string): Promise<void> {
  await page.locator(selector).evaluate((el: HTMLInputElement, v) => {
    if (el.type === 'radio') el.checked = true;
    else el.value = v ?? '';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

/** Plays stage 1 with plan (c): 7 floors in steel, the estimates, every known risk accepted, 4 weeks and 3 MNOK. */
export async function approvePlanC(page: Page, url = '/?ramme&seed=115'): Promise<void> {
  await page.goto(url);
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
