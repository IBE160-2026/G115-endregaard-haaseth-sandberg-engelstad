// @vitest-environment jsdom
// Term explanations on every card through the app (story 2.10).
// Split from app.test.ts by surface (epic 3 retro B3); the shared setup is test/appHarness.ts.
import { afterEach, describe, expect, it, vi } from 'vitest';

// The landing page has its own scroll and 3D code; here we only check that mountApp hands it the root.
vi.mock('../landing', () => ({ mountLanding: vi.fn() }));
// start and reduce are wrapped (not replaced), so the tests can read the seed, the difficulty and the log.
vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  return { ...actual, start: vi.fn(actual.start), reduce: vi.fn(actual.reduce) };
});

import { MEETING } from '../content/meeting';
import { TERM_IDS, TERMS } from '../content/terms';
import { mountApp } from './app';
import { LEAVE_DELAY, TERM_SKIP, termPattern } from './terms';
import {
  current,
  flowDeps,
  newRoot,
  nextButton,
  q,
  setUrl,
  shownLines,
  skipButton,
  startPlaythrough,
  useAppHooks,
} from '../../test/appHarness';

useAppHooks();

// Story 2.10: term explanations on every card (I/O matrix rows and the scan).
// One test below switches to fake timers for the popover's leave delay; never let them reach the next test.
afterEach(() => {
  vi.useRealTimers();
});

describe('term explanations', () => {
  const WEEKS = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };
  const CARDS = ['key-figures', 'form', 'consequence', 'gantt', 'dialog'];

  function fire(el: HTMLInputElement, value?: string) {
    el.focus();
    if (value !== undefined) el.value = value;
    else el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /**
   * On every visible card: the first occurrence of each listed term (in reading order, outside
   * controls and drawings) is the one marked, it is the only mark, and it is described by its text.
   */
  function expectScan(root: HTMLElement, where: string) {
    for (const name of CARDS) {
      const card = root.querySelector<HTMLElement>(`[data-region="${name}"]`);
      if (!card || card.hidden) continue;
      const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, {
        acceptNode: n => (n.parentElement?.closest(TERM_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
      });
      for (const id of TERM_IDS) {
        let first: Text | null = null;
        for (let n = walker.nextNode(); n && !first; n = walker.nextNode()) {
          if (termPattern(id).test((n as Text).data)) first = n as Text;
        }
        walker.currentNode = card;
        const marks = card.querySelectorAll(`.term[data-term="${id}"]`);
        const label = `${where} / ${name} / ${id}`;
        if (!first) {
          expect(marks.length, label).toBe(0);
          continue;
        }
        expect(marks.length, label).toBe(1);
        expect(first.parentElement?.closest('.term'), label).toBe(marks[0]);
        expect(q(root, `#${marks[0].getAttribute('aria-describedby')}`).textContent, label).toBe(TERMS[id].explanation);
      }
    }
  }

  const marked = (root: HTMLElement, name: string) =>
    [...root.querySelectorAll<HTMLElement>(`[data-region="${name}"] .term`)].map(m => m.dataset.term);
  const popover = (root: HTMLElement) => q(root, '#term-popover');

  it('every card of every stage 1 step and the dialog passes the scan, also after re-renders', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    expectScan(root, 'oppdrag');
    // Every meeting line, including the one with the budget in MNOK, and the top bar as it fills.
    while (nextButton(root).textContent !== MEETING.end) {
      nextButton(root).click();
      expectScan(root, `oppdrag line ${shownLines(root).length}`);
    }
    expect(marked(root, 'form')).toContain('mnok');
    expect(marked(root, 'key-figures')).toContain('mnok');
    nextButton(root).click();
    expectScan(root, 'konsept');
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="clt"]'));
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = '6';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    expectScan(root, 'konsept clt 6');
    expect(marked(root, 'form')).toContain('clt');
    expect(marked(root, 'form')).toContain('bya');
    fire(q<HTMLInputElement>(root, 'input[data-input="system"][value="cast"]'));
    q(root, '[data-action="conceptNext"]').click();
    expectScan(root, 'tidsplan empty');
    for (const [part, w] of Object.entries(WEEKS)) fire(q<HTMLInputElement>(root, `#duration-${part}`), String(w));
    expectScan(root, 'tidsplan filled');
    expect(q(root, '[data-region="gantt"] .term[data-term="kritiskLinje"]').closest('.gantt-legend')).not.toBeNull();
    q(root, '[data-action="scheduleNext"]').click();
    expectScan(root, 'risiko');
    for (const input of root.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
      fire(input);
    fire(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    fire(q<HTMLInputElement>(root, '#reserve-cost'), '4,5');
    expectScan(root, 'risiko complete');
    expect(marked(root, 'form')).toEqual(expect.arrayContaining(['reserve', 'mnok', 'riggOgDrift']));
    q(root, '[data-action="riskNext"]').click();
    expectScan(root, 'leggFrem');
    expect(q(root, '[data-region="form"] .term[data-term="kritiskLinje"]').closest('.gantt-legend')).not.toBeNull();
    expect(q(root, '[data-region="form"] .term[data-term="reserve"]').closest('tr')?.dataset.row).toBe('reserve');
    q(root, '[data-action="approve"]').click();
    expectScan(root, 'dialog');
    expect(marked(root, 'dialog')).toContain('mnok');
    q(root, '[data-action="confirmApprove"]').click();
    expectScan(root, 'approved');
    expect(marked(root, 'key-figures')).toContain('mnok');
  });

  it('a re-render keeps the marks and does not rewrite consequence rows whose text is unchanged', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    const before = [...root.querySelectorAll<HTMLElement>('[data-region="consequence"] tr[data-row]')].map(r => ({
      row: r,
      text: r.textContent,
      cell: r.querySelector('td'),
    }));
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = '4';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    expectScan(root, 'konsept 4');
    const unchanged = before.filter(b => b.row.textContent === b.text);
    const changed = before.filter(b => b.row.textContent !== b.text);
    expect(unchanged.length).toBeGreaterThan(0);
    expect(changed.length).toBeGreaterThan(0);
    for (const b of unchanged) expect(b.row.querySelector('td'), b.row.dataset.row).toBe(b.cell);
  });

  it('CLT in the system option: clicking it never changes the system; focusing the option shows it', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    const mark = q(root, '[data-region="form"] .term[data-term="clt"]');
    const radio = q<HTMLInputElement>(root, 'input[data-input="system"][value="clt"]');
    expect(mark.closest('label')?.contains(radio)).toBe(true);
    expect(mark.hasAttribute('tabindex')).toBe(false);
    expect(radio.getAttribute('aria-describedby')).toContain('term-text-clt');
    const system = current().draft.concept.system;
    mark.click();
    expect(radio.checked).toBe(false);
    expect(current().draft.concept.system).toBe(system);
    radio.focus();
    expect(popover(root).hidden).toBe(false);
    expect(popover(root).textContent).toBe(TERMS.clt.explanation);
  });

  it('closing the dialog closes a box opened on one of its terms', () => {
    const root = (() => {
      setUrl('?ramme');
      const r = newRoot();
      mountApp(r, flowDeps);
      startPlaythrough(r);
      skipButton(r).click();
      q(r, '[data-action="conceptNext"]').click();
      for (const [part, w] of Object.entries(WEEKS)) fire(q<HTMLInputElement>(r, `#duration-${part}`), String(w));
      q(r, '[data-action="scheduleNext"]').click();
      for (const input of r.querySelectorAll<HTMLInputElement>('input[data-input="response"][value="accept"]'))
        fire(input);
      fire(q<HTMLInputElement>(r, '#reserve-weeks'), '2');
      fire(q<HTMLInputElement>(r, '#reserve-cost'), '4,5');
      q(r, '[data-action="riskNext"]').click();
      return r;
    })();
    q(root, '[data-action="approve"]').click();
    q(root, '[data-region="dialog"] .term').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(popover(root).hidden).toBe(false);
    q(root, '[data-action="cancelApprove"]').click();
    expect(popover(root).hidden).toBe(true);
  });

  it('hover and focus open the explanation; Esc closes it and keeps an open dialog open', () => {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    const mnok = q(root, '[data-region="key-figures"] .term[data-term="mnok"]');
    vi.useFakeTimers();
    mnok.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(popover(root).hidden).toBe(false);
    expect(popover(root).textContent).toBe(TERMS.mnok.explanation);
    mnok.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: root }));
    vi.advanceTimersByTime(LEAVE_DELAY);
    expect(popover(root).hidden).toBe(true);
    mnok.focus();
    expect(popover(root).hidden).toBe(false);
    mnok.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(popover(root).hidden).toBe(true);
    expect(document.activeElement).toBe(mnok);
  });
});
