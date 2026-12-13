// @vitest-environment jsdom
// Legg frem and plan approval through the app (story 2.9).
// Split from app.test.ts by surface (epic 3 retro B3); the shared setup is test/appHarness.ts.
import { describe, expect, it, vi } from 'vitest';

// The landing page has its own scroll and 3D code; here we only check that mountApp hands it the root.
vi.mock('../landing', () => ({ mountLanding: vi.fn() }));
// start and reduce are wrapped (not replaced), so the tests can read the seed, the difficulty and the log.
vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  return { ...actual, start: vi.fn(actual.start), reduce: vi.fn(actual.reduce) };
});

import { unrealisticSchedule, warn, warningKey } from '../engine/adviser/warn';
import { PATHS } from '../content/execution';
import { formatNokAsMnok } from '../content/format';
import { exposureText } from '../content/risk';
import { MILESTONE_NAME } from '../content/schedule';
import { BAND_NAME, STEPS } from '../content/frame';
import { APPROVAL, PRESENT, UNREALISTIC, warningText } from '../content/present';
import { referenceDurations, totalWeeks } from '../engine/concept';
import { derive } from '../engine/derive';
import { reduce } from '../engine/playthrough';
import { mountApp } from './app';
import { approvalBlockedReason, presentHtml } from './surfaces/present';
import {
  current,
  flowDeps,
  leavePrevented,
  newRoot,
  NOW,
  q,
  setUrl,
  skipButton,
  startPlaythrough,
  stepButton,
  useAppHooks,
} from '../../test/appHarness';

useAppHooks();

// Story 2.9: Legg frem and plan approval (I/O matrix rows).
describe('Legg frem step', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** A complete plan (5 cast, the given estimates, all accepted, reserve 2 weeks and 4,5 MNOK) on Legg frem. */
  function leggFrem(weeks: Record<string, number> = WEEKS, floors?: number): HTMLElement {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    if (floors) {
      const slider = q<HTMLInputElement>(root, '#floors-slider');
      slider.value = String(floors);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    q(root, '[data-action="conceptNext"]').click();
    for (const [part, w] of Object.entries(weeks)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    q(root, '[data-action="scheduleNext"]').click();
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '4,5');
    q(root, '[data-action="riskNext"]').click();
    return root;
  }

  const approve = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="approve"]');
  const layer = (root: HTMLElement) => q(root, '[data-region="dialog"]');
  const row = (root: HTMLElement, id: string) => q(root, `.present-summary tr[data-row="${id}"] td`);
  const key = (root: HTMLElement, k: string, shiftKey = false) =>
    (document.activeElement ?? root).dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true }));
  const title = (root: HTMLElement) => q(root, '[data-region="form"] .step-title').textContent;
  const reduceCalls = () => vi.mocked(reduce).mock.calls.length;
  const STAGE_1_ACTIONS = [
    'conceptNext',
    'scheduleNext',
    'riskNext',
    'addMilestone',
    'removeMilestone',
    'useSuggestion',
  ];

  /** Uses every field and every state-changing button of the open step, as a student could. */
  function useEveryControl(root: HTMLElement) {
    const form = q(root, '[data-region="form"]');
    for (const el of form.querySelectorAll<HTMLInputElement>('input, select')) {
      if (el.type === 'radio') el.checked = true;
      else el.value = el.type === 'range' ? '6' : '3';
      for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      el.dispatchEvent(new Event('blur'));
    }
    for (const action of STAGE_1_ACTIONS)
      for (const el of form.querySelectorAll<HTMLElement>(`[data-action="${action}"]`)) el.click();
  }

  /** Every field of the open step is disabled and every locked button says why. */
  function expectReadOnly(root: HTMLElement) {
    const form = q(root, '[data-region="form"]');
    const fields = [...form.querySelectorAll<HTMLInputElement>('input, select')];
    expect(fields.length).toBeGreaterThan(0);
    expect(fields.filter(f => !f.disabled)).toEqual([]);
    const locked = [...form.querySelectorAll<HTMLElement>(STAGE_1_ACTIONS.map(a => `[data-action="${a}"]`).join(','))];
    expect(locked.length).toBeGreaterThan(0);
    for (const el of locked) {
      expect(el.getAttribute('aria-disabled')).toBe('true');
      expect(q(root, `#${el.getAttribute('aria-describedby')}`).textContent).toBe(PRESENT.locked);
    }
  }

  it('opens with the whole plan against the targets, the Gantt and the 3D card', () => {
    const root = leggFrem();
    const d = derive(current());
    expect(q(root, '[data-region="form"] .step-title').textContent).toBe(STEPS.leggFrem);
    expect(q(root, '.present .meeting-speaker').textContent).toBe(PRESENT.setting);
    expect(row(root, 'concept').textContent).toBe('5 etasjer · Plasstøpt betong');
    expect(row(root, 'cost').textContent).toContain(
      `${formatNokAsMnok(d.plan!.cost)} / ${formatNokAsMnok(d.targets.cost)}`,
    );
    expect(row(root, 'week').textContent).toContain(`uke ${d.plan!.week} / uke ${d.targets.week}`);
    expect(row(root, 'cost').querySelector('[data-band]')?.getAttribute('data-band')).toBe(d.bands!.cost);
    expect(row(root, 'week').querySelector('[data-band]')?.textContent).toBe(BAND_NAME[d.bands!.week]);
    expect(row(root, 'exposure').textContent).toBe(
      exposureText(d.exposure.expectedTotal, d.exposure.expectedDelayTenths),
    );
    expect(row(root, 'reserve').textContent).toBe(PRESENT.reserveValue(2, 4_500_000));
    expect(row(root, 'milestones').textContent).toContain(`${MILESTONE_NAME.frame}, uke 33`);
    expect(row(root, 'milestones').textContent).toContain(`${MILESTONE_NAME.envelope}, uke 43`);
    expect(root.querySelector('.present-gantt svg')).not.toBeNull();
    expect(q(root, '[data-region="view3d"]').hidden).toBe(false);
    expect(approve(root).getAttribute('aria-disabled')).toBeNull();
    expect(layer(root).hidden).toBe(true);
  });

  it('a missed target shows its band and approval stays allowed', () => {
    const root = leggFrem({ ...WEEKS, interior: 30 });
    const d = derive(current());
    expect(d.plan!.week).toBeGreaterThan(d.targets.week);
    expect(d.bands!.week).not.toBe('on');
    expect(row(root, 'week').querySelector('[data-band]')?.textContent).toBe(BAND_NAME[d.bands!.week]);
    expect(approve(root).getAttribute('aria-disabled')).toBeNull();
    approve(root).click();
    expect(layer(root).hidden).toBe(false);
    expect(q(root, '.dialog-warnings').textContent).toContain('Ferdigstillelsen er etter målet');
  });

  it('Godkjenn planen opens the dialog with focus on Gå tilbake and the open warnings listed', () => {
    const root = leggFrem();
    approve(root).click();
    const dialog = q(root, '[role="dialog"]');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(q(root, `#${dialog.getAttribute('aria-labelledby')}`).textContent).toBe(APPROVAL.title);
    expect(dialog.textContent).toContain(APPROVAL.lock);
    const state = current();
    const listed = [...root.querySelectorAll('.dialog-warnings li')].map(li => li.textContent);
    expect(listed).toEqual(warn(state).map(warningText));
    expect(document.activeElement?.textContent).toBe(APPROVAL.back);
    expect(q(root, '.app-frame').hasAttribute('inert')).toBe(true);
  });

  it('Tab stays in the dialog; Gå tilbake and Esc close it with focus back and nothing logged', () => {
    const root = leggFrem();
    const logged = current().log.length;
    approve(root).click();
    // The dialog's stops: the MNOK term in the warning, then the two buttons.
    key(root, 'Tab');
    expect((document.activeElement as HTMLElement).dataset.term).toBe('mnok');
    expect(q(root, '#term-popover').hidden).toBe(false);
    key(root, 'Escape');
    expect(q(root, '#term-popover').hidden).toBe(true);
    expect(layer(root).hidden).toBe(false);
    key(root, 'Tab');
    expect(document.activeElement?.textContent).toBe(APPROVAL.confirm);
    key(root, 'Tab');
    expect(document.activeElement?.textContent).toBe(APPROVAL.back);
    key(root, 'Tab', true);
    expect(document.activeElement?.textContent).toBe(APPROVAL.confirm);
    q(root, '[data-action="cancelApprove"]').click();
    expect(layer(root).hidden).toBe(true);
    expect(document.activeElement).toBe(approve(root));
    expect(q(root, '.app-frame').hasAttribute('inert')).toBe(false);
    approve(root).click();
    key(root, 'Escape');
    expect(layer(root).hidden).toBe(true);
    expect(document.activeElement).toBe(approve(root));
    expect(current().approved).toBeNull();
    expect(current().log).toHaveLength(logged);
  });

  it('Esc closes the dialog even when focus has left it', () => {
    const root = leggFrem();
    approve(root).click();
    (document.activeElement as HTMLElement).blur();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(layer(root).hidden).toBe(true);
    expect(document.activeElement).toBe(approve(root));
  });

  it('a window that narrows below 1024 px and widens again puts focus back on Gå tilbake', () => {
    const width = window.innerWidth;
    const resize = (w: number) => {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: w });
      window.dispatchEvent(new Event('resize'));
    };
    try {
      const root = leggFrem();
      approve(root).click();
      // Below 1024 px the dialog is hidden, so its button loses focus to the body.
      resize(800);
      (document.activeElement as HTMLElement).blur();
      expect(document.activeElement).toBe(document.body);
      // Still narrow: focus is not pulled into a hidden dialog.
      resize(1000);
      expect(document.activeElement).toBe(document.body);
      resize(1280);
      expect(document.activeElement?.textContent).toBe(APPROVAL.back);
      // Focus inside the dialog stays where it is.
      q(root, '[data-action="confirmApprove"]').focus();
      resize(1300);
      expect(document.activeElement?.textContent).toBe(APPROVAL.confirm);
      // Once closed, a resize moves nothing.
      key(root, 'Escape');
      (document.activeElement as HTMLElement).blur();
      resize(1400);
      expect(document.activeElement).toBe(document.body);
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    }
  });

  it('nothing behind the open dialog acts: a rail click is ignored', () => {
    const root = leggFrem();
    approve(root).click();
    stepButton(root, 'konsept').click();
    expect(title(root)).toBe(STEPS.leggFrem);
    expect(layer(root).hidden).toBe(false);
  });

  it('F1 (test round 1): a schedule far below the references says so on Legg frem and first in the dialog, and still approves', () => {
    // The shortest plan the fields accept: the permit phase at its floor of 12 weeks (S20), the rest at 1.
    const SHORTEST = { permit: 12, ground: 1, frame: 1, envelope: 1, interior: 1, handover: 1 };
    const root = leggFrem(SHORTEST);
    // The figures are the R6 sums, computed here apart from the surface: 17 weeks against the 5-floor cast references.
    const reference = totalWeeks(referenceDurations(current().draft.concept));
    expect(unrealisticSchedule(current())).toEqual({ estimate: 17, reference });
    const line = `${UNREALISTIC.lead} ${UNREALISTIC.text(17, reference)}`;
    expect(q(root, '[data-region="present-alert"] .infobar-warning p').textContent).toBe(line);
    // Playtest 2026-12-11: no green "På mål" for the week under "Tidsplanen holder neppe"; the cost keeps its band.
    expect(derive(current()).bands?.week).toBe('on');
    const weekBadge = q(root, '.present-summary tr[data-row="week"] .badge');
    expect(weekBadge.textContent).toBe(PATHS.belowReference);
    expect(weekBadge.classList.contains('badge-neutral')).toBe(true);
    expect(root.querySelector('.present-summary tr[data-row="week"] .badge-ok')).toBeNull();
    expect(q(root, '.present-summary tr[data-row="cost"] .badge').textContent).toBe(
      BAND_NAME[derive(current()).bands!.cost],
    );
    approve(root).click();
    const dialog = q(root, '[role="dialog"]');
    const headline = dialog.querySelector('.dialog-title + #approval-unrealistic .infobar-warning p');
    expect(headline?.textContent).toBe(line);
    expect(dialog.getAttribute('aria-describedby')).toBe('approval-unrealistic approval-lock');
    // A headline over the open R9 warnings, not a warning of its own: the list and the log are warn()'s.
    const open = warn(current()).map(warningKey);
    expect(open.filter(k => k.startsWith('R9:')).length).toBeGreaterThan(0);
    expect([...root.querySelectorAll('.dialog-warnings li')]).toHaveLength(open.length);
    q(root, '[data-action="confirmApprove"]').click();
    const state = current();
    expect(state.approved).not.toBeNull();
    const entry = state.log.at(-1);
    expect(entry?.kind === 'planApproved' && entry.openWarnings).toEqual(open);
    expect(q(root, '[data-region="present-alert"]').textContent).toBe('');
  });

  it('F1 (test round 1): a schedule near the references shows no such line', () => {
    const root = leggFrem();
    expect(unrealisticSchedule(current())).toBeNull();
    expect(q(root, '[data-region="present-alert"]').textContent).toBe('');
    const band = derive(current()).bands!.week;
    expect(q(root, '.present-summary tr[data-row="week"] .badge').textContent).toBe(BAND_NAME[band]);
    approve(root).click();
    expect(q(root, '[role="dialog"]').querySelector('.infobar')).toBeNull();
    expect(q(root, '[role="dialog"]').getAttribute('aria-describedby')).toBe('approval-lock');
  });

  it('confirming approves the plan, logs it and says so on Legg frem', () => {
    const root = leggFrem({ ...WEEKS, interior: 30 });
    approve(root).click();
    const open = warn(current()).map(warningKey);
    expect(open).toContain('FR-13:week');
    q(root, '[data-action="confirmApprove"]').click();
    const state = current();
    expect(state.approved).not.toBeNull();
    const entry = state.log.at(-1);
    expect(entry?.kind === 'planApproved' && entry.openWarnings).toEqual(open);
    expect(layer(root).hidden).toBe(true);
    expect(root.querySelector('[data-action="approve"]')).toBeNull();
    expect(q(root, '.present-approved-title').textContent).toBe(PRESENT.approved);
    expect(document.activeElement).toBe(q(root, '.present-approved-title'));
    expect(leavePrevented()).toBe(true);
  });

  it('after approval every stage 1 step opens read-only from the rail, and no control changes anything', () => {
    const root = leggFrem();
    approve(root).click();
    q(root, '[data-action="confirmApprove"]').click();
    const approved = current();
    for (const step of ['konsept', 'tidsplan', 'risiko'] as const) {
      stepButton(root, step).click();
      expect(title(root)).toBe(STEPS[step]);
      expectReadOnly(root);
      const calls = reduceCalls();
      useEveryControl(root);
      expect(reduceCalls()).toBe(calls);
      expect(stepButton(root, step).getAttribute('aria-current')).toBe('step');
    }
    stepButton(root, 'oppdrag').click();
    skipButton(root).click();
    expect(title(root)).toBe(STEPS.konsept);
    expectReadOnly(root);
    stepButton(root, 'leggFrem').click();
    expect(title(root)).toBe(STEPS.leggFrem);
    expect(q(root, '.present-approved-title').textContent).toBe(PRESENT.approved);
    expect(root.querySelector('[data-action="approve"]')).toBeNull();
    expect(current()).toBe(approved);
  });

  it('a plan within every target: the dialog says there are no open warnings', () => {
    const root = leggFrem({ ...WEEKS, frame: 12 }, 7);
    expect(warn(current())).toEqual([]);
    expect(row(root, 'cost').querySelector('[data-band]')?.getAttribute('data-band')).toBe('on');
    approve(root).click();
    expect(q(root, '.dialog-none').textContent).toBe(APPROVAL.noWarnings);
    expect(root.querySelector('.dialog-warnings')).toBeNull();
  });

  it('before approval the rail opens earlier steps with values kept and editable', () => {
    const root = leggFrem();
    stepButton(root, 'konsept').click();
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    expect(slider.value).toBe('5');
    expect(q<HTMLInputElement>(root, 'input[data-input="system"][value="cast"]').checked).toBe(true);
    expect([...root.querySelectorAll<HTMLInputElement>('[data-region="form"] input')].some(f => f.disabled)).toBe(
      false,
    );
    expect(root.querySelector('.locked-note')).toBeNull();
    stepButton(root, 'risiko').click();
    expect(q<HTMLInputElement>(root, '#reserve-weeks').disabled).toBe(false);
  });

  // The rail and Konsept keep a breaching concept out of Legg frem, so the surface is checked directly.
  it('a zoning breach blocks approval with the Konsept reason', () => {
    const root = leggFrem();
    const breached = reduce(current(), { type: 'setFloors', at: NOW, floors: 8 });
    expect(derive(breached).breaches.length).toBeGreaterThan(0);
    const reason = approvalBlockedReason(breached);
    expect(reason).toBe('Velg 7 etasjer eller færre for å gå videre.');
    const box = document.createElement('div');
    box.innerHTML = presentHtml(breached);
    const button = q(box, '[data-action="approve"]');
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(q(box, `#${button.getAttribute('aria-describedby')}`).textContent).toBe(reason);
    expect(layer(root).hidden).toBe(true);
  });
});
