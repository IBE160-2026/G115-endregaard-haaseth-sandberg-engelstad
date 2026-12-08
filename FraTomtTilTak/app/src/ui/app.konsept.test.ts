// @vitest-environment jsdom
// The Konsept step through the app (story 2.5).
// Split from app.test.ts by surface (epic 3 retro B3); the shared setup is test/appHarness.ts.
import { describe, expect, it, vi } from 'vitest';

// The landing page has its own scroll and 3D code; here we only check that mountApp hands it the root.
vi.mock('../landing', () => ({ mountLanding: vi.fn() }));
// start and reduce are wrapped (not replaced), so the tests can read the seed, the difficulty and the log.
vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  return { ...actual, start: vi.fn(actual.start), reduce: vi.fn(actual.reduce) };
});

import { CONCEPT, conceptRows } from '../content/concept';
import { SCHEDULE } from '../content/schedule';
import { BAND_NAME, STEPS } from '../content/frame';
import { derive } from '../engine/derive';
import { reduce } from '../engine/playthrough';
import { type AppDeps, mountApp } from './app';
import {
  current,
  flowDeps,
  newRoot,
  NOW,
  q,
  setUrl,
  skipButton,
  startPlaythrough,
  stepButton,
  stepLefts,
  useAppHooks,
} from '../../test/appHarness';

useAppHooks();

// Story 2.5: the Konsept step (I/O matrix rows).

describe('Konsept step', () => {
  /** Starts a playthrough and skips the meeting, so Konsept is open. */
  function konsept(d: AppDeps = flowDeps): HTMLElement {
    setUrl('/spill/');
    const root = newRoot();
    mountApp(root, d);
    startPlaythrough(root);
    skipButton(root).click();
    return root;
  }

  const slider = (root: HTMLElement) => q<HTMLInputElement>(root, '#floors-slider');
  const numberField = (root: HTMLElement) => q<HTMLInputElement>(root, '#floors-number');
  const radio = (root: HTMLElement, system: string) =>
    q<HTMLInputElement>(root, `input[name="system"][value="${system}"]`);
  const conceptNext = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="conceptNext"]');
  const row = (root: HTMLElement, id: string) => q(root, `[data-region="consequence"] tr[data-row="${id}"]`);
  const rowValue = (root: HTMLElement, id: string) => row(root, id).querySelector('td')!.textContent;

  function fire(el: HTMLInputElement, type: 'input' | 'change', value?: string) {
    if (value !== undefined) el.value = value;
    el.dispatchEvent(new Event(type, { bubbles: true }));
  }

  /** Every table value equals the formatted `derive(state).concept` of the app's current state. */
  function expectTable(root: HTMLElement) {
    const d = derive(current());
    const heightBreach = d.breaches.find(b => b.limit === 'height');
    const expected = conceptRows({
      plotArea: d.concept.plotArea,
      plotCost: d.concept.plotCost,
      buildingCost: d.concept.buildingCost,
      height: d.concept.height,
      heightLimit: heightBreach ? heightBreach.max : null,
      week: d.concept.referenceWeek,
      siteOverheadPerWeek: d.concept.siteOverheadPerWeek,
    });
    const shown = [...root.querySelectorAll('[data-region="consequence"] tr')].map(tr => [
      tr.querySelector('th')!.textContent,
      tr.querySelector('td')!.textContent,
    ]);
    expect(shown).toEqual(
      expected.map(r => [r.label, r.id === 'week' ? `${r.value} ${BAND_NAME[d.concept.weekBand]}` : r.value]),
    );
  }

  it('opens with the plot card, the start concept (5 floors, cast) and its consequences', () => {
    const root = konsept();
    expect(q(root, '.step-intro').textContent).toBe(CONCEPT.intro);
    expect([...root.querySelectorAll('.plot-facts li')].map(li => li.textContent)).toEqual([
      '140 000 kr/m² tomt',
      'maks 60 % BYA',
      'maks 28 m høyde',
    ]);
    expect([slider(root).value, numberField(root).value]).toEqual(['5', '5']);
    expect(radio(root, 'cast').checked).toBe(true);
    expect(q(root, '[data-region="consequence"] caption').textContent).toBe(CONCEPT.tableCaption);
    expectTable(root);
    expect(rowValue(root, 'siteOverhead')).toBe('0,3 MNOK per uke');
    expect(row(root, 'week').querySelector('.badge')).not.toBeNull();
    expect(q(root, '[data-region="concept-alert"]').children).toHaveLength(0);
    expect(conceptNext(root).textContent).toBe(CONCEPT.next);
    expect(conceptNext(root).hasAttribute('aria-disabled')).toBe(false);
    expect(q(root, '[data-region="warnings"]').textContent).toBe('');
  });

  it.each([3, 4, 6, 7, 8])(
    'the slider at %i floors: table from derive, number mirrors, focus and input node stay',
    n => {
      const root = konsept();
      const s = slider(root);
      s.focus();
      fire(s, 'input', String(n));
      expect(current().draft.concept.floors).toBe(n);
      expect(numberField(root).value).toBe(String(n));
      expectTable(root);
      expect(document.activeElement).toBe(s);
      expect(slider(root)).toBe(s);
      expect(q(root, '.slider-tick[data-current]').textContent).toBe(String(n));
    },
  );

  it('uses native controls, so arrows, Home and End work by keyboard: a 3–8 range in steps of 1, one radio group', () => {
    const root = konsept();
    const s = slider(root);
    expect([s.type, s.min, s.max, s.step]).toEqual(['range', '3', '8', '1']);
    expect([numberField(root).type, numberField(root).min, numberField(root).max]).toEqual(['number', '3', '8']);
    expect(q(root, `label[for="${s.id}"]`).textContent).toBe(CONCEPT.floorsLabel);
    const radios = [...root.querySelectorAll<HTMLInputElement>('input[type="radio"][data-input="system"]')];
    expect(radios.map(r => r.name)).toEqual(['system', 'system', 'system', 'system']);
    expect(q(root, '.system-options legend').textContent).toBe(CONCEPT.systemLegend);
  });

  it('moving the slider logs nothing; only leaving the step does', () => {
    const root = konsept();
    const before = current().log.length;
    for (const n of ['6', '7', '8', '7']) fire(slider(root), 'input', n);
    expect(current().log).toHaveLength(before);
  });

  it('typing a whole number in range in the number field commits it and moves the slider', () => {
    const root = konsept();
    const field = numberField(root);
    field.focus();
    fire(field, 'input', '7');
    expect(current().draft.concept.floors).toBe(7);
    expect(slider(root).value).toBe('7');
    expectTable(root);
    expect(document.activeElement).toBe(field);
  });

  it.each(['9', '2', '', '7.5'])('typing "%s" changes nothing; on change the field returns to the floors', typed => {
    const root = konsept();
    fire(numberField(root), 'input', '6');
    fire(numberField(root), 'input', typed);
    expect(current().draft.concept.floors).toBe(6);
    expect(slider(root).value).toBe('6');
    fire(numberField(root), 'change');
    expect(numberField(root).value).toBe('6');
  });

  it.each(['precast', 'steel', 'clt', 'cast'])('choosing %s updates the figures at once and keeps focus', system => {
    const root = konsept();
    fire(slider(root), 'input', '7');
    const r = radio(root, system);
    r.focus();
    r.checked = true;
    fire(r, 'change');
    expect(current().draft.concept.system).toBe(system);
    expectTable(root);
    expect(document.activeElement).toBe(r);
  });

  it('8 floors: red InfoBar, red height row with its limit, 1 varsel, Neste blocked with a visible reason', () => {
    const root = konsept();
    fire(slider(root), 'input', '8');
    const alert = q(root, '[data-region="concept-alert"]');
    expect(alert.getAttribute('aria-live')).toBe('assertive');
    expect(alert.querySelector('.infobar-error p')?.textContent).toBe(
      'Over høydegrensen. 8 etasjer gir 32 m; tomta tillater maks 28 m.',
    );
    expect(row(root, 'height').classList.contains('row-bad')).toBe(true);
    expect(rowValue(root, 'height')).toBe('32 m (maks 28 m)');
    expect(q(root, '[data-region="warnings"]').textContent).toBe('1 varsel');
    const next = conceptNext(root);
    expect(next.getAttribute('aria-disabled')).toBe('true');
    expect(next.tagName).toBe('BUTTON');
    expect(next.hasAttribute('disabled')).toBe(false);
    const reason = q(root, `#${next.getAttribute('aria-describedby')}`);
    expect(reason.textContent).toBe('Velg 7 etasjer eller færre for å gå videre.');
  });

  it('a blocked Neste does nothing on click: no log entry, Konsept stays open', () => {
    const root = konsept();
    fire(slider(root), 'input', '8');
    const before = current().log.length;
    conceptNext(root).click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'konsept').getAttribute('aria-current')).toBe('step');
  });

  it('back within the limit clears the InfoBar, the red row, the count and the reason', () => {
    const root = konsept();
    fire(slider(root), 'input', '8');
    fire(slider(root), 'input', '7');
    expect(q(root, '[data-region="concept-alert"]').children).toHaveLength(0);
    expect(row(root, 'height').classList.contains('row-bad')).toBe(false);
    expect(rowValue(root, 'height')).toBe('28 m');
    expect(q(root, '[data-region="warnings"]').textContent).toBe('');
    expect(conceptNext(root).hasAttribute('aria-disabled')).toBe(false);
    expect(q(root, '[data-region="concept-reason"]').textContent).toBe('');
  });

  it('the rail cannot skip a blocked Konsept: a done Tidsplan stays shut at 8 floors, opens again at 7', () => {
    const root = konsept();
    conceptNext(root).click();
    stepButton(root, 'konsept').click();
    fire(slider(root), 'input', '8');
    const before = current().log.length;
    stepButton(root, 'tidsplan').click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'konsept').getAttribute('aria-current')).toBe('step');
    stepButton(root, 'oppdrag').click();
    expect(stepButton(root, 'oppdrag').getAttribute('aria-current')).toBe('step');
    stepButton(root, 'konsept').click();
    fire(slider(root), 'input', '7');
    stepButton(root, 'tidsplan').click();
    expect(stepButton(root, 'tidsplan').getAttribute('aria-current')).toBe('step');
  });

  it('the table sits in a polite live region; an input replaces only the rows that changed', () => {
    const root = konsept();
    const live = q(root, '[data-region="consequence-live"]');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(q(root, '[data-region="consequence"]').hasAttribute('aria-live')).toBe(false);
    const cell = (id: string) => row(root, id).querySelector('td');
    const [overhead, area, table] = [cell('siteOverhead'), cell('plotArea'), q(root, '.consequence-table')];
    fire(slider(root), 'input', '6');
    expect(q(root, '[data-region="consequence-live"]')).toBe(live);
    expect(q(root, '.consequence-table')).toBe(table);
    expect(cell('siteOverhead')).toBe(overhead);
    expect(cell('plotArea')).not.toBe(area);
    expectTable(root);
    conceptNext(root).click();
    expect(q(root, '[data-region="consequence"] caption').textContent).toBe(SCHEDULE.tableCaption);
  });

  it('5 floors, cast: the exact rows and the band badge', () => {
    const root = konsept();
    const shown = [...root.querySelectorAll('[data-region="consequence"] tr')].map(tr => [
      tr.querySelector('th')!.textContent,
      tr.querySelector('td')!.textContent,
    ]);
    const nb = String.fromCharCode(0xa0);
    expect(shown).toEqual([
      ['Tomteareal', '767 m²'],
      ['Tomtekostnad', `107,4${nb}MNOK`],
      ['Byggekostnad', `67,4${nb}MNOK`],
      ['Høyde', '20 m'],
      ['Ferdig', 'uke 60 På mål'],
      ['Rigg og drift', `0,3${nb}MNOK per uke`],
    ]);
    const badge = q(root, 'tr[data-row="week"] .badge');
    expect([badge.dataset.band, badge.classList.contains('badge-ok')]).toEqual(['on', true]);
  });

  it('the slider commits on input only: the change at the end of a drag dispatches nothing', () => {
    const root = konsept();
    fire(slider(root), 'input', '6');
    const calls = vi.mocked(reduce).mock.calls.length;
    fire(slider(root), 'change');
    expect(vi.mocked(reduce).mock.calls.length).toBe(calls);
  });

  it('the number field has its own name, so it is not read as a second slider', () => {
    const root = konsept();
    expect(numberField(root).getAttribute('aria-label')).toBe(CONCEPT.floorsNumberLabel);
    expect(CONCEPT.floorsNumberLabel).not.toBe(CONCEPT.floorsLabel);
  });

  it('reopening Konsept at 8 floors does not rewrite the InfoBar on the next input', () => {
    const root = konsept();
    fire(slider(root), 'input', '8');
    stepButton(root, 'oppdrag').click();
    stepButton(root, 'konsept').click();
    const bar = q(root, '.infobar-error');
    const steel = radio(root, 'steel');
    steel.checked = true;
    fire(steel, 'change');
    expect(q(root, '.infobar-error')).toBe(bar);
  });

  it('Neste logs leaving Konsept, opens Tidsplan and marks Konsept done; reopening keeps the concept', () => {
    const root = konsept();
    fire(slider(root), 'input', '7');
    const r = radio(root, 'steel');
    r.checked = true;
    fire(r, 'change');
    conceptNext(root).click();
    const left = stepLefts('konsept');
    expect(left).toHaveLength(1);
    expect(left[0].at).toBe(NOW);
    expect(stepButton(root, 'tidsplan').getAttribute('aria-current')).toBe('step');
    expect(stepButton(root, 'konsept').getAttribute('data-status')).toBe('done');
    const heading = q(root, '[data-region="form"] .step-title');
    expect(heading.textContent).toBe(STEPS.tidsplan);
    expect(document.activeElement).toBe(heading);
    expect(q(root, '[data-region="consequence"] caption').textContent).toBe(SCHEDULE.tableCaption);
    stepButton(root, 'konsept').click();
    expect([slider(root).value, numberField(root).value]).toEqual(['7', '7']);
    expect(radio(root, 'steel').checked).toBe(true);
    expectTable(root);
  });

  it('the 3D card shows the empty site in the meeting and the concept from Konsept on, red floor at 8', async () => {
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({ getExtension: () => null } as unknown as RenderingContext);
    try {
      const view = { update: vi.fn(), setActive: vi.fn(), dispose: vi.fn() };
      const root = konsept({ ...flowDeps, view3d: () => Promise.resolve(view) });
      await new Promise(r => setTimeout(r, 0));
      const last = () => view.update.mock.calls.at(-1)![0];
      expect(last()).toMatchObject({ kind: 'building', floors: 5, system: 'cast', floorsOverLimit: 0 });
      fire(slider(root), 'input', '8');
      expect(last()).toMatchObject({ kind: 'building', floors: 8, floorsOverLimit: 1 });
      expect(last().footprintM2).toBe(derive(current()).concept.footprint);
      expect(q(root, '.view-title').textContent).toContain('8 etasjer');
      const steel = radio(root, 'steel');
      steel.checked = true;
      fire(steel, 'change');
      expect(last()).toMatchObject({ kind: 'building', floors: 8, system: 'steel' });
      expect(last().footprintM2).toBe(derive(current()).concept.footprint);
      stepButton(root, 'oppdrag').click();
      expect(last()).toMatchObject({ kind: 'empty' });
    } finally {
      getContext.mockRestore();
    }
  });

  describe('the building takes shape step by step (story 2.14)', () => {
    /** Konsept with a fake 3D view; `look` is the look of the last state the view got. */
    async function withView(run: (root: HTMLElement, look: () => string | undefined) => void) {
      const getContext = vi
        .spyOn(HTMLCanvasElement.prototype, 'getContext')
        .mockReturnValue({ getExtension: () => null } as unknown as RenderingContext);
      try {
        const view = { update: vi.fn(), setActive: vi.fn(), dispose: vi.fn() };
        const root = konsept({ ...flowDeps, view3d: () => Promise.resolve(view) });
        await new Promise(r => setTimeout(r, 0));
        run(root, () => view.update.mock.calls.at(-1)?.[0].look);
      } finally {
        getContext.mockRestore();
      }
    }

    it('an outline until a system is chosen; the floors still change it; the header says "omriss"', async () => {
      await withView((root, look) => {
        expect(look()).toBe('outline');
        expect(q(root, '.view-title').textContent).toContain('omriss');
        fire(slider(root), 'input', '8');
        expect(look()).toBe('outline');
        const steel = radio(root, 'steel');
        steel.checked = true;
        fire(steel, 'change');
        expect(look()).toBe('material');
        expect(q(root, '.view-title').textContent).toContain('stål');
      });
    });

    it('a click on the preselected system is a choice too', async () => {
      await withView((root, look) => {
        expect(radio(root, 'cast').checked).toBe(true);
        radio(root, 'cast').click();
        expect(look()).toBe('material');
      });
    });

    it('leaving Konsept untouched gives the material, also back in Konsept; a new playthrough starts with the outline', async () => {
      await withView((root, look) => {
        conceptNext(root).click();
        expect(look()).toBe('material');
        stepButton(root, 'konsept').click();
        expect(look()).toBe('material');
      });
      await withView((_root, look) => {
        expect(look()).toBe('outline');
      });
    });
  });
});
