// @vitest-environment jsdom
// The Risiko og reserve step through the app (story 2.8).
// Split from app.test.ts by surface (epic 3 retro B3); the shared setup is test/appHarness.ts.
import { describe, expect, it, vi } from 'vitest';

// The landing page has its own scroll and 3D code; here we only check that mountApp hands it the root.
vi.mock('../landing', () => ({ mountLanding: vi.fn() }));
// start and reduce are wrapped (not replaced), so the tests can read the seed, the difficulty and the log.
vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  return { ...actual, start: vi.fn(actual.start), reduce: vi.fn(actual.reduce) };
});

import { formatNokAsMnok, formatNokAsMnokFine, formatWeek } from '../content/format';
import { exposureText, optionText, PLAN_SO_FAR, planSoFarText, RESPONSE_NAME, RISK, RISK_NAME } from '../content/risk';
import { planSoFarHtml } from './surfaces/risk';
import { knownRisks, responseOutcomes } from '../engine/risks';
import { BAND_NAME, EMPTY_VALUE, STEPS } from '../content/frame';
import { derive } from '../engine/derive';
import { start } from '../engine/playthrough';
import { mountApp } from './app';
import {
  current,
  figure,
  flowDeps,
  newRoot,
  q,
  setUrl,
  skipButton,
  startPlaythrough,
  stepButton,
  stepLefts,
  useAppHooks,
} from '../../test/appHarness';

useAppHooks();

// Story 2.8: the Risiko og reserve step (I/O matrix rows).

describe('Risiko og reserve step', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Starts, picks the system (default cast), fills Tidsplan and opens Risiko og reserve. */
  function risiko(system?: string, floors?: number): HTMLElement {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    if (system) fire(q<HTMLInputElement>(root, `input[data-input="system"][value="${system}"]`));
    if (floors) {
      const slider = q<HTMLInputElement>(root, '#floors-slider');
      slider.value = String(floors);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    q(root, '[data-action="conceptNext"]').click();
    for (const [part, w] of Object.entries(WEEKS)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    q(root, '[data-action="scheduleNext"]').click();
    return root;
  }

  const risks = (root: HTMLElement) =>
    [...root.querySelectorAll<HTMLElement>('fieldset.risk')].map(f => f.dataset.risk);
  const options = (root: HTMLElement, risk: string) =>
    [...root.querySelectorAll<HTMLInputElement>(`input[data-risk="${risk}"]`)].map(i => i.value);
  const radio = (root: HTMLElement, risk: string, response: string) =>
    q<HTMLInputElement>(root, `input[data-risk="${risk}"][value="${response}"]`);
  const weeks = (root: HTMLElement) => q<HTMLInputElement>(root, '#reserve-weeks');
  const cost = (root: HTMLElement) => q<HTMLInputElement>(root, '#reserve-cost');
  const next = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="riskNext"]');
  const reason = (root: HTMLElement) => q(root, '[data-region="risk-reason"]').textContent;
  const cell = (root: HTMLElement, id: string) =>
    q(root, `[data-region="consequence"] tr[data-row="${id}"] td`).textContent;
  const exposureNow = () => {
    const e = derive(current()).exposure;
    return exposureText(e.expectedTotal, e.expectedDelayTenths);
  };

  function complete(root: HTMLElement) {
    for (const id of risks(root)) fire(radio(root, id as string, 'accept'));
    fire(weeks(root), '2');
    fire(cost(root), '4,5');
  }

  it('opens with the four risks of 5 floors cast, every option, none chosen, and Neste blocked', () => {
    const root = risiko();
    expect(risks(root)).toEqual(['E4', 'E5', 'E2', 'E9']);
    expect(q(root, 'fieldset[data-risk="E2"] legend').textContent).toContain(RISK_NAME.E2);
    expect(q(root, 'fieldset[data-risk="E2"] .risk-facts').textContent).toContain('25 % sjanse');
    for (const id of ['E4', 'E5', 'E2', 'E9'])
      expect(options(root, id)).toEqual(['accept', 'reduce', 'transfer', 'avoid']);
    expect(root.querySelectorAll('input[data-input="response"]:checked')).toHaveLength(0);
    expect(next(root).getAttribute('aria-disabled')).toBe('true');
    expect(reason(root)).toBe('Velg tiltak for 4 risikoer og fyll inn reserve.');
    expect(root.querySelector('.infobar')).toBeNull();
    expect(figure(root, 'risk')).toBe(exposureNow());
    expect(q(root, '[data-region="view3d"]').hidden).toBe(false);
  });

  // R3 follow-up F14: the plan so far, in view while the risks scroll.
  const soFar = (root: HTMLElement) => q(root, '[data-region="plan-so-far"]');

  it('F14: opens with the base cost and the finish week against the targets, marked as without reserve', () => {
    const root = risiko();
    const d = derive(current());
    expect(d.plan).toBeNull();
    expect(d.planSoFar).not.toBeNull();
    expect(soFar(root).textContent).toContain(PLAN_SO_FAR.label);
    expect(q(soFar(root), '[data-so-far="cost"]').textContent).toContain(
      `${formatNokAsMnok(d.planSoFar?.cost ?? 0)} / ${formatNokAsMnok(d.targets.cost)}`,
    );
    expect(q(soFar(root), '[data-so-far="week"]').textContent).toContain(
      `${formatWeek(d.planSoFar?.week ?? 0)} / ${formatWeek(d.targets.week)}`,
    );
    expect(soFar(root).textContent).toContain(PLAN_SO_FAR.withoutReserve);
    expect(soFar(root).textContent).toContain(PLAN_SO_FAR.unanswered(d.missingResponses.length));
    // It lies inside the form, after the primary button, and is not a live region (the table announces).
    expect(soFar(root).closest('[data-region="form"]')).not.toBeNull();
    expect(soFar(root).closest('[aria-live]')).toBeNull();
    // The top bar keeps the dash until the plan is complete.
    expect(figure(root, 'budget')).toContain(EMPTY_VALUE);
  });

  it('F14: a response and the reserve change the strip at once, and the node stays', () => {
    const root = risiko();
    const node = soFar(root);
    const before = q(node, '[data-so-far="cost"]').textContent;
    fire(radio(root, 'E5', 'avoid'));
    const afterAvoid = q(soFar(root), '[data-so-far="cost"]').textContent;
    expect(afterAvoid).not.toBe(before);
    expect(afterAvoid).toContain(
      `${formatNokAsMnok(derive(current()).planSoFar?.cost ?? 0)} / ${formatNokAsMnok(derive(current()).targets.cost)}`,
    );
    const weekBefore = q(soFar(root), '[data-so-far="week"]').textContent;
    fire(weeks(root), '6');
    expect(q(soFar(root), '[data-so-far="week"]').textContent).not.toBe(weekBefore);
    // One reserve field is in the figure, and the note says the reserve is only partly filled in.
    expect(soFar(root).textContent).toContain(PLAN_SO_FAR.partReserve);
    fire(cost(root), '4,5');
    expect(soFar(root).textContent).toContain(PLAN_SO_FAR.withReserve);
    // The reserve is set, but three risks have no response: the strip does not look final.
    expect(derive(current()).missingResponses).toHaveLength(3);
    expect(soFar(root).textContent).toContain(PLAN_SO_FAR.unanswered(3));
    for (const id of risks(root)) fire(radio(root, id as string, 'accept'));
    expect(soFar(root).textContent).not.toContain('uten tiltak');
    expect(soFar(root)).toBe(node);
    // An input that changes no figure leaves the strip's nodes in place: it is written only on change.
    const figureNode = q(soFar(root), '[data-so-far="cost"]');
    fire(weeks(root), '6');
    expect(q(soFar(root), '[data-so-far="cost"]')).toBe(figureNode);
  });

  it('F14: over a target is said in words; a complete plan shows the same figures as the table', () => {
    const root = risiko();
    complete(root);
    const flagged = (name: string) => q(soFar(root), `[data-so-far="${name}"]`).classList.contains('is-over');
    const d = () => derive(current());
    // Each figure is flagged exactly when it is over its target, and then says so in words.
    expect(flagged('cost')).toBe((d().plan?.cost ?? 0) > d().targets.cost);
    expect(flagged('week')).toBe((d().plan?.week ?? 0) > d().targets.week);
    fire(cost(root), '0');
    fire(weeks(root), '0');
    expect(flagged('cost')).toBe((d().plan?.cost ?? 0) > d().targets.cost);
    expect(flagged('week')).toBe((d().plan?.week ?? 0) > d().targets.week);
    fire(cost(root), '90');
    const over = q(soFar(root), '[data-so-far="cost"]');
    expect((d().plan?.cost ?? 0) > d().targets.cost).toBe(true);
    expect(over.classList.contains('is-over')).toBe(true);
    expect(over.textContent).toContain(PLAN_SO_FAR.over);
    expect(soFar(root).querySelectorAll('.plan-so-far-over')).toHaveLength(
      [flagged('cost'), flagged('week')].filter(Boolean).length,
    );
    expect(over.textContent).toContain(formatNokAsMnok(derive(current()).plan?.cost ?? 0));
    expect(cell(root, 'planCost')).toContain(formatNokAsMnok(derive(current()).plan?.cost ?? 0));
  });

  it('F14: the dash when an estimate is missing', () => {
    expect(planSoFarText(null, { cost: 1, week: 1 })).toBeNull();
    // Over the target by less than the figure shows: equal figures are not flagged.
    const near = { cost: 171_040_000, week: 67, reserveFields: 2 as const, unanswered: 0 };
    expect(planSoFarText(near, { cost: 171_000_000, week: 67 })).toMatchObject({ costOver: false, weekOver: false });
    expect(planSoFarText({ ...near, cost: 171_100_000, week: 68 }, { cost: 171_000_000, week: 67 })).toMatchObject({
      costOver: true,
      weekOver: true,
    });
    expect(PLAN_SO_FAR.unanswered(1)).toContain('1 risiko uten tiltak');
    const html = planSoFarHtml(start({ seed: 1, difficulty: 'easy' }));
    expect(html).toContain(PLAN_SO_FAR.empty);
    expect(html).not.toContain('data-so-far');
  });

  it('every offered option of every risk shows the texts of its responseOutcomes', () => {
    const root = risiko();
    for (const cr of knownRisks(current().draft.concept)) {
      const shown = [...root.querySelectorAll<HTMLElement>(`fieldset[data-risk="${cr.risk.id}"] .risk-option`)].map(
        l => [
          l.querySelector('.option-name')?.textContent,
          l.querySelector('.option-now')?.textContent,
          l.querySelector('.option-effect')?.textContent,
        ],
      );
      const expected = responseOutcomes(cr)
        .filter(o => o.offered)
        .map(o => {
          const t = optionText(o);
          return [t.name, t.now, t.effect];
        });
      expect(shown).toEqual(expected);
    }
  });

  it('avoid says the risk is removed; reduce on E2 halves the delay to 0 weeks', () => {
    const root = risiko();
    const label = radio(root, 'E2', 'avoid').closest('label') as HTMLElement;
    expect(label.querySelector('.option-name')?.textContent).toBe(RESPONSE_NAME.avoid);
    expect(label.querySelector('.option-effect')?.textContent).toBe('risikoen fjernes');
    const reduce = radio(root, 'E2', 'reduce').closest('label') as HTMLElement;
    expect(reduce.querySelector('.option-effect')?.textContent).toMatch(/^hvis den inntreffer: 0 uker, /);
    fire(radio(root, 'E2', 'reduce'));
    expect(current().draft.choices.E2).toBe('reduce');
  });

  it('steel, 7 floors: the strike risk has no transfer option; wind is 35 %', () => {
    const root = risiko('steel', 7);
    expect(q(root, 'fieldset[data-risk="E2"] .risk-facts').textContent).toContain('35 % sjanse');
    expect(risks(root)).toEqual(['E4', 'E5', 'E2', 'E3']);
    expect(options(root, 'E3')).toEqual(['accept', 'reduce', 'avoid']);
  });

  it('choosing a response updates exposure in the table and the top bar, and the count', () => {
    const root = risiko();
    const before = figure(root, 'risk');
    fire(radio(root, 'E4', 'avoid'));
    expect(current().draft.choices.E4).toBe('avoid');
    expect(figure(root, 'risk')).toBe(exposureNow());
    expect(figure(root, 'risk')).not.toBe(before);
    const e = derive(current()).exposure;
    expect(cell(root, 'exposureCost')).toBe(formatNokAsMnokFine(e.expectedTotal));
    expect(reason(root)).toBe('Velg tiltak for 3 risikoer og fyll inn reserve.');
  });

  it('reserve: 2 weeks and "4,5" MNOK commit; the field shows "4,5"; focus stays', () => {
    const root = risiko();
    fire(weeks(root), '2');
    const el = cost(root);
    fire(el, '4,5');
    expect(current().draft.reserve).toEqual({ weeks: 2, cost: 4_500_000 });
    expect(cost(root).value).toBe('4,5');
    expect(document.activeElement).toBe(el);
  });

  it('Enter commits a reserve field', () => {
    const root = risiko();
    const el = weeks(root);
    el.focus();
    el.value = '3';
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(current().draft.reserve.weeks).toBe(3);
  });

  it('zero reserve is accepted and counts as filled', () => {
    const root = risiko();
    for (const id of risks(root)) fire(radio(root, id as string, 'accept'));
    fire(weeks(root), '0');
    fire(cost(root), '0');
    expect(current().draft.reserve).toEqual({ weeks: 0, cost: 0 });
    expect(next(root).hasAttribute('aria-disabled')).toBe(false);
  });

  it.each([
    ['weeks', '-1'],
    ['weeks', '2,5'],
    ['cost', 'abc'],
    ['cost', '1,2345'],
  ])('invalid %s "%s": no command, the field shows its last value', (field, typed) => {
    const root = risiko();
    fire(weeks(root), '2');
    fire(cost(root), '4,5');
    const before = current();
    const el = field === 'weeks' ? weeks(root) : cost(root);
    fire(el, typed);
    expect(current()).toBe(before);
    expect(el.value).toBe(field === 'weeks' ? '2' : '4,5');
  });

  it('complete: plan cost and week with reserve and bands; Neste enabled; the top bar has the plan', () => {
    const root = risiko();
    complete(root);
    const { plan, bands } = derive(current());
    expect(plan).not.toBeNull();
    expect(cell(root, 'planCost')).toBe(`${formatNokAsMnok(plan!.cost)} ${BAND_NAME[bands!.cost]}`);
    expect(cell(root, 'planWeek')).toBe(`uke ${plan!.week} ${BAND_NAME[bands!.week]}`);
    expect(next(root).hasAttribute('aria-disabled')).toBe(false);
    expect(reason(root)).toBe('');
    expect(figure(root, 'finish')).toContain(`uke ${plan!.week}`);
  });

  it('a concept change drops the old system risk and asks for the new one', () => {
    const root = risiko();
    complete(root);
    stepButton(root, 'konsept').click();
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="clt"]'));
    stepButton(root, 'risiko').click();
    expect(risks(root)).toEqual(['E4', 'E5', 'E2', 'E10']);
    expect(root.querySelectorAll('input[data-risk="E10"]:checked')).toHaveLength(0);
    expect(reason(root)).toBe('Velg tiltak for 1 risiko til.');
  });

  it('Neste logs leaving the step, opens Legg frem, and reopening keeps the choices', () => {
    const root = risiko();
    complete(root);
    next(root).click();
    expect(stepLefts('risiko')).toHaveLength(1);
    expect(stepButton(root, 'leggFrem').getAttribute('aria-current')).toBe('step');
    expect(q(root, '[data-region="form"] .step-title').textContent).toBe(STEPS.leggFrem);
    stepButton(root, 'risiko').click();
    expect(radio(root, 'E4', 'accept').checked).toBe(true);
    expect([weeks(root).value, cost(root).value]).toEqual(['2', '4,5']);
  });

  it('an invalid first entry leaves a reserve field empty; a space inside is refused', () => {
    const root = risiko();
    fire(cost(root), 'abc');
    expect(current().draft.reserve.cost).toBeNull();
    expect(cost(root).value).toBe('');
    fire(cost(root), '1 5');
    expect(current().draft.reserve.cost).toBeNull();
    fire(cost(root), ',5');
    expect(current().draft.reserve.cost).toBe(500_000);
    expect(cost(root).value).toBe('0,5');
  });

  it('the reserve fields have the right keypad and the unit as description', () => {
    const root = risiko();
    expect(weeks(root).getAttribute('inputmode')).toBe('numeric');
    expect(cost(root).getAttribute('inputmode')).toBe('decimal');
    expect(q(root, `#${cost(root).getAttribute('aria-describedby')}`).textContent).toBe(RISK.mnokUnit);
  });

  it('the top bar keeps the exposure after leaving the step, also back on Konsept', () => {
    const root = risiko();
    complete(root);
    next(root).click();
    expect(figure(root, 'risk')).toBe(exposureNow());
    stepButton(root, 'konsept').click();
    expect(figure(root, 'risk')).toBe(exposureNow());
  });

  it('Neste does nothing while something is missing', () => {
    const root = risiko();
    const before = current().log.length;
    next(root).click();
    expect(current().log).toHaveLength(before);
  });

  it('rail skip: a done Legg frem stays shut while a reserve field is empty', () => {
    const root = risiko();
    complete(root);
    next(root).click();
    stepButton(root, 'risiko').click();
    fire(weeks(root), '');
    const before = current().log.length;
    stepButton(root, 'leggFrem').click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'risiko').getAttribute('aria-current')).toBe('step');
  });

  it('the top bar shows no exposure before Risiko og reserve opens', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    expect(figure(root, 'risk')).toBe(EMPTY_VALUE);
  });
});
