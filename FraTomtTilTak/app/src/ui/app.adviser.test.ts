// @vitest-environment jsdom
// The adviser window through the app: messages, warnings, chips, free text and the live client (stories 3.3–3.9).
// Split from app.test.ts by surface (epic 3 retro B3); the shared setup is test/appHarness.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The landing page has its own scroll and 3D code; here we only check that mountApp hands it the root.
vi.mock('../landing', () => ({ mountLanding: vi.fn() }));
// start and reduce are wrapped (not replaced), so the tests can read the seed, the difficulty and the log.
vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  return { ...actual, start: vi.fn(actual.start), reduce: vi.fn(actual.reduce) };
});

import {
  ADVISER,
  type AdviserText,
  ASK,
  CHIPS_LABEL,
  fallbackLine,
  NO_PREPARED_ANSWER,
  PREPARED_CAPTION,
  PREPARED_LABEL,
  steerText,
  forslagText,
  greetingText,
  MESSAGE_LABEL,
  QUESTION_PREFIX,
  varselText,
  vurderingText,
} from '../content/adviser';
import { chipsFor, PREPARED } from '../content/prepared';
import { type AdviserSession, createAdviser, type FallbackReason, preparedAnswer } from '../ai/ask';
import { CLIENT_LIMITS } from '../ai/contract';
import { contextFactsFor, factsFor } from '../ai/facts';
import { guard } from '../ai/guard';
import { referenceDurations } from '../engine/concept';
import { suggest } from '../engine/adviser/suggest';
import { warn, warningKey } from '../engine/adviser/warn';
import { RUN } from '../content/execution';
import { formatNokAsMnokFine, formatWeek } from '../content/format';
import { RISK_NAME } from '../content/risk';
import { PART_NAME } from '../content/schedule';
import { BAND_NAME, warningCount, STEPS } from '../content/frame';
import { warningText } from '../content/present';
import { TERMS } from '../content/terms';
import { derive } from '../engine/derive';
import { reduce, STEP_ORDER, type Step } from '../engine/playthrough';
import { type AppDeps, mountApp } from './app';
import {
  current,
  flowDeps,
  newRoot,
  nextButton,
  q,
  setUrl,
  skipButton,
  started,
  startPlaythrough,
  stepButton,
  useAppHooks,
} from '../../test/appHarness';

useAppHooks();

// Story 3.3, part 1: the adviser window (I/O matrix rows).

describe('adviser window', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function slide(root: HTMLElement, floors: number) {
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = String(floors);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const kinds = (root: HTMLElement) => items(root).map(li => li.dataset.kind);
  const texts = (root: HTMLElement, kind: string) =>
    items(root)
      .filter(li => li.dataset.kind === kind)
      .map(li => li.querySelector('.adviser-message-text')!.textContent);
  const said = (t: AdviserText | null) => t?.text;

  /** Every message ends with its basis line and shows no rule id. */
  function expectHouseRules(root: HTMLElement) {
    for (const li of items(root)) {
      expect(li.lastElementChild?.textContent).toMatch(/^Grunnlag: .+\.$/);
      expect(li.textContent).toMatch(/Grunnlag: [^.]+\.$/);
      expect(li.textContent).not.toMatch(/\b(R\d+|FR-\d+|S\d+)\b/);
    }
  }

  /** Konsept → Tidsplan (filled) → Risiko og reserve (filled), not yet on Legg frem. */
  function toRisk(root: HTMLElement, weeks: Record<string, number> = WEEKS) {
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    for (const [part, w] of Object.entries(weeks)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    q(root, '[data-action="scheduleNext"]').click();
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '4,5');
  }

  it('the start screen has no adviser window', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    expect(root.querySelector('[data-region="adviser"]')).toBeNull();
    expect(root.querySelector('[data-region="adviser-messages"]')).toBeNull();
  });

  it('the site office: the window with its header and a polite log holding only the greeting', () => {
    const root = started();
    const zone = q(root, '[data-region="adviser"]');
    expect(zone.querySelector('.adviser-title')?.textContent).toBe(ADVISER.header);
    // No close or minimise control: the only buttons are the chips (story 3.5) and Send (story 3.6).
    expect(
      [...zone.querySelectorAll('button')].every(
        b => b.classList.contains('adviser-chip') || b.classList.contains('adviser-send'),
      ),
    ).toBe(true);
    // The live region wraps the list: role="log" on the <ol> itself would drop its list semantics (axe listitem).
    const log = q(root, '[data-region="adviser-messages"]');
    expect(log.tagName).toBe('OL');
    expect(log.parentElement!.getAttribute('role')).toBe('log');
    expect(log.parentElement!.getAttribute('aria-live')).toBe('polite');
    expect(kinds(root)).toEqual(['greeting']);
    expect(texts(root, 'greeting')).toEqual([greetingText().text]);
    // Meeting lines add nothing.
    nextButton(root).click();
    nextButton(root).click();
    expect(kinds(root)).toEqual(['greeting']);
    expectHouseRules(root);
  });

  it('entering Konsept posts one Forslag; at 7 floors both systems work, about 1 MNOK', () => {
    const root = started();
    skipButton(root).click();
    expect(kinds(root)).toEqual(['greeting', 'forslag']);
    expect(texts(root, 'forslag')).toEqual([said(forslagText('konsept', suggest(current(), 'konsept')))]);
    slide(root, 7);
    stepButton(root, 'oppdrag').click();
    stepButton(root, 'konsept').click();
    expect(kinds(root)).toEqual(['greeting', 'forslag', 'forslag']);
    const seven = texts(root, 'forslag')[1];
    expect(seven).toContain('Stål og Massivtre (CLT)');
    expect(seven).toContain('rundt 1,0');
    expect(seven).toContain('begge fungerer');
    expectHouseRules(root);
  });

  it('slider ticks 3 → 7 → 3 add no message', () => {
    const root = started();
    skipButton(root).click();
    const before = items(root);
    for (const n of [3, 4, 5, 6, 7, 6, 5, 4, 3]) slide(root, n);
    const after = items(root);
    expect(after).toHaveLength(before.length);
    for (const [i, li] of after.entries()) expect(li).toBe(before[i]);
  });

  it('8 floors: one Varsel naming 28 m, then a second only after it closed and reopened', () => {
    const root = started();
    skipButton(root).click();
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.focus();
    slide(root, 8);
    expect(document.activeElement).toBe(slider);
    expect(kinds(root)).toEqual(['greeting', 'forslag', 'varsel']);
    expect(texts(root, 'varsel')[0]).toContain('maks 28 m');
    expect(items(root)[2].dataset.severity).toBe('blocking');
    // Still open: a change that keeps it open (a new system) posts nothing.
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
    slider.focus();
    expect(texts(root, 'varsel')).toHaveLength(1);
    slide(root, 7);
    expect(texts(root, 'varsel')).toHaveLength(1);
    slide(root, 8);
    expect(texts(root, 'varsel')).toHaveLength(2);
    expect(document.activeElement).toBe(slider);
    expectHouseRules(root);
  });

  it('re-entering a step posts its Forslag again but no warning again', () => {
    const root = started();
    toRisk(root, { ...WEEKS, interior: 30 });
    expect(warn(current()).map(warningKey)).toEqual(['R9:interior', 'FR-13:cost', 'FR-13:week']);
    // The interior estimate warns on Tidsplan; the missed targets once the plan is complete.
    const opened = ['greeting', 'forslag', 'forslag', 'varsel', 'forslag', 'varsel', 'varsel'];
    expect(kinds(root)).toEqual(opened);
    const records = warn(current());
    expect(texts(root, 'varsel')).toEqual(records.map(r => said(varselText(r, current().draft.concept))));
    expect(texts(root, 'varsel')[2]).toContain(BAND_NAME[derive(current()).bands!.week]);
    for (const li of items(root).filter(li => li.dataset.kind === 'varsel'))
      expect(li.dataset.severity).toBe('non-blocking');
    stepButton(root, 'tidsplan').click();
    expect(kinds(root)).toEqual([...opened, 'forslag']);
    expect(texts(root, 'forslag')[3]).toBe(texts(root, 'forslag')[1]);
    expectHouseRules(root);
  });

  it('Legg frem posts one Vurdering with both bands and the top-bar warning count', () => {
    const root = started();
    toRisk(root, { ...WEEKS, interior: 30 });
    q(root, '[data-action="riskNext"]').click();
    const d = derive(current());
    const open = warn(current()).length;
    expect(kinds(root).filter(k => k === 'vurdering')).toHaveLength(1);
    expect(texts(root, 'vurdering')).toEqual([said(vurderingText(d.bands!.cost, d.bands!.week, open))]);
    expect(open).toBe(3);
    expect(texts(root, 'vurdering')[0]).toContain('Du har 3 åpne varsler');
    expect(q(root, '[data-region="warnings"]').textContent).toBe(warningCount(open));
    expectHouseRules(root);
  });

  it('after approval, re-entering a step from the rail posts no Forslag or Vurdering', () => {
    const root = started();
    toRisk(root);
    q(root, '[data-action="riskNext"]').click();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    expect(current().approved).toBeTruthy();
    const before = kinds(root);
    for (const step of ['konsept', 'tidsplan', 'risiko', 'leggFrem']) stepButton(root, step).click();
    expect(kinds(root)).toEqual(before);
  });

  it('a plan with no open warnings (the suggested plan, 7 floors steel): the Vurdering says so', () => {
    const root = started();
    skipButton(root).click();
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
    slide(root, 7);
    q(root, '[data-action="conceptNext"]').click();
    for (const r of suggest(current(), 'tidsplan'))
      fire(q<HTMLInputElement>(root, `#duration-${r.subject}`), String(r.values.weeks));
    q(root, '[data-action="scheduleNext"]').click();
    for (const r of suggest(current(), 'risiko')) {
      if (r.subject === 'reserve') {
        fire(q<HTMLInputElement>(root, '#reserve-weeks'), String(r.values.weeks));
        fire(q<HTMLInputElement>(root, '#reserve-cost'), String(Number(r.values.cost) / 1_000_000));
      } else fire(q<HTMLInputElement>(root, `input[data-risk="${r.subject}"][value="${r.values.response}"]`));
    }
    q(root, '[data-action="riskNext"]').click();
    expect(kinds(root)).not.toContain('varsel');
    expect(warn(current())).toEqual([]);
    expect(texts(root, 'vurdering')[0]).toContain('Du har ingen åpne varsler.');
  });

  it('new messages are appended: earlier nodes stay, the log scrolls to the newest, focus stays put', () => {
    const root = started();
    const greeting = items(root)[0];
    skipButton(root).click();
    const title = q(root, '[data-region="form"] .step-title');
    expect(document.activeElement).toBe(title);
    expect(items(root)[0]).toBe(greeting);
    const log = q(root, '[data-region="adviser-messages"]');
    Object.defineProperty(log, 'scrollHeight', { configurable: true, value: 900 });
    slide(root, 8);
    expect(items(root)[0]).toBe(greeting);
    expect(log.scrollTop).toBe(900);
    expect(document.activeElement).toBe(title);
    expect(log.contains(document.activeElement)).toBe(false);
  });
});

describe('warnings from warn() (story 3.3 part 2)', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function slide(root: HTMLElement, floors: number) {
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = String(floors);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const varsels = (root: HTMLElement) => items(root).filter(li => li.dataset.kind === 'varsel');
  const varselTexts = (root: HTMLElement) =>
    varsels(root).map(li => li.querySelector('.adviser-message-text')!.textContent);
  const count = (root: HTMLElement) => q(root, '[data-region="warnings"]').textContent;
  const bars = (root: HTMLElement, region: string) => [
    ...root.querySelectorAll<HTMLElement>(`[data-region="${region}"] .infobar`),
  ];
  const keys = () => warn(current()).map(warningKey);

  /** Every count shown equals warn(): the top bar, and each open record has had its Varsel. */
  function expectCountFollowsWarn(root: HTMLElement) {
    expect(count(root)).toBe(warningCount(warn(current()).length));
  }

  /** Starts, sets the concept, and opens Tidsplan. */
  function tidsplan(floors?: number, system?: string): HTMLElement {
    const root = started();
    skipButton(root).click();
    if (system) fire(q<HTMLInputElement>(root, `input[data-input="system"][value="${system}"]`));
    if (floors) slide(root, floors);
    q(root, '[data-action="conceptNext"]').click();
    return root;
  }

  function fillSchedule(root: HTMLElement, weeks: Record<string, number>) {
    for (const [part, w] of Object.entries(weeks)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
  }

  /** From Tidsplan (filled) to Risiko og reserve. */
  function risiko(floors?: number, system?: string, weeks: Record<string, number> = WEEKS): HTMLElement {
    const root = tidsplan(floors, system);
    fillSchedule(root, weeks);
    q(root, '[data-action="scheduleNext"]').click();
    return root;
  }

  it('R9 opens: a yellow InfoBar, a Varsel with the estimate and the reference, the count rises, Neste stays enabled', () => {
    const root = tidsplan(7, 'steel');
    expect(bars(root, 'schedule-alert')).toHaveLength(0);
    expect(count(root)).toBe('');
    const region = q(root, '[data-region="schedule-alert"]');
    expect(region.getAttribute('aria-live')).toBe('polite');
    fillSchedule(root, { ...WEEKS, frame: 3 });
    expect(keys()).toEqual(['R9:frame']);
    const [bar] = bars(root, 'schedule-alert');
    expect(bar.classList.contains('infobar-warning')).toBe(true);
    expect(bar.textContent).toContain(
      `${PART_NAME.frame}: du har 3 uker, referansen er 8 uker (Elvebredden, Byggeindustrien 2025).`,
    );
    expect(varselTexts(root)).toEqual([varselText(warn(current())[0], current().draft.concept).text]);
    expect(varselTexts(root)[0]).toContain('3 uker');
    expect(varselTexts(root)[0]).toContain('8 uker');
    expect(varsels(root)[0].dataset.severity).toBe('non-blocking');
    expect(count(root)).toBe('1 varsel');
    expect(q(root, '[data-action="scheduleNext"]').getAttribute('aria-disabled')).toBeNull();
    expect(root.textContent).not.toMatch(/\b(R9|FR-36)\b/);
  });

  it('R9 closes: the InfoBar goes, the count falls, no new message; reopening posts a second Varsel', () => {
    const root = tidsplan(7, 'steel');
    fillSchedule(root, { ...WEEKS, frame: 3 });
    const shown = items(root).length;
    fire(q<HTMLInputElement>(root, '#duration-frame'), '8');
    expect(bars(root, 'schedule-alert')).toHaveLength(0);
    expect(count(root)).toBe('');
    expect(items(root)).toHaveLength(shown);
    fire(q<HTMLInputElement>(root, '#duration-frame'), '3');
    expect(varsels(root)).toHaveLength(2);
    expectCountFollowsWarn(root);
  });

  it('an R9 Varsel keeps the concept it was raised on: 4 floors later it still says 329 m² (B1)', () => {
    const root = tidsplan(7, 'steel');
    fillSchedule(root, { ...WEEKS, frame: 3 });
    stepButton(root, 'konsept').click();
    slide(root, 4);
    expect(keys()).toContain('R9:frame');
    expect(varselTexts(root)).toHaveLength(1);
    expect(varselTexts(root)[0]).toContain('329 m²');
    expect(varselTexts(root)[0]).not.toContain('575 m²');
  });

  it('a zero reserve: a yellow InfoBar and a Varsel, the count rises, Neste stays enabled', () => {
    const root = risiko(7, 'steel');
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    const before = warn(current()).length;
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '0');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '2');
    expect(keys()).toContain('FR-36:reserve');
    const region = q(root, '[data-region="risk-alert"]');
    expect(region.getAttribute('aria-live')).toBe('polite');
    const [bar] = bars(root, 'risk-alert');
    expect(bar.classList.contains('infobar-warning')).toBe(true);
    expect(bar.textContent).toContain('Reserven er 0 uker');
    const record = warn(current()).find(r => warningKey(r) === 'FR-36:reserve')!;
    expect(varselTexts(root)).toContain(varselText(record, current().draft.concept).text);
    expect(warn(current()).length).toBe(before + 1);
    expectCountFollowsWarn(root);
    expect(q(root, '[data-action="riskNext"]').getAttribute('aria-disabled')).toBeNull();
  });

  it('overpaying (3 floors, reduce on wind): a yellow InfoBar and a Varsel naming the upfront and the expected cost', () => {
    const root = risiko(3, undefined, { ...WEEKS, frame: 6 });
    fire(q<HTMLInputElement>(root, 'input[data-risk="E2"][value="reduce"]'));
    expect(keys()).toContain('FR-36:E2');
    const record = warn(current()).find(r => warningKey(r) === 'FR-36:E2')!;
    const [bar] = bars(root, 'risk-alert');
    expect(bar.textContent).toContain(RISK_NAME.E2);
    expect(bar.textContent).toContain(formatNokAsMnokFine(Number(record.values.upfront)));
    expect(bar.textContent).toContain(formatNokAsMnokFine(Number(record.values.expectedCost)));
    const text = varselTexts(root).at(-1)!;
    expect(text).toBe(varselText(record, current().draft.concept).text);
    expect(text).toContain(formatNokAsMnokFine(Number(record.values.upfront)));
    expect(text).toContain(formatNokAsMnokFine(Number(record.values.expectedCost)));
    expectCountFollowsWarn(root);
  });

  it('8 floors: the red InfoBar as before, one blocking Varsel, "1 varsel", no yellow InfoBar', () => {
    const root = started();
    skipButton(root).click();
    slide(root, 8);
    expect(bars(root, 'concept-alert')).toHaveLength(1);
    expect(bars(root, 'concept-alert')[0].classList.contains('infobar-error')).toBe(true);
    expect(root.querySelector('.infobar-warning')).toBeNull();
    expect(varsels(root)).toHaveLength(1);
    expect(varsels(root)[0].dataset.severity).toBe('blocking');
    expect(count(root)).toBe('1 varsel');
    expect(q(root, '[data-action="conceptNext"]').getAttribute('aria-disabled')).toBe('true');
  });

  it('leaving Tidsplan with R9 open logs R9:frame once; leaving again does not log it again', () => {
    const root = tidsplan(7, 'steel');
    fillSchedule(root, { ...WEEKS, frame: 3 });
    q(root, '[data-action="scheduleNext"]').click();
    const left = current().log.filter(e => e.kind === 'stepLeft' && e.step === 'tidsplan');
    expect(left).toHaveLength(1);
    expect(left[0].warnings).toEqual(['R9:frame']);
    stepButton(root, 'tidsplan').click();
    q(root, '[data-action="scheduleNext"]').click();
    const again = current().log.filter(e => e.kind === 'stepLeft' && e.step === 'tidsplan');
    expect(again).toHaveLength(2);
    expect(again[1].warnings).toEqual([]);
    expect(
      current()
        .log.flatMap(e => e.warnings)
        .filter(k => k === 'R9:frame'),
    ).toHaveLength(1);
  });

  it('Legg frem with exactly R9 and FR-13 open: Vurdering count 2 = top bar, the dialog lists both, approval logs both', () => {
    // 7 floors steel, reference durations but frame 12 (reference 8) and a 6-week reserve: the plan
    // finishes after the week target and stays within the cost target.
    const root = risiko(7, 'steel', { ...WEEKS, frame: 12 });
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '6');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '1');
    q(root, '[data-action="riskNext"]').click();
    expect(keys()).toEqual(['R9:frame', 'FR-13:week']);
    const vurdering = items(root).filter(li => li.dataset.kind === 'vurdering');
    expect(vurdering).toHaveLength(1);
    const d = derive(current());
    const said = vurdering[0].querySelector('.adviser-message-text')!.textContent;
    expect(said).toBe(vurderingText(d.bands!.cost, d.bands!.week, 2).text);
    expect(said).toContain('Du har 2 åpne varsler');
    expect(count(root)).toBe('2 varsler');
    q(root, '[data-action="approve"]').click();
    const listed = [...root.querySelectorAll('.dialog-warnings li')].map(li => li.textContent);
    const [r9, fr13] = warn(current());
    expect(listed).toEqual([warningText(r9), warningText(fr13)]);
    expect(listed[0]).toBe('Råbygg er langt fra referansen: 12 uker mot 8 uker (Elvebredden, Byggeindustrien 2025).');
    expect(listed[1]).toMatch(/^Ferdigstillelsen er etter målet: uke \d+ mot uke \d+\.$/);
    q(root, '[data-action="confirmApprove"]').click();
    const entry = current().log.at(-1);
    expect(entry?.kind === 'planApproved' && entry.openWarnings).toEqual(['R9:frame', 'FR-13:week']);
  });

  it('two R9 records open: two yellow InfoBars, in warn() order', () => {
    const root = tidsplan(7, 'steel');
    fillSchedule(root, { ...WEEKS, frame: 3, interior: 30 });
    expect(keys()).toEqual(['R9:frame', 'R9:interior']);
    const shown = bars(root, 'schedule-alert');
    expect(shown).toHaveLength(2);
    expect(shown[0].textContent).toContain(`${PART_NAME.frame}: du har 3 uker`);
    expect(shown[1].textContent).toContain(`${PART_NAME.interior}: du har 30 uker`);
  });

  it('reopening Tidsplan with R9 open does not rewrite its InfoBar on an unrelated input', () => {
    const root = tidsplan(7, 'steel');
    fillSchedule(root, { ...WEEKS, frame: 3 });
    stepButton(root, 'konsept').click();
    stepButton(root, 'tidsplan').click();
    const bar = q(root, '[data-region="schedule-alert"] .infobar-warning');
    // 13: above the permit floor (12) and within 20 % of its reference, so the input really changes the plan.
    fire(q<HTMLInputElement>(root, '#duration-permit'), '13');
    expect(current().draft.estimates.permit).toBe(13);
    expect(keys()).toEqual(['R9:frame']);
    expect(q(root, '[data-region="schedule-alert"] .infobar-warning')).toBe(bar);
  });

  it('reopening Risiko og reserve with a zero reserve does not rewrite its InfoBar on an unrelated input', () => {
    const root = risiko(7, 'steel');
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '0');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '2');
    stepButton(root, 'tidsplan').click();
    stepButton(root, 'risiko').click();
    const bar = q(root, '[data-region="risk-alert"] .infobar-warning');
    fire(q<HTMLInputElement>(root, 'input[data-risk="E2"][value="accept"]'));
    expect(keys()).toContain('FR-36:reserve');
    expect(q(root, '[data-region="risk-alert"] .infobar-warning')).toBe(bar);
  });
});

describe('chips and prepared answers (story 3.5)', () => {
  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function slide(root: HTMLElement, floors: number) {
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = String(floors);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const chipRegion = (root: HTMLElement) => q(root, '[data-region="adviser-chips"]');
  const chips = (root: HTMLElement) => [...chipRegion(root).querySelectorAll<HTMLButtonElement>('button.adviser-chip')];
  const chip = (root: HTMLElement, question: string) => chips(root).find(c => c.textContent === question)!;
  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const svars = (root: HTMLElement) => items(root).filter(li => li.dataset.kind === 'svar');
  const svarText = (li: HTMLElement) => li.querySelector('.adviser-message-text')!.textContent!;

  /** Presses a chip with focus on it, as a keyboard or mouse user would. */
  function press(button: HTMLButtonElement) {
    button.focus();
    button.click();
  }

  /** Fills Tidsplan with the suggested durations and moves on. */
  function fillSchedule(root: HTMLElement) {
    for (const r of suggest(current(), 'tidsplan'))
      fire(q<HTMLInputElement>(root, `#duration-${r.subject}`), String(r.values.weeks));
  }

  /** Fills Risiko og reserve with the suggested responses and reserve. */
  function fillRisk(root: HTMLElement) {
    for (const r of suggest(current(), 'risiko')) {
      if (r.subject === 'reserve') {
        fire(q<HTMLInputElement>(root, '#reserve-weeks'), String(r.values.weeks));
        fire(q<HTMLInputElement>(root, '#reserve-cost'), String(Number(r.values.cost) / 1_000_000));
      } else fire(q<HTMLInputElement>(root, `input[data-risk="${r.subject}"][value="${r.values.response}"]`));
    }
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('each step opens with its own 3–5 chips, in a labelled group after the log and after the primary action', () => {
    const root = started();
    const region = chipRegion(root);
    expect(region.getAttribute('role')).toBe('group');
    expect(region.getAttribute('aria-label')).toBe(CHIPS_LABEL);
    // After the log, with only the "Rådgiver skriver …" line (story 3.9) between them.
    const log = q(root, '[data-region="adviser-messages"]').parentElement!;
    expect(log.getAttribute('role')).toBe('log');
    expect(log.nextElementSibling).toBe(q(root, '[data-region="adviser-typing"]'));
    expect(log.nextElementSibling?.nextElementSibling).toBe(region);
    const labels = () => chips(root).map(c => c.textContent);
    expect(labels()).toEqual(chipsFor('oppdrag').map(a => a.question));
    skipButton(root).click();
    expect(labels()).toEqual(chipsFor('konsept').map(a => a.question));
    const next = q(root, '[data-action="conceptNext"]');
    expect(next.compareDocumentPosition(chips(root)[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    next.click();
    expect(labels()).toEqual(chipsFor('tidsplan').map(a => a.question));
    fillSchedule(root);
    q(root, '[data-action="scheduleNext"]').click();
    expect(labels()).toEqual(chipsFor('risiko').map(a => a.question));
    fillRisk(root);
    q(root, '[data-action="riskNext"]').click();
    expect(labels()).toEqual(chipsFor('leggFrem').map(a => a.question));
    for (const step of STEP_ORDER) {
      expect(chipsFor(step).length).toBeGreaterThanOrEqual(3);
      expect(chipsFor(step).length).toBeLessThanOrEqual(5);
    }
    for (const c of chips(root)) {
      expect(c.getAttribute('type')).toBe('button');
      expect(c.dataset.action).toBe('chip');
    }
  });

  it("no network: Tidsplan's reference chip answers with the six reference weeks and a Grunnlag; fetch is never called", () => {
    const fetch = vi.fn(() => Promise.reject(new TypeError('offline')));
    vi.stubGlobal('fetch', fetch);
    const root = started();
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    const question = 'Hvor kommer referansevarighetene fra?';
    const before = items(root).length;
    const button = chip(root, question);
    press(button);
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    // The student's line is read as theirs: a visually hidden prefix, then the question.
    expect(added[0].textContent).toBe(`${QUESTION_PREFIX} ${question}`);
    expect(added[0].querySelector('.visually-hidden')?.textContent).toBe(`${QUESTION_PREFIX} `);
    expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(MESSAGE_LABEL.svar);
    const text = svarText(added[1]);
    for (const weeks of Object.values(referenceDurations(current().draft.concept)))
      expect(text).toMatch(new RegExp(`\\b${weeks} uker?\\b`));
    expect(added[1].lastElementChild?.textContent).toMatch(/^Grunnlag: .+\.$/);
    expect(added[1].textContent).not.toMatch(/\b(R\d+|FR-\d+|S\d+)\b/);
    expect(fetch).not.toHaveBeenCalled();
    // Focus stays on the chip; the polite log announces the new messages.
    expect(document.activeElement).toBe(button);
    expect(q(root, '[data-region="adviser-messages"]').parentElement!.getAttribute('aria-live')).toBe('polite');
  });

  it("a term chip (Konsept, CLT) answers with the term's popover text", () => {
    const root = started();
    skipButton(root).click();
    press(chip(root, 'Hva er CLT?'));
    expect(svarText(svars(root).at(-1)!)).toBe(TERMS.clt.explanation);
  });

  it.each([3, 7])('%i floors: every chip on every step passes the guard with its facts', floors => {
    const root = started();
    const pressAll = (step: Step) => {
      expect(chips(root).map(c => c.textContent)).toEqual(chipsFor(step).map(a => a.question));
      for (const c of chips(root)) {
        press(c);
        const li = svars(root).at(-1)!;
        const facts = factsFor(current(), step);
        const basis = li.querySelector('.adviser-message-basis')!.textContent!;
        expect(guard([svarText(li), basis], facts), svarText(li)).toBe(true);
        expect(li.lastElementChild?.textContent).toMatch(/^Grunnlag: [^.]+\.$/);
      }
    };
    pressAll('oppdrag');
    skipButton(root).click();
    slide(root, floors);
    pressAll('konsept');
    q(root, '[data-action="conceptNext"]').click();
    fillSchedule(root);
    pressAll('tidsplan');
    q(root, '[data-action="scheduleNext"]').click();
    fillRisk(root);
    pressAll('risiko');
    q(root, '[data-action="riskNext"]').click();
    pressAll('leggFrem');
    // Stage 2's chips ("bygging") show only once the run starts, stage 3's ("debrief") once it is finished
    // (app.run.test.ts).
    expect(svars(root)).toHaveLength(
      PREPARED.filter(a => a.chip !== false && a.step !== 'bygging' && a.step !== 'debrief').length,
    );
  });

  it('an old answer never changes: ask, change floors, ask again', () => {
    const root = started();
    skipButton(root).click();
    slide(root, 3);
    press(chip(root, 'Hva skiller bæresystemene?'));
    const first = svars(root)[0];
    const firstText = svarText(first);
    expect(firstText).toContain('Ved 3 etasjer');
    slide(root, 6);
    press(chip(root, 'Hva skiller bæresystemene?'));
    expect(svars(root)).toHaveLength(2);
    expect(svars(root)[0]).toBe(first);
    expect(svarText(first)).toBe(firstText);
    expect(svarText(svars(root)[1])).toContain('Ved 6 etasjer');
    expect(svarText(svars(root)[1])).not.toBe(firstText);
  });

  it('a slider tick on Konsept does not rewrite the chips region', () => {
    const root = started();
    skipButton(root).click();
    const before = chips(root);
    for (const n of [4, 5, 6, 7, 8, 7]) slide(root, n);
    const after = chips(root);
    expect(after).toHaveLength(before.length);
    for (const [i, c] of after.entries()) expect(c).toBe(before[i]);
  });

  it('after approval, «Hvilke varsler er åpne?» answers with the open count and dispatches no command', () => {
    const root = started();
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    fillSchedule(root);
    fire(q<HTMLInputElement>(root, '#duration-interior'), '30');
    q(root, '[data-action="scheduleNext"]').click();
    fillRisk(root);
    q(root, '[data-action="riskNext"]').click();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    expect(current().approved).toBeTruthy();
    const open = warn(current()).length;
    expect(open).toBeGreaterThan(1);
    vi.mocked(reduce).mockClear();
    press(chip(root, 'Hvilke varsler er åpne?'));
    expect(reduce).not.toHaveBeenCalled();
    expect(svarText(svars(root).at(-1)!)).toContain(`Du har ${open} åpne varsler.`);
  });
});

describe('free text without a server (story 3.6)', () => {
  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const field = (root: HTMLElement) => q<HTMLInputElement>(root, '#adviser-question');
  const send = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="ask"]');
  const chipLabels = (root: HTMLElement) =>
    [...root.querySelectorAll('[data-region="adviser-chips"] button.adviser-chip')].map(c => c.textContent);
  const text = (li: HTMLElement) => li.querySelector('.adviser-message-text')!.textContent!;

  /** Types a question and presses Send, as a mouse user would. */
  function ask(root: HTMLElement, question: string) {
    field(root).focus();
    field(root).value = question;
    send(root).click();
  }

  /** Types a question and presses Enter in the field. */
  function askWithEnter(root: HTMLElement, question: string) {
    const el = field(root);
    el.focus();
    el.value = question;
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  }

  function toTidsplan(root: HTMLElement) {
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
  }

  let fetch: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetch = vi.fn(() => Promise.reject(new TypeError('offline')));
    vi.stubGlobal('fetch', fetch);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('the window has a labelled field and a Send button under the chips, and the header says "Forberedte svar"', () => {
    const root = started();
    const zone = q(root, '[data-region="adviser"]');
    expect(zone.querySelector('.adviser-status')?.textContent).toBe(ADVISER.status);
    const input = field(root);
    expect(root.querySelector(`label[for="${input.id}"]`)?.textContent).toBe(ASK.label);
    expect(input.maxLength).toBe(CLIENT_LIMITS.questionChars);
    expect(input.disabled).toBe(false);
    expect(send(root).textContent).toBe(ASK.send);
    expect(send(root).getAttribute('type')).toBe('button');
    const chips = q(root, '[data-region="adviser-chips"]');
    expect(chips.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('on-topic (Tidsplan): Du spurte + the nearest prepared answer, captioned "Forberedt svar", with a Grunnlag', () => {
    const root = started();
    toTidsplan(root);
    const question = 'hvor lang tid tar råbygget?';
    const before = items(root).length;
    ask(root, question);
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    expect(added[0].textContent).toBe(`${QUESTION_PREFIX} ${question}`);
    const facts = factsFor(current(), 'tidsplan');
    const expected = preparedAnswer({ step: 'tidsplan', question, facts }, PREPARED, 'offline');
    expect(expected.preparedId).not.toBeNull();
    expect(text(added[1])).toBe(expected.text);
    expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(PREPARED_LABEL);
    expect(added[1].textContent).toContain(PREPARED_CAPTION);
    const basis = added[1].lastElementChild!.textContent!;
    expect(basis).toMatch(/^Grunnlag: .+\.$/);
    // No figure leak: the answer and its basis pass the guard with the step's facts.
    expect(guard([text(added[1]), basis], facts)).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('off-topic (Konsept): a steer back to Konsept, captioned, and the chips stay as they were', () => {
    const root = started();
    skipButton(root).click();
    const chipsBefore = [...root.querySelectorAll('[data-region="adviser-chips"] button')];
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'steer']);
    expect(text(added[1])).toBe(steerText('konsept').text);
    expect(text(added[1])).toContain(STEPS.konsept);
    expect(text(added[1])).toMatch(/^Det kan jeg ikke svare på her\. I dette steget/);
    expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(PREPARED_LABEL);
    expect(added[1].lastElementChild?.textContent).toMatch(/^Grunnlag: .+\.$/);
    expect(chipLabels(root)).toEqual(chipsFor('konsept').map(a => a.question));
    const chipsAfter = [...root.querySelectorAll('[data-region="adviser-chips"] button')];
    for (const [i, c] of chipsAfter.entries()) expect(c).toBe(chipsBefore[i]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(['Hva er klokka?', 'Hvordan blir været i morgen?', 'Hvor ligger Paris?'])(
    'off-topic with a question word (Konsept): «%s» gets the steer',
    question => {
      const root = started();
      skipButton(root).click();
      const before = items(root).length;
      ask(root, question);
      const added = items(root).slice(before);
      expect(added.map(li => li.dataset.kind)).toEqual(['question', 'steer']);
      expect(text(added[1])).toBe(steerText('konsept').text);
    },
  );

  it('a real question starting with «Hva» is still answered (Risiko og reserve, «Hva er rigg og drift?»)', () => {
    const root = started();
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    const before = items(root).length;
    ask(root, 'Hva er rigg og drift?');
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    expect(text(added[1])).toBe(TERMS.riggOgDrift.explanation);
  });

  it("a question that only matches another step's answer, which cannot render here, gets the steer, not an unrelated chip", () => {
    const root = started();
    toTidsplan(root);
    const question = 'Hvor stor reserve?';
    const facts = factsFor(current(), 'tidsplan');
    // The nearest answer is Risiko og reserve's, which needs facts Tidsplan lacks; the step-only fallback
    // shares no word with the question.
    expect(preparedAnswer({ step: 'tidsplan', question, facts }, PREPARED, 'offline').preparedId).not.toBeNull();
    const before = items(root).length;
    ask(root, question);
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'steer']);
    expect(text(added[1])).toBe(steerText('tidsplan').text);
  });

  it('empty or whitespace only: nothing is posted', () => {
    const root = started();
    const before = items(root).length;
    ask(root, '   ');
    askWithEnter(root, '');
    expect(items(root)).toHaveLength(before);
  });

  it('a long question is cut to 500 characters and answered', () => {
    const root = started();
    toTidsplan(root);
    const long = `hvor lang tid tar råbygget ${'x'.repeat(800)}`;
    const before = items(root).length;
    ask(root, long);
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    expect(text(added[0])).toBe(`${QUESTION_PREFIX} ${long.slice(0, CLIENT_LIMITS.questionChars)}`);
    expect(text(added[1])).not.toBe(NO_PREPARED_ANSWER);
  });

  it('Enter sends like Send; the field is cleared and keeps focus', () => {
    const root = started();
    toTidsplan(root);
    const before = items(root).length;
    askWithEnter(root, 'Hva koster en uke ekstra?');
    expect(
      items(root)
        .slice(before)
        .map(li => li.dataset.kind),
    ).toEqual(['question', 'svar']);
    expect(field(root).value).toBe('');
    expect(document.activeElement).toBe(field(root));
    ask(root, 'Hva koster en uke ekstra?');
    expect(items(root).slice(before)).toHaveLength(4);
    expect(field(root).value).toBe('');
    expect(document.activeElement).toBe(field(root));
  });

  it('the playthrough is untouched: no command, the same state object and log, no fetch', () => {
    const root = started();
    toTidsplan(root);
    const state = current();
    const log = state.log;
    const calls = vi.mocked(reduce).mock.calls.length;
    ask(root, 'hvor lang tid tar råbygget?');
    ask(root, 'hvem vant fotballkampen?');
    askWithEnter(root, 'Hva er kritisk linje?');
    expect(vi.mocked(reduce).mock.calls).toHaveLength(calls);
    expect(current()).toBe(state);
    expect(current().log).toBe(log);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('after approval the field still answers, from a prepared answer', () => {
    const root = started();
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    const change = (el: HTMLInputElement, value?: string) => {
      if (value !== undefined) el.value = value;
      else el.checked = true;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    for (const r of suggest(current(), 'tidsplan'))
      change(q<HTMLInputElement>(root, `#duration-${r.subject}`), String(r.values.weeks));
    q(root, '[data-action="scheduleNext"]').click();
    for (const r of suggest(current(), 'risiko')) {
      if (r.subject === 'reserve') {
        change(q<HTMLInputElement>(root, '#reserve-weeks'), String(r.values.weeks));
        change(q<HTMLInputElement>(root, '#reserve-cost'), String(Number(r.values.cost) / 1_000_000));
      } else change(q<HTMLInputElement>(root, `input[data-risk="${r.subject}"][value="${r.values.response}"]`));
    }
    q(root, '[data-action="riskNext"]').click();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    expect(current().approved).toBeTruthy();
    expect(field(root).disabled).toBe(false);
    const before = items(root).length;
    askWithEnter(root, 'Hvilke varsler er åpne?');
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
    expect(added[1].dataset.prepared).toBe('true');
  });
});

describe('live adviser client (story 3.9)', () => {
  const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
  const field = (root: HTMLElement) => q<HTMLInputElement>(root, '#adviser-question');
  const text = (li: HTMLElement) => li.querySelector('.adviser-message-text')!.textContent!;
  const caption = (root: HTMLElement) => q(root, '[data-region="adviser-status"]');
  const typing = (root: HTMLElement) => q(root, '[data-region="adviser-typing"]');
  /** FR-17: the one line under a prepared reply that says why the live path fell back, or null. */
  const why = (li: HTMLElement) => li.querySelector('.adviser-message-why')?.textContent ?? null;

  function ask(root: HTMLElement, question: string) {
    field(root).focus();
    field(root).value = question;
    q(root, '[data-action="ask"]').click();
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  type Post = (body: { step: string; facts: unknown[]; history: unknown[] }, signal?: AbortSignal) => Promise<Response>;

  /** A fake fetch for createAdviser: the status route says `live`, POST /api/adviser answers with `post`. */
  function fakeFetch(live: boolean | Promise<boolean>, post: Post) {
    return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url) === '/api/adviser/status') return json({ live: await live });
      return post(JSON.parse(String(init?.body)), init?.signal ?? undefined);
    });
  }

  /** Starts a playthrough with the real createAdviser over the fake fetch, and lets the status call settle. */
  async function startedLive(
    f: ReturnType<typeof fakeFetch>,
    extra: { timeoutMs?: number; maxCalls?: number } = {},
    clock?: AppDeps['clock'],
  ) {
    setUrl('?ramme');
    const root = newRoot();
    const adviser = vi.fn(() =>
      createAdviser({ fetch: f as unknown as typeof fetch, prepared: PREPARED, playthroughId: 't', ...extra }),
    );
    mountApp(root, { ...flowDeps, adviser, ...(clock ? { clock } : {}) });
    startPlaythrough(root);
    await new Promise(r => setTimeout(r, 0));
    return { root, adviser };
  }

  const settle = () => new Promise(r => setTimeout(r, 0));

  /** The reply the window gives without the model (story 3.6), for a question on a step. */
  function offlineKinds(root: HTMLElement, before: number) {
    return items(root)
      .slice(before)
      .map(li => li.dataset.kind);
  }

  it('no key: the status route is asked once at Start, questions answer at once, and nothing is posted', async () => {
    const post = vi.fn<Post>(() => Promise.resolve(json({})));
    const f = fakeFetch(false, post);
    const { root } = await startedLive(f);
    expect(f.mock.calls.map(c => String(c[0]))).toEqual(['/api/adviser/status']);
    skipButton(root).click();
    const before = items(root).length;
    ask(root, 'Hvilket bæresystem er billigst?');
    // Answered in the same update, no waiting.
    expect(offlineKinds(root, before)).toHaveLength(2);
    ask(root, 'hvem vant fotballkampen?');
    await settle();
    expect(post).not.toHaveBeenCalled();
    expect(f).toHaveBeenCalledTimes(1);
    expect(caption(root).hidden).toBe(false);
    expect(caption(root).textContent).toBe(ADVISER.status);
    expect(typing(root).hidden).toBe(true);
    // No key: the caption says it, and no reply carries a reason line (FR-17).
    expect(root.querySelector('.adviser-message-why')).toBeNull();
  });

  it('while the status call is still out, a question is answered at once from prepared answers', async () => {
    let answer: (live: boolean) => void = () => {};
    const status = new Promise<boolean>(r => {
      answer = r;
    });
    const post = vi.fn<Post>(() => Promise.resolve(json({})));
    const f = fakeFetch(status, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    expect(offlineKinds(root, before)).toEqual(['question', 'steer']);
    answer(true);
    await settle();
    expect(post).not.toHaveBeenCalled();
  });

  it('live 200: Du spurte at once, "Rådgiver skriver …" while waiting, then the Svar with its Grunnlag', async () => {
    let reply: (r: Response) => void = () => {};
    const post = vi.fn<Post>(
      () =>
        new Promise<Response>(r => {
          reply = r;
        }),
    );
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    expect(caption(root).hidden).toBe(true);
    skipButton(root).click();
    // Story 3.14: the whole plan goes with the question, Konsept's own facts first.
    const facts = contextFactsFor(current(), 'konsept');
    const before = items(root).length;
    ask(root, 'Hvorfor er stål dyrere enn tre?');
    expect(offlineKinds(root, before)).toEqual(['question']);
    expect(typing(root).hidden).toBe(false);
    expect(typing(root).textContent).toBe(ADVISER.typing);
    expect(typing(root).getAttribute('role')).toBe('status');
    expect(field(root).disabled).toBe(false);
    expect(document.activeElement).toBe(field(root));
    await settle();
    // The facts from derive go with the question, and nothing about the reply is streamed.
    expect(post.mock.calls[0][0]).toMatchObject({ step: 'konsept', history: [] });
    expect(post.mock.calls[0][0].facts).toEqual(facts);
    reply(json({ answer: `Det handler om ${facts[0].value} <b>her</b>.`, basis: `${facts[0].label}.`, onTopic: true }));
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    const added = items(root).slice(before);
    expect(added.map(li => li.dataset.kind)).toEqual(['question', 'modelSvar']);
    expect(text(added[1])).toBe(`Det handler om ${facts[0].value} <b>her</b>.`);
    expect(added[1].querySelector('b')).toBeNull();
    expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(MESSAGE_LABEL.svar);
    expect(added[1].dataset.prepared).toBeUndefined();
    expect(added[1].lastElementChild!.textContent).toBe(`Grunnlag: ${facts[0].label}.`);
  });

  it('the next question carries the last exchange as history', async () => {
    const post = vi.fn<Post>(() =>
      Promise.resolve(json({ answer: 'Det velger du selv.', basis: 'Konsept', onTopic: true })),
    );
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    ask(root, 'Hva bør jeg velge?');
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    ask(root, 'Hvorfor det?');
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect(post.mock.calls[1][0].history).toEqual([
      { role: 'user', text: 'Hva bør jeg velge?' },
      { role: 'adviser', text: 'Det velger du selv.' },
    ]);
  });

  it("a long answer goes into the history cut to the server's limit, so the next question is not rejected", async () => {
    const long = 'Råbygget er en stor del av byggetiden. '.repeat(80);
    expect(long.length).toBeGreaterThan(CLIENT_LIMITS.historyChars);
    const post = vi.fn<Post>(() => Promise.resolve(json({ answer: long, basis: 'Konsept', onTopic: true })));
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    ask(root, 'Hvorfor tar råbygget så lang tid?');
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    ask(root, 'Hvorfor det?');
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    const [, adviser] = post.mock.calls[1][0].history as { role: string; text: string }[];
    expect(adviser).toEqual({ role: 'adviser', text: long.slice(0, CLIENT_LIMITS.historyChars) });
  });

  it('a cut through an emoji drops its lone first half, so the history turn stays valid text', async () => {
    const head = 'Råbygget tar tid. '.repeat(120).slice(0, CLIENT_LIMITS.historyChars - 1);
    const post = vi.fn<Post>(() =>
      Promise.resolve(json({ answer: `${head}🏗 og mer`, basis: 'Konsept', onTopic: true })),
    );
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    ask(root, 'Hvorfor tar råbygget så lang tid?');
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    ask(root, 'Hvorfor det?');
    await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    const [, adviser] = post.mock.calls[1][0].history as { role: string; text: string }[];
    expect(adviser).toEqual({ role: 'adviser', text: head });
  });

  const fallbacks: [string, Post, FallbackReason][] = [
    [
      'a guard miss',
      () => Promise.resolve(json({ answer: 'Det tar 98765 uker.', basis: 'x', onTopic: true })),
      'guard',
    ],
    ['a 503', () => Promise.resolve(json({ error: 'x' }, 503)), 'unavailable'],
    ['a 429', () => Promise.resolve(json({ error: 'x' }, 429)), 'unavailable'],
    ['a network error', () => Promise.reject(new TypeError('offline')), 'unavailable'],
    ['a reply that is not JSON', () => Promise.resolve(new Response('<html>', { status: 200 })), 'unavailable'],
  ];

  it.each(fallbacks)(
    '%s: the same prepared answer as without a server, captioned, with its reason in one line and no error',
    async (_, post, reason) => {
      const f = fakeFetch(true, post);
      const { root } = await startedLive(f);
      skipButton(root).click();
      q(root, '[data-action="conceptNext"]').click();
      const question = 'hvor lang tid tar råbygget?';
      const before = items(root).length;
      ask(root, question);
      await vi.waitFor(() => expect(items(root).length).toBe(before + 2));
      const added = items(root).slice(before);
      expect(added.map(li => li.dataset.kind)).toEqual(['question', 'svar']);
      const facts = factsFor(current(), 'tidsplan');
      expect(text(added[1])).toBe(preparedAnswer({ step: 'tidsplan', question, facts }, PREPARED, 'offline').text);
      expect(added[1].querySelector('.adviser-message-label')?.textContent).toBe(PREPARED_LABEL);
      // FR-17 (Oskar, 2026-12-11): the reason in one line under the answer, the basis still last; never an error.
      expect(why(added[1])).toBe(fallbackLine[reason]);
      expect(added[1].lastElementChild?.textContent).toMatch(/^Grunnlag: .+\.$/);
      expect(root.textContent).not.toMatch(/feil|error|svarer ikke/i);
      expect(typing(root).hidden).toBe(true);
    },
  );

  it('timeout: no reply within the limit gives the prepared answer and the indicator goes away', async () => {
    const post: Post = (_, signal) =>
      new Promise((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      });
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f, { timeoutMs: 20 });
    skipButton(root).click();
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    expect(typing(root).hidden).toBe(false);
    await vi.waitFor(() => expect(items(root).length).toBe(before + 2));
    expect(offlineKinds(root, before)).toEqual(['question', 'steer']);
    expect(text(items(root)[before + 1])).toBe(steerText('konsept').text);
    expect(why(items(root)[before + 1])).toBe(fallbackLine.timeout);
    expect(typing(root).hidden).toBe(true);
  });

  it('limit: after the calls are used, the next question is prepared at once with no POST, and the header says so', async () => {
    const post = vi.fn<Post>(() =>
      Promise.resolve(json({ answer: 'Det velger du selv.', basis: 'Konsept', onTopic: true })),
    );
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f, { maxCalls: 1 });
    skipButton(root).click();
    ask(root, 'Hva bør jeg velge?');
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    expect(caption(root).hidden).toBe(false);
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    expect(offlineKinds(root, before)).toEqual(['question', 'steer']);
    expect(why(items(root)[before + 1])).toBe(fallbackLine.limit);
    await settle();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('a session that throws gives the prepared answer with the "unavailable" line', async () => {
    const session: AdviserSession = {
      status: () => Promise.resolve(true),
      ask: () => Promise.reject(new Error('x')),
      atLimit: () => false,
      stats: () => ({ calls: 0, discards: 0 }),
    };
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, { ...flowDeps, adviser: () => session });
    startPlaythrough(root);
    await settle();
    skipButton(root).click();
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    await vi.waitFor(() => expect(items(root).length).toBe(before + 2));
    expect(offlineKinds(root, before)).toEqual(['question', 'steer']);
    expect(why(items(root)[before + 1])).toBe(fallbackLine.unavailable);
  });

  it('story 3.14: a reply on Konsept that names a Tidsplan figure passes; a figure in no step gets the prepared answer', async () => {
    const replies: { answer: string; basis: string; onTopic: boolean }[] = [];
    let n = 0;
    const post = vi.fn<Post>(() => Promise.resolve(json(replies[n++])));
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    const longest = factsFor(current(), 'tidsplan').find(x => x.id === 'interiorHigh')!;
    replies.push(
      { answer: `Innredningen kan ta ${longest.value} uten varsel.`, basis: `${longest.label}.`, onTopic: true },
      { answer: 'Innredningen kan ta 9999 uker.', basis: 'Ingen.', onTopic: true },
    );
    expect(guard([replies[0].answer], factsFor(current(), 'konsept'))).toBe(false);
    const before = items(root).length;
    ask(root, 'Hvor lang tid tar innredningen?');
    await vi.waitFor(() => expect(items(root).length).toBe(before + 2));
    expect(items(root).at(-1)!.dataset.kind).toBe('modelSvar');
    expect(text(items(root).at(-1)!)).toBe(replies[0].answer);
    ask(root, 'Hvor lang tid tar innredningen?');
    await vi.waitFor(() => expect(items(root).length).toBe(before + 4));
    const last = items(root).at(-1)!;
    expect(last.dataset.kind).not.toBe('modelSvar');
    expect(text(last)).not.toContain('9999');
  });

  it('story 3.14: in stage 2 a live question sends the whole plan for "bygging" at the playback week', async () => {
    const post = vi.fn<Post>(() => Promise.resolve(json({ error: 'x' }, 503)));
    let tick: (() => void) | null = null;
    const clock = {
      every: (_ms: number, fn: () => void) => {
        tick = fn;
        return () => {
          tick = null;
        };
      },
    };
    const { root } = await startedLive(fakeFetch(true, post), {}, clock);
    const set = (el: HTMLInputElement, value?: string) => {
      if (value !== undefined) el.value = value;
      else el.checked = true;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    const weeks = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };
    for (const [part, w] of Object.entries(weeks)) set(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    q(root, '[data-action="scheduleNext"]').click();
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      set(input);
    set(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    set(q<HTMLInputElement>(root, '#reserve-cost'), '4,5');
    q(root, '[data-action="riskNext"]').click();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    q(root, '[data-action="startRun"]').click();
    const W = 3;
    for (let i = 0; i < W; i++) (tick as (() => void) | null)?.();
    expect(q(root, '[data-region="run-week"]').textContent).toBe(RUN.week(W));
    ask(root, 'Hvor mye reserve har jeg igjen?');
    await settle();
    const body = post.mock.calls[0][0];
    expect(body.step).toBe('bygging');
    expect(body.facts).toEqual(contextFactsFor(current(), 'bygging', W));
    expect(body.facts.find(f => (f as { id: string }).id === 'runWeek')).toMatchObject({ value: formatWeek(W) });
  });

  it('stage 3: a live question sends the whole plan for "debrief", with the debrief\'s facts first', async () => {
    const post = vi.fn<Post>(() => Promise.resolve(json({ error: 'x' }, 503)));
    const clock = { every: () => () => undefined };
    const { root } = await startedLive(fakeFetch(true, post), {}, clock);
    const set = (el: HTMLInputElement, value?: string) => {
      if (value !== undefined) el.value = value;
      else el.checked = true;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    const weeks = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };
    for (const [part, w] of Object.entries(weeks)) set(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    q(root, '[data-action="scheduleNext"]').click();
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      set(input);
    set(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    set(q<HTMLInputElement>(root, '#reserve-cost'), '4,5');
    q(root, '[data-action="riskNext"]').click();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    q(root, '[data-action="startRun"]').click();
    // Every event decided by its first option, through to stage 3.
    for (let i = 0; i < 50 && current().stage === 'run'; i++) {
      if (!root.querySelector('.event-card')) root.querySelector<HTMLElement>('[data-action="skipToEvent"]')?.click();
      if (current().stage !== 'run') break;
      set(q<HTMLInputElement>(root, 'input[data-input="eventOption"]'));
      q(root, '[data-action="confirmChoice"]').click();
      root.querySelector<HTMLElement>('[data-action="continueRun"]')?.click();
    }
    expect(current().stage).toBe('debrief');
    ask(root, 'Hvorfor endte jeg over budsjett?');
    await settle();
    const body = post.mock.calls[0][0];
    expect(body.step).toBe('debrief');
    expect(body.facts).toEqual(contextFactsFor(current(), 'debrief'));
    expect(body.facts[0]).toEqual(factsFor(current(), 'debrief')[0]);
  });

  it('a step change while waiting: the answer uses the step it was asked on and is appended to the log', async () => {
    let reply: (r: Response) => void = () => {};
    const post = vi.fn<Post>(
      () =>
        new Promise<Response>(r => {
          reply = r;
        }),
    );
    const f = fakeFetch(true, post);
    const { root } = await startedLive(f);
    skipButton(root).click();
    const konseptFacts = contextFactsFor(current(), 'konsept');
    const before = items(root).length;
    ask(root, 'hvem vant fotballkampen?');
    await settle();
    q(root, '[data-action="conceptNext"]').click();
    expect(post.mock.calls[0][0]).toMatchObject({ step: 'konsept', facts: konseptFacts });
    reply(json({ error: 'x' }, 503));
    await vi.waitFor(() => expect(typing(root).hidden).toBe(true));
    const last = items(root).at(-1)!;
    expect(last.dataset.kind).toBe('steer');
    expect(text(last)).toBe(steerText('konsept').text);
    expect(items(root).length).toBeGreaterThan(before + 1);
  });

  it('a new playthrough gets a new session and its own status call', async () => {
    const f = fakeFetch(false, () => Promise.resolve(json({})));
    const first = await startedLive(f);
    const second = await startedLive(f);
    expect(first.adviser).toHaveBeenCalledTimes(1);
    expect(second.adviser).toHaveBeenCalledTimes(1);
    expect(f.mock.calls.map(c => String(c[0]))).toEqual(['/api/adviser/status', '/api/adviser/status']);
  });

  it('the playthrough is untouched by a model answer: no command, the same state object', async () => {
    const post = vi.fn<Post>(() =>
      Promise.resolve(json({ answer: 'Det velger du selv.', basis: 'Konsept', onTopic: true })),
    );
    const { root } = await startedLive(fakeFetch(true, post));
    skipButton(root).click();
    const state = current();
    const reduces = vi.mocked(reduce).mock.calls.length;
    ask(root, 'Hva bør jeg velge?');
    await vi.waitFor(() => expect(items(root).at(-1)?.dataset.kind).toBe('modelSvar'));
    expect(current()).toBe(state);
    expect(vi.mocked(reduce).mock.calls.length).toBe(reduces);
  });
});
