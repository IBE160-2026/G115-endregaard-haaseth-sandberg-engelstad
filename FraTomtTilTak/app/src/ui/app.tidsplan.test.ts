// @vitest-environment jsdom
// The Tidsplan step through the app: durations, "Bruk forslaget" and milestones (stories 2.6, 2.7, 3.4).
// Split from app.test.ts by surface (epic 3 retro B3); the shared setup is test/appHarness.ts.
import { describe, expect, it, vi } from 'vitest';

// The landing page has its own scroll and 3D code; here we only check that mountApp hands it the root.
vi.mock('../landing', () => ({ mountLanding: vi.fn() }));
// start and reduce are wrapped (not replaced), so the tests can read the seed, the difficulty and the log.
vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  return { ...actual, start: vi.fn(actual.start), reduce: vi.fn(actual.reduce) };
});

import { referenceDurations } from '../engine/concept';
import { warn } from '../engine/adviser/warn';
import { RISK } from '../content/risk';
import { estimateFloor, shortReason } from '../content/durations';
import { GANTT, MILESTONE_NAME, MILESTONES, PART_NAME, USE_SUGGESTION } from '../content/schedule';
import { BAND_NAME, warningCount, STEPS } from '../content/frame';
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
  started,
  startPlaythrough,
  stepButton,
  stepLefts,
  useAppHooks,
} from '../../test/appHarness';

useAppHooks();

// Story 2.6: the Tidsplan step (I/O matrix rows).

describe('Tidsplan step', () => {
  const ORDER = ['permit', 'ground', 'frame', 'envelope', 'interior', 'handover'] as const;
  const WEEKS = [12, 13, 8, 10, 10, 5];

  /** Starts a playthrough, skips the meeting and goes on from Konsept, so Tidsplan is open. */
  function tidsplan(d: AppDeps = flowDeps): HTMLElement {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, d);
    startPlaythrough(root);
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    return root;
  }

  const field = (root: HTMLElement, part: string) => q<HTMLInputElement>(root, `#duration-${part}`);
  const next = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="scheduleNext"]');
  const reason = (root: HTMLElement) => q(root, '[data-region="schedule-reason"]').textContent;
  const bars = (root: HTMLElement) =>
    [...root.querySelectorAll<SVGRectElement>('[data-region="gantt"] rect.g-bar')].map(b => b.dataset.part);
  const cellText = (root: HTMLElement, id: string) =>
    q(root, `[data-region="consequence"] tr[data-row="${id}"] td`).textContent;

  /** Types a value and commits it by blur (change), as a browser does. */
  function commit(root: HTMLElement, part: string, value: string) {
    const el = field(root, part);
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function fillAll(root: HTMLElement) {
    for (const [i, part] of ORDER.entries()) commit(root, part, String(WEEKS[i]));
  }

  it('opens with six empty fields in order, the empty Gantt, and Neste blocked with a count', () => {
    const root = tidsplan();
    const fields = [...root.querySelectorAll<HTMLInputElement>('input[data-input="duration"]')];
    expect(fields.map(f => f.dataset.part)).toEqual([...ORDER]);
    expect(fields.map(f => f.value)).toEqual(['', '', '', '', '', '']);
    expect(fields.map(f => q(root, `label[for="${f.id}"]`).textContent)).toEqual(Object.values(PART_NAME));
    expect(q(root, '[data-region="gantt"] svg').textContent).toContain(GANTT.empty);
    expect(bars(root)).toEqual([]);
    expect(next(root).getAttribute('aria-disabled')).toBe('true');
    expect(reason(root)).toBe('Fyll inn varighet for 6 hoveddeler til.');
    expect(root.querySelector('.infobar')).toBeNull();
    expect(cellText(root, 'week')).toBe('–');
  });

  it('shows the Gantt in the right column instead of the 3D card, and the 3D card again on Konsept', () => {
    const root = tidsplan();
    expect(q(root, '[data-region="gantt"]').hidden).toBe(false);
    expect(q(root, '[data-region="view3d"]').hidden).toBe(true);
    stepButton(root, 'konsept').click();
    expect(q(root, '[data-region="gantt"]').hidden).toBe(true);
    expect(q(root, '[data-region="view3d"]').hidden).toBe(false);
  });

  it('a commit draws the bar, lowers the count, and keeps focus and the field node', () => {
    const root = tidsplan();
    const el = field(root, 'permit');
    commit(root, 'permit', '12');
    expect(current().draft.estimates.permit).toBe(12);
    expect(bars(root)).toEqual(['permit']);
    expect(reason(root)).toBe('Fyll inn varighet for 5 hoveddeler til.');
    expect(document.activeElement).toBe(el);
    expect(field(root, 'permit')).toBe(el);
    expect(q(root, '[data-region="gantt-rows"] tr[data-part="permit"]').textContent).toBe(`${PART_NAME.permit}01212`);
  });

  it('Enter commits too', () => {
    const root = tidsplan();
    const el = field(root, 'permit');
    el.focus();
    el.value = '14';
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(current().draft.estimates.permit).toBe(14);
    expect(document.activeElement).toBe(el);
  });

  it('Enter and then blur commit once: the same value again changes nothing', () => {
    const root = tidsplan();
    const el = field(root, 'permit');
    el.focus();
    el.value = '14';
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const after = current();
    el.dispatchEvent(new Event('change', { bubbles: true }));
    expect(current()).toBe(after);
  });

  describe('R1 F1: the permit estimate is at least 12 weeks (S20, pbl § 21-7)', () => {
    const floorNote = (root: HTMLElement) => q(root, `[data-region="duration-floor-permit"]`);

    /** Types a value and presses Enter, as the acceptance criterion does. */
    function enter(root: HTMLElement, part: string, value: string) {
      const el = field(root, part);
      el.focus();
      el.value = value;
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }

    it('the permit row has an empty live note that describes the field; the other rows have none', () => {
      const root = tidsplan();
      const note = floorNote(root);
      expect(note.textContent).toBe('');
      expect(note.getAttribute('aria-live')).toBe('polite');
      expect(field(root, 'permit').getAttribute('aria-describedby')?.split(' ')).toContain(note.id);
      expect(field(root, 'permit').hasAttribute('aria-invalid')).toBe(false);
      expect(root.querySelectorAll('.duration-floor')).toHaveLength(1);
      for (const part of ORDER.slice(1))
        expect(field(root, part).getAttribute('aria-describedby')).not.toContain('duration-floor');
    });

    it('the permit unit states the minimum before any refusal, and it describes the field; the other units do not', () => {
      const root = tidsplan();
      const unit = q(root, '#duration-permit-unit');
      expect(unit.textContent).toBe('hele uker, minst 12');
      expect(field(root, 'permit').getAttribute('aria-describedby')?.split(' ')).toContain(unit.id);
      for (const part of ORDER.slice(1)) expect(q(root, `#duration-${part}-unit`).textContent).toBe('hele uker');
    });

    it('8 and Enter: no command, the estimate is unchanged, the message shows and the field is invalid', () => {
      const root = tidsplan();
      commit(root, 'permit', '14');
      const before = current();
      enter(root, 'permit', '8');
      expect(current()).toBe(before);
      expect(field(root, 'permit').value).toBe('14');
      expect(floorNote(root).textContent).toBe(estimateFloor('permit', 8));
      expect(floorNote(root).textContent).toBe(
        'Du skrev 8. Prosjektering og tillatelse må ha minst 12 uker i planen: kommunen har inntil 12 uker til å behandle søknaden om rammetillatelse (plan- og bygningsloven § 21-7), og planen må regne med at hele fristen kan bli brukt.',
      );
      expect(field(root, 'permit').getAttribute('aria-invalid')).toBe('true');
      // The browser's change after Enter commits the kept value again: nothing happens, the message stays.
      field(root, 'permit').dispatchEvent(new Event('change', { bubbles: true }));
      expect(current()).toBe(before);
      expect(floorNote(root).textContent).toBe(estimateFloor('permit', 8));
    });

    it.each(['0', '1', '11'])('"%s" on an empty permit field is refused and leaves it empty', typed => {
      const root = tidsplan();
      commit(root, 'permit', typed);
      expect(current().draft.estimates.permit).toBeNull();
      expect(field(root, 'permit').value).toBe('');
      expect(floorNote(root).textContent).toBe(estimateFloor('permit', Number(typed)));
    });

    it('a valid commit (12) dispatches and clears the message and aria-invalid', () => {
      const root = tidsplan();
      enter(root, 'permit', '8');
      enter(root, 'permit', '12');
      expect(current().draft.estimates.permit).toBe(12);
      expect(floorNote(root).textContent).toBe('');
      expect(field(root, 'permit').hasAttribute('aria-invalid')).toBe(false);
    });

    it.each(['', 'abc'])('"%s" clears the message as before (empty clears the estimate, text is refused)', typed => {
      const root = tidsplan();
      commit(root, 'permit', '14');
      enter(root, 'permit', '8');
      commit(root, 'permit', typed);
      expect(current().draft.estimates.permit).toBe(typed === '' ? null : 14);
      expect(floorNote(root).textContent).toBe('');
      expect(field(root, 'permit').hasAttribute('aria-invalid')).toBe(false);
    });

    it.each(['permit', 'all'])('"Bruk forslaget" (%s) clears the message', which => {
      const root = tidsplan();
      enter(root, 'permit', '8');
      const button =
        which === 'all'
          ? q(root, '[data-action="useSuggestion"][data-part="all"]')
          : q(root, '[data-action="useSuggestion"][data-part="permit"]');
      button.click();
      expect(current().draft.estimates.permit).toBe(referenceDurations(current().draft.concept).permit);
      expect(floorNote(root).textContent).toBe('');
      expect(field(root, 'permit').hasAttribute('aria-invalid')).toBe(false);
    });

    /** Types a value as a student does: an input event first, then Enter. */
    function retype(root: HTMLElement, part: string, value: string) {
      const el = field(root, part);
      el.focus();
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }

    it('a refusal, then retyping the kept value (12): the note and aria-invalid go away', () => {
      const root = tidsplan();
      commit(root, 'permit', '12');
      retype(root, 'permit', '8');
      expect(floorNote(root).textContent).toBe(estimateFloor('permit', 8));
      const before = current();
      retype(root, 'permit', '12');
      expect(current()).toBe(before);
      expect(current().draft.estimates.permit).toBe(12);
      expect(floorNote(root).textContent).toBe('');
      expect(field(root, 'permit').hasAttribute('aria-invalid')).toBe(false);
    });

    it('a second refusal empties the note while typing and fills it again, so it is announced again', () => {
      const root = tidsplan();
      commit(root, 'permit', '14');
      retype(root, 'permit', '8');
      const el = field(root, 'permit');
      el.value = '10';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      expect(floorNote(root).textContent).toBe('');
      expect(el.hasAttribute('aria-invalid')).toBe(false);
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(current().draft.estimates.permit).toBe(14);
      expect(floorNote(root).textContent).toBe(estimateFloor('permit', 10));
      expect(el.getAttribute('aria-invalid')).toBe('true');
    });

    it('the other parts accept 1 as before, with no message', () => {
      const root = tidsplan();
      for (const part of ORDER.slice(1)) commit(root, part, '1');
      for (const part of ORDER.slice(1)) expect(current().draft.estimates[part]).toBe(1);
      expect(floorNote(root).textContent).toBe('');
      for (const part of ORDER) expect(field(root, part).hasAttribute('aria-invalid')).toBe(false);
    });
  });

  it('typing alone commits nothing', () => {
    const root = tidsplan();
    const el = field(root, 'permit');
    el.value = '12';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    expect(current().draft.estimates.permit).toBeNull();
  });

  it('partial: bars stop at the first empty part, later filled parts wait', () => {
    const root = tidsplan();
    commit(root, 'permit', '12');
    commit(root, 'ground', '13');
    commit(root, 'envelope', '10');
    expect(bars(root)).toEqual(['permit', 'ground']);
    expect(reason(root)).toBe('Fyll inn varighet for 3 hoveddeler til.');
    commit(root, 'frame', '8');
    expect(bars(root)).toEqual(['permit', 'ground', 'frame', 'envelope']);
  });

  it('all six: six critical bars, the finish week as the sum with its band, Neste enabled', () => {
    const root = tidsplan();
    fillAll(root);
    expect(bars(root)).toEqual([...ORDER]);
    const svg = q(root, '[data-region="gantt"] svg');
    expect(svg.querySelectorAll('.g-critical-label')).toHaveLength(6);
    expect(svg.getAttribute('aria-label')).toBe(GANTT.name(58));
    expect(svg.textContent).toContain(GANTT.target(67));
    const d = derive(current());
    expect(d.schedule.estimatedWeek).toBe(58);
    expect(cellText(root, 'week')).toBe(`uke 58 ${BAND_NAME[d.schedule.weekBand!]}`);
    expect(next(root).hasAttribute('aria-disabled')).toBe(false);
    expect(reason(root)).toBe('');
  });

  it('a long estimate past the target moves the band', () => {
    const root = tidsplan();
    fillAll(root);
    commit(root, 'frame', '40');
    expect(cellText(root, 'week')).toBe(`uke 90 ${BAND_NAME.clearly}`);
  });

  it.each(['0', '-3', '2,5', 'abc', '1000', '0000'])(
    '"%s" changes nothing and the field shows the last value',
    typed => {
      const root = tidsplan();
      commit(root, 'frame', '8');
      const before = current();
      commit(root, 'frame', typed);
      expect(current()).toBe(before);
      expect(current().draft.estimates.frame).toBe(8);
      expect(field(root, 'frame').value).toBe('8');
    },
  );

  it('an invalid first entry leaves the field empty', () => {
    const root = tidsplan();
    commit(root, 'frame', 'abc');
    expect(current().draft.estimates.frame).toBeNull();
    expect(field(root, 'frame').value).toBe('');
  });

  it('clearing a field removes its estimate, the finish week and later bars', () => {
    const root = tidsplan();
    fillAll(root);
    commit(root, 'ground', '');
    expect(current().draft.estimates.ground).toBeNull();
    expect(bars(root)).toEqual(['permit']);
    expect(cellText(root, 'week')).toBe('–');
    expect(reason(root)).toBe('Fyll inn varighet for 1 hoveddel til.');
  });

  it('one missing: Neste does nothing on click', () => {
    const root = tidsplan();
    for (const [i, part] of ORDER.slice(0, 5).entries()) commit(root, part, String(WEEKS[i]));
    expect(reason(root)).toBe('Fyll inn varighet for 1 hoveddel til.');
    const before = current().log.length;
    next(root).click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'tidsplan').getAttribute('aria-current')).toBe('step');
  });

  it('Neste logs leaving Tidsplan, opens Risiko og reserve; reopening shows the values', () => {
    const root = tidsplan();
    fillAll(root);
    next(root).click();
    expect(stepLefts('tidsplan')).toHaveLength(1);
    expect(stepButton(root, 'risiko').getAttribute('aria-current')).toBe('step');
    expect(q(root, '[data-region="form"] .step-title').textContent).toBe(STEPS.risiko);
    expect(q(root, '[data-region="gantt"]').hidden).toBe(true);
    expect(q(root, '[data-region="consequence"] caption').textContent).toBe(RISK.tableCaption);
    stepButton(root, 'tidsplan').click();
    expect(ORDER.map(part => field(root, part).value)).toEqual(WEEKS.map(String));
    expect(bars(root)).toEqual([...ORDER]);
  });

  it('rail skip: a done Risiko og reserve stays shut while a part is missing', () => {
    const root = tidsplan();
    fillAll(root);
    next(root).click();
    stepButton(root, 'tidsplan').click();
    commit(root, 'handover', '');
    const before = current().log.length;
    stepButton(root, 'risiko').click();
    expect(current().log).toHaveLength(before);
    expect(stepButton(root, 'tidsplan').getAttribute('aria-current')).toBe('step');
  });

  it('an opened "Vis som tabell" stays open after a commit', () => {
    const root = tidsplan();
    const details = q<HTMLDetailsElement>(root, '[data-region="gantt"] details');
    details.open = true;
    commit(root, 'permit', '12');
    expect(q(root, '[data-region="gantt"] details')).toBe(details);
    expect(details.open).toBe(true);
  });

  it('the Tidsplan table is a polite live region and updates only changed rows', () => {
    const root = tidsplan();
    const live = q(root, '[data-region="consequence-live"]');
    expect(live.getAttribute('aria-live')).toBe('polite');
    const target = q(root, 'tr[data-row="target"] td');
    fillAll(root);
    expect(q(root, 'tr[data-row="target"] td')).toBe(target);
    expect(q(root, '[data-region="consequence-live"]')).toBe(live);
  });
});

// Story 3.4: "Bruk forslaget" on Tidsplan (I/O matrix rows).

describe('Bruk forslaget', () => {
  const ORDER = ['permit', 'ground', 'frame', 'envelope', 'interior', 'handover'] as const;

  /** Tidsplan open on a 7-floor steel concept. */
  function tidsplan(): HTMLElement {
    const root = started();
    skipButton(root).click();
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = '7';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const steel = q<HTMLInputElement>(root, 'input[name="system"][value="steel"]');
    steel.checked = true;
    steel.dispatchEvent(new Event('change', { bubbles: true }));
    q(root, '[data-action="conceptNext"]').click();
    return root;
  }

  const field = (root: HTMLElement, part: string) => q<HTMLInputElement>(root, `#duration-${part}`);
  const useOne = (root: HTMLElement, part: string) =>
    q<HTMLButtonElement>(root, `[data-action="useSuggestion"][data-part="${part}"]`);
  const note = (root: HTMLElement, part: string) => q(root, `[data-region="duration-basis-${part}"]`).textContent;
  const followed = () => current().log.filter(e => e.kind === 'suggestionFollowed');
  const messageCount = (root: HTMLElement) => root.querySelectorAll('[data-region="adviser-messages"] > li').length;
  const bars = (root: HTMLElement) =>
    [...root.querySelectorAll<SVGRectElement>('[data-region="gantt"] rect.g-bar')].map(b => b.dataset.part);
  function commit(root: HTMLElement, part: string, value: string) {
    const el = field(root, part);
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  it('has a labelled button per part and one "Bruk alle forslag" in the form', () => {
    const root = tidsplan();
    const form = q(root, '[data-region="form"]');
    const reference = referenceDurations({ floors: 7, system: 'steel' });
    for (const part of ORDER) {
      expect(useOne(root, part).textContent).toBe(USE_SUGGESTION.one);
      expect(useOne(root, part).getAttribute('aria-label')).toBe(USE_SUGGESTION.oneLabel(part, reference[part]));
      expect(form.contains(useOne(root, part))).toBe(true);
    }
    expect(useOne(root, 'all').textContent).toBe(USE_SUGGESTION.all);
    expect(q(root, '[data-region="adviser"]').querySelector('[data-action="useSuggestion"]')).toBeNull();
    expect(ORDER.map(p => note(root, p))).toEqual(['', '', '', '', '', '']);
  });

  it('one part: the frame field gets 8, the note shows, one entry is logged by the UI handler', () => {
    const root = tidsplan();
    const el = field(root, 'frame');
    useOne(root, 'frame').click();
    expect(el.value).toBe('8');
    expect(field(root, 'frame')).toBe(el);
    expect(current().draft.estimates.frame).toBe(8);
    expect(note(root, 'frame')).toBe(USE_SUGGESTION.basis(8, shortReason('frame', 'steel')));
    expect(note(root, 'permit')).toBe('');
    expect(followed()).toHaveLength(1);
    expect(followed()[0]).toMatchObject({
      at: NOW,
      parts: ['frame'],
      recommendation: { ruleId: 'R12', weeks: { frame: 8 } },
      warnings: [],
    });
    // The command comes from the button's handler, through reduce with the UI's own command.
    expect(vi.mocked(reduce).mock.calls.at(-1)![1]).toEqual({ type: 'useSuggestion', at: NOW, parts: ['frame'] });
  });

  it('all: every field gets its reference, one entry, the Gantt is full and Neste is enabled', () => {
    const root = tidsplan();
    useOne(root, 'all').click();
    expect(ORDER.map(p => field(root, p).value)).toEqual(['12', '13', '8', '10', '10', '5']);
    expect(followed()).toHaveLength(1);
    expect(followed()[0]).toMatchObject({ parts: [...ORDER] });
    expect(bars(root)).toEqual([...ORDER]);
    expect(q(root, '[data-action="scheduleNext"]').getAttribute('aria-disabled')).toBeNull();
    expect(q(root, '[data-region="schedule-reason"]').textContent).toBe('');
    expect(q(root, '[data-region="consequence"] tr[data-row="week"] td').textContent).not.toBe('–');
    for (const part of ORDER) expect(note(root, part)).not.toBe('');
  });

  it('overwrite: a typed 3 with its R9 warning becomes 8, the warning closes and the count drops', () => {
    const root = tidsplan();
    commit(root, 'frame', '3');
    const count = warn(current()).length;
    expect(warn(current()).some(r => r.ruleId === 'R9' && r.subject === 'frame')).toBe(true);
    expect(q(root, '[data-region="warnings"]').textContent).toBe(warningCount(count));
    useOne(root, 'frame').click();
    expect(field(root, 'frame').value).toBe('8');
    expect(warn(current()).some(r => r.ruleId === 'R9' && r.subject === 'frame')).toBe(false);
    expect(warn(current()).length).toBe(count - 1);
    expect(q(root, '[data-region="warnings"]').textContent).toBe(warningCount(count - 1));
    expect(q(root, '[data-region="schedule-alert"]').textContent).not.toContain(PART_NAME.frame);
  });

  it('edit after: typing 9 commits as usual and the note goes', () => {
    const root = tidsplan();
    useOne(root, 'frame').click();
    commit(root, 'frame', '9');
    expect(current().draft.estimates.frame).toBe(9);
    expect(field(root, 'frame').value).toBe('9');
    expect(note(root, 'frame')).toBe('');
  });

  it('a concept change after the suggestion changes the reference, so the note goes', () => {
    const root = tidsplan();
    useOne(root, 'frame').click();
    expect(note(root, 'frame')).toBe(USE_SUGGESTION.basis(8, shortReason('frame', 'steel')));
    stepButton(root, 'konsept').click();
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = '5';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    q(root, '[data-action="conceptNext"]').click();
    expect(current().draft.estimates.frame).toBe(8);
    expect(referenceDurations(current().draft.concept).frame).not.toBe(8);
    expect(note(root, 'frame')).toBe('');
  });

  it('focus: pressed from the keyboard, focus stays on the button and no message is posted', () => {
    const root = tidsplan();
    const button = useOne(root, 'frame');
    button.focus();
    const messages = messageCount(root);
    button.click();
    expect(document.activeElement).toBe(button);
    expect(useOne(root, 'frame')).toBe(button);
    expect(messageCount(root)).toBe(messages);
  });
});

// Story 2.7: milestones on Tidsplan (I/O matrix rows).

describe('Tidsplan milestones', () => {
  const ORDER = ['permit', 'ground', 'frame', 'envelope', 'interior', 'handover'] as const;
  const WEEKS = [12, 13, 8, 10, 10, 5];

  function tidsplan(): HTMLElement {
    setUrl('?ramme');
    const root = newRoot();
    mountApp(root, flowDeps);
    startPlaythrough(root);
    skipButton(root).click();
    q(root, '[data-action="conceptNext"]').click();
    return root;
  }

  function commitTo(el: HTMLInputElement | HTMLSelectElement, value: string) {
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const duration = (root: HTMLElement, part: string) => q<HTMLInputElement>(root, `#duration-${part}`);
  const week = (root: HTMLElement, part: string) => q<HTMLInputElement>(root, `#milestone-week-${part}`);
  const nameSelect = (root: HTMLElement, part: string) => q<HTMLSelectElement>(root, `#milestone-name-${part}`);
  const rows = (root: HTMLElement) =>
    [...root.querySelectorAll<HTMLElement>('[data-region="milestone-list"] .milestone-row')].map(
      r => r.dataset.milestone,
    );
  const stateText = (root: HTMLElement, part: string) => q(root, `#milestone-state-${part}`).textContent;
  const note = (root: HTMLElement, part: string) => q(root, `[data-region="milestone-note-${part}"]`).textContent;
  const add = (root: HTMLElement) => q<HTMLButtonElement>(root, '[data-action="addMilestone"]');
  const remove = (root: HTMLElement, part: string) =>
    q<HTMLButtonElement>(root, `[data-action="removeMilestone"][data-part="${part}"]`);
  const diamonds = (root: HTMLElement) =>
    [...root.querySelectorAll<SVGElement>('[data-region="gantt"] .g-milestone')].map(d => d.dataset.part);

  function fillAll(root: HTMLElement) {
    for (const [i, part] of ORDER.entries()) commitTo(duration(root, part), String(WEEKS[i]));
  }

  it('starts with Råbygg ferdig and Tett bygg, following the plan', () => {
    const root = tidsplan();
    expect(rows(root)).toEqual(['frame', 'envelope']);
    expect(nameSelect(root, 'frame').selectedOptions[0].textContent).toBe(MILESTONE_NAME.frame);
    expect(stateText(root, 'frame')).toBe(MILESTONES.follows);
  });

  it('incomplete: no week and no diamond while an earlier part is empty', () => {
    const root = tidsplan();
    commitTo(duration(root, 'permit'), '12');
    expect(week(root, 'frame').value).toBe('');
    expect(diamonds(root)).toEqual([]);
  });

  it('complete: weeks 33 and 43 and diamonds on both rows', () => {
    const root = tidsplan();
    fillAll(root);
    expect(week(root, 'frame').value).toBe('33');
    expect(week(root, 'envelope').value).toBe('43');
    expect(diamonds(root)).toEqual(['frame', 'envelope']);
    expect(q(root, '[data-region="gantt-milestones"]').textContent).toContain('33');
  });

  it('follows: an unedited week moves with the estimates', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(duration(root, 'frame'), '10');
    expect(week(root, 'frame').value).toBe('35');
    expect(week(root, 'envelope').value).toBe('45');
  });

  it('edited: a typed week stays, is marked, and gets the neutral note when early', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '30');
    commitTo(duration(root, 'frame'), '12');
    expect(week(root, 'frame').value).toBe('30');
    expect(stateText(root, 'frame')).toBe(MILESTONES.edited);
    expect(note(root, 'frame')).toBe(MILESTONES.beforeFinish(37));
    expect(week(root, 'envelope').value).toBe('47');
    expect(root.querySelector('.infobar')).toBeNull();
    expect(q(root, '[data-action="scheduleNext"]').hasAttribute('aria-disabled')).toBe(false);
  });

  it('no note for an edited week on or after the planned finish', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '40');
    expect(note(root, 'frame')).toBe('');
    commitTo(week(root, 'frame'), '33');
    expect(stateText(root, 'frame')).toBe(MILESTONES.edited);
    expect(note(root, 'frame')).toBe('');
  });

  it('reset: clearing an edited week follows the plan again', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '30');
    commitTo(week(root, 'frame'), '');
    expect(week(root, 'frame').value).toBe('33');
    expect(stateText(root, 'frame')).toBe(MILESTONES.follows);
    expect(current().draft.milestones[0]).toEqual({ part: 'frame', week: null });
  });

  it('confirming the shown week of an unedited milestone keeps it following', () => {
    const root = tidsplan();
    fillAll(root);
    const el = week(root, 'frame');
    el.focus();
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(current().draft.milestones[0].week).toBeNull();
  });

  it('Enter commits a typed week', () => {
    const root = tidsplan();
    fillAll(root);
    const el = week(root, 'frame');
    el.focus();
    el.value = '30';
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(current().draft.milestones[0]).toEqual({ part: 'frame', week: 30 });
    expect(stateText(root, 'frame')).toBe(MILESTONES.edited);
  });

  it('a week with spaces or a leading zero is read as whole weeks', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), ' 030 ');
    expect(week(root, 'frame').value).toBe('30');
  });

  it('the note is part of the week field description', () => {
    const root = tidsplan();
    expect(week(root, 'frame').getAttribute('aria-describedby')).toBe('milestone-state-frame milestone-note-frame');
  });

  it('add: a third row on the first free part, focus on its name; add blocked at 3 with a reason', () => {
    const root = tidsplan();
    add(root).click();
    expect(rows(root)).toEqual(['permit', 'frame', 'envelope']);
    expect(document.activeElement).toBe(nameSelect(root, 'permit'));
    expect(add(root).getAttribute('aria-disabled')).toBe('true');
    expect(q(root, '[data-region="milestone-limit"]').textContent).toBe(MILESTONES.maxReason);
    add(root).click();
    expect(rows(root)).toHaveLength(3);
  });

  it('remove: down to two, focus on add; remove blocked at 2 with a reason', () => {
    const root = tidsplan();
    expect(remove(root, 'frame').getAttribute('aria-disabled')).toBe('true');
    expect(q(root, '[data-region="milestone-limit"]').textContent).toBe(MILESTONES.minReason);
    remove(root, 'frame').click();
    expect(rows(root)).toEqual(['frame', 'envelope']);
    add(root).click();
    remove(root, 'frame').click();
    expect(rows(root)).toEqual(['permit', 'envelope']);
    expect(document.activeElement).toBe(add(root));
    expect(remove(root, 'permit').getAttribute('aria-disabled')).toBe('true');
  });

  it('part change: only free parts and its own are offered; a new part follows the plan', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '30');
    const offered = [...nameSelect(root, 'frame').options].map(o => o.value);
    expect(offered).toEqual(['permit', 'ground', 'frame', 'interior', 'handover']);
    commitTo(nameSelect(root, 'frame'), 'interior');
    expect(rows(root)).toEqual(['envelope', 'interior']);
    expect(document.activeElement).toBe(nameSelect(root, 'interior'));
    expect(week(root, 'interior').value).toBe('53');
    expect(stateText(root, 'interior')).toBe(MILESTONES.follows);
  });

  it.each(['0', 'abc', '1000', '2,5'])('invalid week "%s": no command, the field shows its last value', typed => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'frame'), '30');
    const before = current();
    commitTo(week(root, 'frame'), typed);
    expect(current()).toBe(before);
    expect(week(root, 'frame').value).toBe('30');
  });

  it('a week change keeps focus and the field node', () => {
    const root = tidsplan();
    fillAll(root);
    const el = week(root, 'envelope');
    commitTo(el, '50');
    expect(week(root, 'envelope')).toBe(el);
    expect(document.activeElement).toBe(el);
  });

  it('leave: the step-leave entry carries the milestones', () => {
    const root = tidsplan();
    fillAll(root);
    commitTo(week(root, 'envelope'), '50');
    q(root, '[data-action="scheduleNext"]').click();
    const entry = current().log.at(-1);
    expect(entry?.kind === 'stepLeft' && entry.choice.milestones).toEqual([
      { part: 'frame', week: null },
      { part: 'envelope', week: 50 },
    ]);
  });
});
