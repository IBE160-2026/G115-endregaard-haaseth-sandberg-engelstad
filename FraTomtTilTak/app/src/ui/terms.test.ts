// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TERMS } from '../content/terms';
import {
  LEAVE_DELAY,
  markTerms,
  plainHtml,
  TERM_POPOVER_ID,
  termDescriptionId,
  termSupportHtml,
  wireTerms,
} from './terms';

function card(html: string): HTMLElement {
  const el = document.createElement('section');
  el.innerHTML = html;
  document.body.replaceChildren(el);
  return el;
}

const marks = (el: HTMLElement) =>
  [...el.querySelectorAll<HTMLElement>('.term')].map(m => [m.dataset.term, m.textContent]);

describe('markTerms (story 2.10)', () => {
  it('marks only the first occurrence of each term, with its explanation as description', () => {
    const el = card('<p>Budsjett 171 MNOK</p><p>Plan 180 MNOK og reserve 2 MNOK</p>');
    markTerms(el);
    expect(marks(el)).toEqual([
      ['mnok', 'MNOK'],
      ['reserve', 'reserve'],
    ]);
    const mnok = el.querySelector<HTMLElement>('[data-term="mnok"]')!;
    expect(mnok.parentElement?.textContent).toBe('Budsjett 171 MNOK');
    expect(mnok.tabIndex).toBe(0);
    expect(mnok.getAttribute('aria-describedby')).toBe(termDescriptionId('mnok'));
    expect(el.textContent).toBe('Budsjett 171 MNOKPlan 180 MNOK og reserve 2 MNOK');
  });

  it('matches words in any case and abbreviations only in capitals, as whole words', () => {
    const el = card('<p>Reserve i uker. Det er bra. Reserven. BRA-tall. Areal i BRA.</p>');
    markTerms(el);
    expect(marks(el)).toEqual([
      ['reserve', 'Reserve'],
      ['bra', 'BRA'],
    ]);
    // "bra" and "Reserven" are other words; "BRA-tall" counts, as a hyphen is no letter.
    expect(el.querySelector('[data-term="bra"]')?.parentElement?.textContent).toContain('BRA-tall');
  });

  it('finds "% BYA" whole and phrases across words', () => {
    const el = card('<li>maks 35 % BYA</li><p>Alle ligger på kritisk linje. Rigg og drift koster.</p>');
    markTerms(el);
    expect(marks(el)).toEqual([
      ['bya', '% BYA'],
      ['kritiskLinje', 'kritisk linje'],
      ['riggOgDrift', 'Rigg og drift'],
    ]);
  });

  it('finds forms across any white space and a percent sign after a digit', () => {
    const nbsp = String.fromCharCode(0xa0);
    const el = card(`<p>maks 35${nbsp}%${nbsp}BYA</p><p>35%BYA</p><p>rigg og\n drift og kritisk  linje</p>`);
    markTerms(el);
    expect(marks(el)).toEqual([
      ['bya', `%${nbsp}BYA`],
      ['riggOgDrift', 'rigg og\n drift'],
      ['kritiskLinje', 'kritisk  linje'],
    ]);
    // Written without a space, the percent sign is still part of the term.
    const tight = card('<p>35%BYA</p>');
    markTerms(tight);
    expect(marks(tight)).toEqual([['bya', '%BYA']]);
  });

  it('skips links, summaries, screen-reader-only text and the closed part of a details', () => {
    const el = card(
      '<a href="#">MNOK</a><details><summary>Vis MNOK</summary><p>Skjult MNOK</p></details>' +
        '<span class="visually-hidden">MNOK</span><p>Synlig MNOK</p>',
    );
    markTerms(el);
    expect(el.querySelector('.term')?.parentElement?.textContent).toBe('Synlig MNOK');
    el.querySelector('details')!.open = true;
    markTerms(el);
    expect(el.querySelector('.term')?.parentElement?.textContent).toBe('Skjult MNOK');
    expect(el.querySelectorAll('.term')).toHaveLength(1);
  });

  it("a mark in a label is not focusable; the label's control carries the description", () => {
    const el = card('<label><input type="radio" name="s" id="r"><span>Massivtre (CLT)</span></label>');
    markTerms(el);
    const mark = el.querySelector<HTMLElement>('[data-term="clt"]')!;
    expect(mark.hasAttribute('tabindex')).toBe(false);
    expect(el.querySelector('#r')?.getAttribute('aria-describedby')).toBe(termDescriptionId('clt'));
    markTerms(el);
    expect(el.querySelector('#r')?.getAttribute('aria-describedby')).toBe(termDescriptionId('clt'));
  });

  it('plainHtml gives the HTML without marks or term descriptions', () => {
    const html = '<label><input type="radio" aria-describedby="x">CLT</label><p>1 MNOK</p>';
    const el = card(html);
    markTerms(el);
    expect(el.innerHTML).not.toBe(html);
    expect(plainHtml(el)).toBe(html);
  });

  it('never marks inside controls, hidden text or drawings', () => {
    const el = card(
      '<button>Reserve</button><select><option>MNOK</option></select><svg><text>CLT</text></svg>' +
        '<span aria-hidden="true">MNOK</span><p hidden>CLT</p><p>Til slutt MNOK</p>',
    );
    markTerms(el);
    expect(marks(el)).toEqual([['mnok', 'MNOK']]);
    expect(el.querySelector('.term')?.parentElement?.textContent).toBe('Til slutt MNOK');
  });

  it('is idempotent and moves the mark when an earlier occurrence appears', () => {
    const el = card('<p id="a">Ingen tall</p><p id="b">Plan 180 MNOK</p>');
    markTerms(el);
    const first = el.querySelector('.term');
    markTerms(el);
    expect(el.querySelector('.term')).toBe(first);
    el.querySelector('#a')!.textContent = 'Mål 171 MNOK';
    markTerms(el);
    expect(el.querySelectorAll('.term')).toHaveLength(1);
    expect(el.querySelector('.term')?.parentElement?.id).toBe('a');
    expect(el.querySelector('#b')?.innerHTML).toBe('Plan 180 MNOK');
  });

  it('works on a template fragment, so a fresh table compares equal to the shown one', () => {
    const html = '<table><tr data-row="x"><td>1 MNOK</td></tr></table>';
    const shown = card(html);
    markTerms(shown);
    const fresh = document.createElement('template');
    fresh.innerHTML = html;
    markTerms(fresh.content);
    expect(fresh.content.querySelector('tr')?.innerHTML).toBe(shown.querySelector('tr')?.innerHTML);
  });
});

describe('term popover (story 2.10)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function mounted() {
    const root = document.createElement('div');
    root.innerHTML = `<section id="c"><p>Plan 180 MNOK og reserve</p><button id="b">Knapp</button></section>${termSupportHtml()}`;
    document.body.replaceChildren(root);
    markTerms(root.querySelector('#c')!);
    const popover = wireTerms(root);
    const pop = root.querySelector<HTMLElement>(`#${TERM_POPOVER_ID}`)!;
    const mark = (id: string) => root.querySelector<HTMLElement>(`[data-term="${id}"]`)!;
    return { root, popover, pop, mark };
  }

  it('has a hidden description per term with the explanation', () => {
    const { root } = mounted();
    expect(root.querySelector(`#${termDescriptionId('mnok')}`)?.textContent).toBe(TERMS.mnok.explanation);
    expect(root.querySelector('.term-texts')?.hasAttribute('hidden')).toBe(true);
  });

  it('opens on hover and closes when the pointer leaves', () => {
    const { pop, mark } = mounted();
    mark('mnok').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(pop.hidden).toBe(false);
    expect(pop.textContent).toBe(TERMS.mnok.explanation);
    // Screen readers get the text as the term's description; the box only repeats it visually.
    expect(pop.getAttribute('aria-hidden')).toBe('true');
    mark('mnok').dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    expect(pop.hidden).toBe(false);
    vi.advanceTimersByTime(LEAVE_DELAY);
    expect(pop.hidden).toBe(true);
  });

  it('stays open while the pointer moves onto the box, and closes when it leaves the box', () => {
    const { pop, mark } = mounted();
    mark('mnok').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    mark('mnok').dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: pop }));
    expect(pop.hidden).toBe(false);
    pop.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    vi.advanceTimersByTime(LEAVE_DELAY);
    expect(pop.hidden).toBe(true);
  });

  it('stays open while the pointer crosses the gap between the term and the box (WCAG 1.4.13)', () => {
    const { root, pop, mark } = mounted();
    const gap = root.querySelector<HTMLElement>('#c')!;
    mark('mnok').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    // On its way down the pointer is first over the card around the term, in the gap, then over the box.
    mark('mnok').dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: gap }));
    vi.advanceTimersByTime(LEAVE_DELAY - 1);
    pop.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: gap }));
    vi.advanceTimersByTime(LEAVE_DELAY);
    expect(pop.hidden).toBe(false);
    expect(pop.textContent).toBe(TERMS.mnok.explanation);
  });

  it('marks the side of the box, so its bridge covers the gap toward the term', () => {
    const { pop, mark } = mounted();
    mark('mnok').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    // jsdom has no layout: the mark is at the top of a tall window, so the box goes below.
    expect(pop.dataset.side).toBe('below');
  });

  it('stays open when the pointer goes from the box back to the term', () => {
    const { pop, mark } = mounted();
    mark('mnok').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    pop.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    mark('mnok').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    vi.advanceTimersByTime(LEAVE_DELAY);
    expect(pop.hidden).toBe(false);
  });

  it('scrolling while a close is pending closes the box at once and for good', () => {
    const { pop, mark } = mounted();
    mark('mnok').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    mark('mnok').dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    globalThis.dispatchEvent(new Event('scroll'));
    expect(pop.hidden).toBe(true);
    mark('mnok').focus();
    vi.advanceTimersByTime(LEAVE_DELAY);
    expect(pop.textContent).toBe(TERMS.mnok.explanation);
    expect(pop.hidden).toBe(false);
  });

  it('a pending close does nothing once the root is gone', () => {
    const { root, mark } = mounted();
    mark('mnok').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    mark('mnok').dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    root.remove();
    expect(() => vi.advanceTimersByTime(LEAVE_DELAY)).not.toThrow();
  });

  it('a pointer that left does not reopen the box after Esc closed it', () => {
    const { pop, mark } = mounted();
    mark('mnok').focus();
    mark('reserve').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    mark('reserve').dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    mark('mnok').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    vi.advanceTimersByTime(LEAVE_DELAY);
    expect(pop.hidden).toBe(true);
  });

  it('after hovering another term, the box returns to the focused one', () => {
    const { pop, mark } = mounted();
    mark('mnok').focus();
    mark('reserve').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(pop.textContent).toBe(TERMS.reserve.explanation);
    mark('reserve').dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    vi.advanceTimersByTime(LEAVE_DELAY);
    expect(pop.hidden).toBe(false);
    expect(pop.textContent).toBe(TERMS.mnok.explanation);
  });

  it('opens on focus, follows focus to the next term, and closes on blur', () => {
    const { root, pop, mark } = mounted();
    mark('mnok').focus();
    expect(pop.hidden).toBe(false);
    mark('reserve').focus();
    expect(pop.textContent).toBe(TERMS.reserve.explanation);
    root.querySelector<HTMLElement>('#b')!.focus();
    expect(pop.hidden).toBe(true);
  });

  it('Esc closes it, keeps focus on the term and goes no further', () => {
    const { pop, mark } = mounted();
    mark('mnok').focus();
    let reached = false;
    const later = () => {
      reached = true;
    };
    document.addEventListener('keydown', later);
    mark('mnok').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    document.removeEventListener('keydown', later);
    expect(pop.hidden).toBe(true);
    expect(document.activeElement).toBe(mark('mnok'));
    expect(reached).toBe(false);
  });
});
