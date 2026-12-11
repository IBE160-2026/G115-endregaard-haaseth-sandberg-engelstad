// Term explanations (story 2.10, UX-DR17). After each render, `markTerms` marks the first occurrence
// of each listed term on a card with a dotted underline; hover or keyboard focus opens one shared
// popover with the explanation from content, and Esc closes it. The explanation is also the term's
// accessible description, so a screen reader gets it without opening anything.
//
// A term is found inside one text node: a term split across elements ("kritisk <b>linje</b>") is
// not found, so content keeps each term in one piece. A mark inside a <label> is not focusable and
// does not activate the label; its control carries the description and opens the popover on focus.
import { TERM_IDS, TERMS, type TermId } from '../content/terms';

/** Ids of the hidden description texts and the shared popover. */
export const termDescriptionId = (id: TermId) => `term-text-${id}`;
export const TERM_POPOVER_ID = 'term-popover';

/**
 * Text inside these is never marked: controls and links, drawings, hidden or screen-reader-only text,
 * and the closed part of a <details>.
 */
export const TERM_SKIP = [
  'button',
  'input',
  'select',
  'option',
  'textarea',
  'a',
  'summary',
  '[role="button"]',
  '[contenteditable]',
  'svg',
  'canvas',
  '[aria-hidden="true"]',
  '[hidden]',
  '.visually-hidden',
  'details:not([open]) > :not(summary)',
].join(', ');

const SKIP = `${TERM_SKIP}, .term`;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * One form as a pattern: words joined by any white space (also a line break or NBSP), and a
 * letter-or-digit boundary only on a side that is itself a letter or digit ("35 %BYA" still matches).
 */
function formPattern(form: string): string {
  const body = form.trim().split(/\s+/).map(escapeRegExp).join('\\s+');
  const wordStart = /^[\p{L}\p{N}]/u.test(form) ? '(?<![\\p{L}\\p{N}])' : '';
  const wordEnd = /[\p{L}\p{N}]$/u.test(form) ? '(?![\\p{L}\\p{N}])' : '';
  return `${wordStart}${body}${wordEnd}`;
}

const PATTERNS: Record<TermId, RegExp> = Object.fromEntries(
  TERM_IDS.map(id => {
    const { matches, caseSensitive } = TERMS[id];
    // Longest form first, so "% BYA" wins over "BYA".
    const forms = [...matches].sort((a, b) => b.length - a.length).map(formPattern);
    return [id, new RegExp(forms.join('|'), caseSensitive ? 'u' : 'iu')];
  }),
) as Record<TermId, RegExp>;

/** The pattern a term is found by. */
export const termPattern = (id: TermId): RegExp => PATTERNS[id];

/** The hidden description texts and the popover, placed once outside the frame's grid. */
export function termSupportHtml(): string {
  const texts = TERM_IDS.map(
    id => `<span id="${termDescriptionId(id)}">${escapeHtml(TERMS[id].explanation)}</span>`,
  ).join('');
  // The popover repeats the description visually; screen readers already get it, so it is aria-hidden.
  return `
<div class="term-texts" hidden>${texts}</div>
<div class="term-popover" id="${TERM_POPOVER_ID}" aria-hidden="true" hidden></div>`;
}

/** The text nodes of a container in document order, outside skipped elements and existing marks. */
function textNodes(container: ParentNode): Text[] {
  const doc = (container as Node).ownerDocument ?? document;
  const walker = doc.createTreeWalker(container as Node, NodeFilter.SHOW_TEXT, {
    acceptNode: node => (node.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);
  return nodes;
}

interface Hit {
  readonly id: TermId;
  readonly node: Text;
  readonly index: number;
  readonly length: number;
}

/** The first occurrence of each term among the nodes (one walk for all terms). */
function firstHits(nodes: readonly Text[]): Map<TermId, Hit> {
  const hits = new Map<TermId, Hit>();
  for (const node of nodes) {
    for (const id of TERM_IDS) {
      if (hits.has(id)) continue;
      const match = PATTERNS[id].exec(node.data);
      if (match) hits.set(id, { id, node, index: match.index, length: match[0].length });
    }
    if (hits.size === TERM_IDS.length) break;
  }
  return hits;
}

/** True when `a` comes before `b` in document order. */
const before = (a: Node, b: Node) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

/** Replaces a mark with its text, joined to the text beside it (only there, not the whole parent). */
function unmark(mark: Element): void {
  const parent = mark.parentNode;
  if (!parent) return;
  const text = (mark.ownerDocument ?? document).createTextNode(mark.textContent ?? '');
  parent.replaceChild(text, mark);
  const prev = text.previousSibling;
  if (prev?.nodeType === Node.TEXT_NODE) {
    (prev as Text).appendData(text.data);
    text.remove();
    const next = prev.nextSibling;
    if (next?.nodeType === Node.TEXT_NODE) {
      (prev as Text).appendData((next as Text).data);
      next.remove();
    }
  } else if (text.nextSibling?.nodeType === Node.TEXT_NODE) {
    const next = text.nextSibling as Text;
    text.appendData(next.data);
    next.remove();
  }
}

/** The description ids on an element, as a list. */
const describedBy = (el: Element) => (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);

/** Gives a label's control the term's description too (a mark in a label is not focusable). */
function describeControl(mark: HTMLElement, id: TermId): void {
  const control = mark.closest('label')?.control;
  if (!control) return;
  const ids = describedBy(control);
  if (!ids.includes(termDescriptionId(id))) {
    control.setAttribute('aria-describedby', [...ids, termDescriptionId(id)].join(' '));
  }
}

/** Removes a term's description from controls whose label no longer holds its mark. */
function undescribeControls(container: ParentNode, id: TermId): void {
  for (const control of container.querySelectorAll<HTMLInputElement>(
    `[aria-describedby~="${termDescriptionId(id)}"]`,
  )) {
    if (!('labels' in control)) continue;
    if ([...(control.labels ?? [])].some(l => l.querySelector(`.term[data-term="${id}"]`))) continue;
    const rest = describedBy(control).filter(d => d !== termDescriptionId(id));
    if (rest.length) control.setAttribute('aria-describedby', rest.join(' '));
    else control.removeAttribute('aria-describedby');
  }
}

/**
 * Marks the first occurrence of each listed term in `container` (one card, decision 2). Idempotent:
 * a mark already on the first visible occurrence stays, so focus and hover keep their element; a
 * mark that is no longer first, now hidden, or a second one, is removed. One walk finds every term.
 */
export function markTerms(container: ParentNode): void {
  const doc = (container as Node).ownerDocument ?? document;
  let hits = firstHits(textNodes(container));
  const missing: TermId[] = [];
  let unmarked = false;
  for (const id of TERM_IDS) {
    const marks = [...container.querySelectorAll<HTMLElement>(`.term[data-term="${id}"]`)];
    const hit = hits.get(id);
    const first = marks[0];
    const keep = first && !first.parentElement?.closest(TERM_SKIP) && (!hit || before(first, hit.node)) ? first : null;
    for (const mark of marks) {
      if (mark === keep) continue;
      unmark(mark);
      unmarked = true;
    }
    if (!keep) missing.push(id);
  }
  if (unmarked) hits = firstHits(textNodes(container));
  // Later positions first, so splitting a node never moves a hit still to be marked in it.
  const todo = missing
    .map(id => hits.get(id))
    .filter((h): h is Hit => h !== undefined)
    .sort((a, b) => (a.node === b.node ? b.index - a.index : before(a.node, b.node) ? 1 : -1));
  let taken: { node: Text; from: number } | null = null;
  for (const { id, node, index, length } of todo) {
    // Two terms overlapping in one node: the later one wins; no listed terms overlap today.
    if (taken && taken.node === node && index + length > taken.from) continue;
    taken = { node, from: index };
    const word = node.splitText(index);
    word.splitText(length);
    const mark = doc.createElement('span');
    mark.className = 'term';
    mark.dataset.term = id;
    mark.setAttribute('aria-describedby', termDescriptionId(id));
    word.replaceWith(mark);
    mark.append(word);
    if (mark.closest('label')) describeControl(mark, id);
    else mark.tabIndex = 0;
  }
  for (const id of TERM_IDS) undescribeControls(container, id);
}

/** A copy of an element's inner HTML with every mark taken out, for comparing with fresh HTML. */
export function plainHtml(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  for (const mark of [...copy.querySelectorAll('.term')]) unmark(mark);
  for (const control of copy.querySelectorAll('[aria-describedby]')) {
    const rest = describedBy(control).filter(d => !d.startsWith('term-text-'));
    if (rest.length) control.setAttribute('aria-describedby', rest.join(' '));
    else control.removeAttribute('aria-describedby');
  }
  return copy.innerHTML;
}

/** The popover: shows the explanation under (or above) a mark, without taking focus. */
export interface TermPopover {
  show(mark: HTMLElement): void;
  hide(): void;
  readonly shownFor: HTMLElement | null;
}

const GAP = 6;
const EDGE = 8;
/** How long the box waits after the pointer leaves its mark or itself, so the pointer can cross the gap. */
export const LEAVE_DELAY = 300;

export function termPopover(root: HTMLElement): TermPopover {
  let anchor: HTMLElement | null = null;
  const element = () => root.querySelector<HTMLElement>(`#${TERM_POPOVER_ID}`);
  return {
    show(mark) {
      const pop = element();
      const id = mark.dataset.term as TermId | undefined;
      if (!pop || !id || !Object.hasOwn(TERMS, id)) return;
      anchor = mark;
      pop.textContent = TERMS[id].explanation;
      // Measured from the corner, so the width never depends on where it was last shown.
      pop.style.top = '0px';
      pop.style.left = '0px';
      pop.hidden = false;
      const rect = mark.getBoundingClientRect();
      const height = pop.offsetHeight;
      const width = pop.offsetWidth;
      const viewH = globalThis.innerHeight || Number.POSITIVE_INFINITY;
      const viewW = globalThis.innerWidth || Number.POSITIVE_INFINITY;
      const below = rect.bottom + GAP;
      const above = rect.top - GAP - height;
      // Below if it fits, else above; if neither fits, below: it may run off the screen, never over the term.
      const top = below + height <= viewH || above < 0 ? below : above;
      pop.style.top = `${top}px`;
      // Which side the mark is on, so the box's bridge (styles.css) covers the gap toward it.
      pop.dataset.side = top === below ? 'below' : 'above';
      pop.style.left = `${Math.max(EDGE, Math.min(rect.left, viewW - width - EDGE))}px`;
    },
    hide() {
      const pop = element();
      anchor = null;
      if (pop) pop.hidden = true;
    },
    get shownFor() {
      return anchor;
    },
  };
}

/** The mark an event concerns: the mark itself, or for a labelled control, the mark in its label. */
function markFor(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const mark = target.closest<HTMLElement>('.term[data-term]');
  if (mark) return mark;
  if ('labels' in target) {
    for (const label of (target as HTMLInputElement).labels ?? []) {
      const inLabel = label.querySelector<HTMLElement>('.term[data-term]');
      if (inLabel) return inLabel;
    }
  }
  return null;
}

/**
 * Wires the popover to every mark under `root`: pointer over or focus opens it; it stays open while
 * the pointer is on the mark or on the popover itself (WCAG 1.4.13), or while the mark has focus;
 * Esc closes it and keeps focus, and stops there, so an open dialog stays open. Scrolling or resizing
 * closes it, since it does not follow the page.
 */
export function wireTerms(root: HTMLElement): TermPopover {
  const popover = termPopover(root);
  const pop = () => root.querySelector<HTMLElement>(`#${TERM_POPOVER_ID}`);
  const inside = (el: Node | null, box: Element | null | undefined) => !!el && !!box && box.contains(el);

  /** After the pointer leaves: back to the focused mark if there is one, else closed. */
  const settle = () => {
    const focused = markFor(document.activeElement);
    if (focused) popover.show(focused);
    else popover.hide();
  };

  // The box sits GAP px from its mark. A transparent bridge on the box (styles.css) covers that gap, so a pointer on
  // its way to the box stays on the mark or the box. Settling also waits LEAVE_DELAY ms, and reaching the mark or the
  // box in that time keeps it open, for a pointer that slips past the bridge's ends (WCAG 1.4.13).
  let leaving: ReturnType<typeof setTimeout> | undefined;
  const stay = () => {
    clearTimeout(leaving);
    leaving = undefined;
  };

  root.addEventListener('mouseover', e => {
    const target = e.target as Element | null;
    const mark = target?.closest?.<HTMLElement>('.term[data-term]');
    if (mark || inside(target, pop())) stay();
    if (mark && popover.shownFor !== mark) popover.show(mark);
  });
  root.addEventListener('mouseout', e => {
    const from = e.target as Element | null;
    const to = e.relatedTarget as Node | null;
    if (!from?.closest?.('.term[data-term]') && !inside(from, pop())) return;
    if (inside(to, popover.shownFor) || inside(to, pop())) return;
    stay();
    leaving = setTimeout(() => {
      leaving = undefined;
      if (root.isConnected) settle();
    }, LEAVE_DELAY);
  });
  // Reading a term in a label never changes the choice the label belongs to.
  root.addEventListener('click', e => {
    const mark = (e.target as Element | null)?.closest?.('.term[data-term]');
    if (mark?.closest('label')) e.preventDefault();
  });
  root.addEventListener('focusin', e => {
    stay();
    const mark = markFor(e.target);
    if (mark) popover.show(mark);
    else popover.hide();
  });
  root.addEventListener('focusout', e => {
    if (markFor(e.target) && !markFor(e.relatedTarget)) popover.hide();
  });
  // Capture on the document, so Esc closes the popover before anything else (the dialog) sees it.
  document.addEventListener(
    'keydown',
    e => {
      if (e.key !== 'Escape' || !popover.shownFor || !root.isConnected) return;
      e.stopPropagation();
      e.preventDefault();
      stay();
      popover.hide();
    },
    true,
  );
  const closeOnMove = () => {
    if (!popover.shownFor || !root.isConnected) return;
    stay();
    popover.hide();
  };
  globalThis.addEventListener?.('scroll', closeOnMove, true);
  globalThis.addEventListener?.('resize', closeOnMove);
  return popover;
}
