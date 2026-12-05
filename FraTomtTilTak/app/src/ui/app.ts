// The app's single entry point (AD-17). main.ts passes the real dependencies;
// tests pass fakes. The published site still shows the landing page; the start screen and everything
// after it show only with `?ramme` in the URL. That switch is temporary: it stays until the plan is
// playable, and story 2.9 removes it.
import { warningCount } from '../content/frame';
import { meetingLines } from '../content/meeting';
import { DEFAULT_DIFFICULTY } from '../content/start';
import { fixed, type Part, type System } from '../engine/data/params';
import { derive } from '../engine/derive';
import { type Difficulty, STEP_ORDER, start, type Step } from '../engine/playthrough';
import { mountLanding } from '../landing';
import { type ActionHandlers, onAction, onInput, setHtml } from './dom';
import { frameHtml, frameView, keyFiguresHtml, stepsHtml } from './frame';
import { ganttShellHtml, ganttSvgHtml, ganttTableRowsHtml } from './gantt';
import { setLeaveGuard } from './leaveGuard';
import { canUseWebGL, mountViewCard, type View3dFactory } from './scene/card';
import { type SceneState, sceneState } from './scene/sceneState';
import { createStore, type Store } from './store';
import {
  blocked,
  CONCEPT_IDS,
  conceptAlertHtml,
  conceptFacts,
  conceptHtml,
  conceptReason,
  consequenceHtml,
} from './surfaces/concept';
import { meetingHtml, meetingLineHtml, meetingNextLabel } from './surfaces/meeting';
import {
  ganttView,
  placeholderHtml,
  scheduleConsequenceHtml,
  scheduleHtml,
  scheduleIncomplete,
  scheduleReason,
} from './surfaces/schedule';
import { DIFFICULTY_NAME, startHtml } from './surfaces/start';

/** Everything with an effect that the app needs from outside. Grows with the stories. */
export interface AppDeps {
  /** Wall-clock time in ms, only for the decision log's `at`. */
  now(): number;
  /** The seed for a new playthrough: an unsigned 32-bit integer (0 to 2^32 − 1), as mulberry32 takes. */
  seed(): number;
  /**
   * Makes the 3D view (story 2.4). main.ts loads `three` lazily here; without it (tests, or no
   * WebGL) the 3D card shows its static drawing and text instead.
   */
  view3d?: View3dFactory;
}

/** The largest seed mulberry32 takes, 2^32 − 1. */
const MAX_SEED = 4_294_967_295;

/** True when the URL asks for the new frame (`?ramme`) instead of the landing page. */
function wantsFrame(): boolean {
  const search = globalThis.location?.search ?? '';
  return new URLSearchParams(search).has('ramme');
}

/**
 * The seed from `?seed=`, or null when it is missing or not a plain decimal unsigned 32-bit integer
 * (no sign, spaces, decimals, exponent or hex).
 */
export function seedFromUrl(search: string): number | null {
  const raw = new URLSearchParams(search).get('seed');
  if (raw === null || !/^\d{1,10}$/.test(raw)) return null;
  const seed = Number(raw);
  return seed <= MAX_SEED ? seed : null;
}

/** The mounted 3D card: `update` shows a new scene state. */
export interface CardControl {
  update(state: SceneState): void;
}

/**
 * Renders the frame into root, attaches the one delegated click listener, and mounts the 3D card
 * on the empty site (2.4, decision 5). Returns the card, or null when the frame has no card region.
 */
export function mountFrame(root: HTMLElement, handlers: ActionHandlers, view3d?: View3dFactory): CardControl | null {
  setHtml(root, frameHtml());
  onAction(root, handlers);
  const card = root.querySelector<HTMLElement>('[data-region="view3d"]');
  return card ? mountViewCard(card, sceneState(null), view3d, view3d ? canUseWebGL() : false) : null;
}

export function mountApp(root: HTMLElement, deps: AppDeps): void {
  if (!wantsFrame()) {
    mountLanding(root);
    return;
  }
  // The leave guard stays off until a playthrough exists: it is switched on at Start.
  setHtml(root, startHtml());
  onAction(root, {
    start: () => {
      const checked = root.querySelector<HTMLInputElement>(`input[name="${DIFFICULTY_NAME}"]:checked`);
      const difficulty = (checked?.value ?? DEFAULT_DIFFICULTY) as Difficulty;
      const seed = seedFromUrl(globalThis.location?.search ?? '') ?? deps.seed();
      const store = createStore(start({ seed, difficulty }));
      setLeaveGuard(window, true);
      runPlaythrough(root, store, deps);
    },
  });
}

/** Mounts the frame for a started playthrough and wires the step rail, the meeting, Konsept and Tidsplan. */
function runPlaythrough(root: HTMLElement, store: Store, deps: AppDeps): void {
  const lines = meetingLines({ workplaces: fixed.workplaces.value, ...derive(store.get()).targets });
  const lastLine = lines.length - 1;
  const region = (name: string) => root.querySelector<HTMLElement>(`[data-region="${name}"]`);
  let openStep: Step | null = null;
  let card: CardControl | null = null;
  let shownScene = '';

  /** The surface a step mounts into the form region; the steps after Tidsplan are headings until 2.8–2.9. */
  function surface(step: Step, meetingLine: number): string {
    if (step === 'oppdrag') return meetingHtml(lines, meetingLine);
    if (step === 'konsept') return conceptHtml(store.get());
    if (step === 'tidsplan') return scheduleHtml(store.get());
    return placeholderHtml(step);
  }

  /** The consequence table of the open step, or '' for a step without one. */
  function consequenceFor(step: Step): string {
    if (step === 'konsept') return consequenceHtml(store.get());
    if (step === 'tidsplan') return scheduleConsequenceHtml(store.get());
    return '';
  }

  /**
   * The step's table: written whole when the step opens, then only the rows whose HTML changed, so the
   * polite live region announces the changed values and not the whole table on every change.
   */
  function renderConsequence(consequence: HTMLElement, opened: boolean): void {
    const html = consequenceFor(store.getUi().step);
    if (opened || !html) {
      setHtml(consequence, html);
      return;
    }
    const fresh = document.createElement('template');
    fresh.innerHTML = html;
    for (const row of fresh.content.querySelectorAll<HTMLTableRowElement>('tr[data-row]')) {
      const shown = consequence.querySelector<HTMLTableRowElement>(`tr[data-row="${row.dataset.row}"]`);
      if (!shown) continue;
      if (shown.innerHTML !== row.innerHTML) shown.innerHTML = row.innerHTML;
      if (shown.className !== row.className) shown.className = row.className;
    }
  }

  /** The 3D card: the empty site during the meeting, the draft concept from Konsept on. Updated only on change. */
  function renderScene(step: Step): void {
    const facts = step === 'oppdrag' ? null : conceptFacts(store.get());
    const key = JSON.stringify(facts);
    if (!card || key === shownScene) return;
    shownScene = key;
    card.update(sceneState(facts));
  }

  /** Konsept's output parts; the inputs themselves are never re-rendered while the step is open. */
  function renderConcept(form: HTMLElement): void {
    const state = store.get();
    const alert = region('concept-alert');
    const reason = region('concept-reason');
    const next = form.querySelector<HTMLElement>('[data-action="conceptNext"]');
    if (alert) setHtml(alert, conceptAlertHtml(state));
    if (reason) reason.textContent = conceptReason(state);
    if (next) {
      if (blocked(state)) next.setAttribute('aria-disabled', 'true');
      else next.removeAttribute('aria-disabled');
    }
    const floors = state.draft.concept.floors;
    for (const tick of form.querySelectorAll<HTMLElement>('[data-region="floor-ticks"] .slider-tick')) {
      tick.toggleAttribute('data-current', tick.textContent === String(floors));
    }
  }

  /**
   * The right column: the Gantt chart on Tidsplan, the 3D card on the other steps (decision 1). The 3D
   * card is hidden, never unmounted, so its loaded view survives. The Gantt shell is written when
   * Tidsplan opens; after that only the chart and the table rows, so an opened table stays open.
   */
  function renderColumn(step: Step, opened: boolean): void {
    const gantt = region('gantt');
    const view3d = region('view3d');
    if (!gantt) return;
    const showGantt = step === 'tidsplan';
    if (opened) {
      gantt.hidden = !showGantt;
      if (view3d) view3d.hidden = showGantt;
      setHtml(gantt, showGantt ? ganttShellHtml(ganttView(store.get())) : '');
      return;
    }
    if (!showGantt) return;
    const view = ganttView(store.get());
    const chart = region('gantt-chart');
    const rows = region('gantt-rows');
    if (chart) setHtml(chart, ganttSvgHtml(view));
    if (rows) setHtml(rows, ganttTableRowsHtml(view));
  }

  /** Tidsplan's output parts: the primary button's state and its reason. */
  function renderSchedule(form: HTMLElement): void {
    const state = store.get();
    const reason = region('schedule-reason');
    const next = form.querySelector<HTMLElement>('[data-action="scheduleNext"]');
    if (reason) reason.textContent = scheduleReason(state);
    if (next) {
      if (scheduleIncomplete(state)) next.setAttribute('aria-disabled', 'true');
      else next.removeAttribute('aria-disabled');
    }
  }

  /** Writes the output regions; mounts the step's surface into the form region when the step changes. */
  function render(): void {
    const ui = store.getUi();
    const state = store.get();
    const view = frameView(state, ui);
    const figures = region('key-figures');
    const steps = region('steps');
    const warnings = region('warnings');
    const consequence = region('consequence');
    const form = region('form');
    if (figures) setHtml(figures, keyFiguresHtml(view));
    if (steps) setHtml(steps, stepsHtml(view));
    if (warnings) setHtml(warnings, warningCount(derive(state).warnings.length));
    const opened = ui.step !== openStep;
    if (consequence) renderConsequence(consequence, opened);
    renderColumn(ui.step, opened);
    renderScene(ui.step);
    if (!form) return;
    if (opened) {
      openStep = ui.step;
      setHtml(form, surface(ui.step, ui.meetingLine));
      // Records the InfoBar region's HTML, so the next input does not rewrite (and re-announce) it.
      if (ui.step === 'konsept') renderConcept(form);
    } else if (ui.step === 'konsept') {
      renderConcept(form);
    } else if (ui.step === 'tidsplan') {
      renderSchedule(form);
    } else if (ui.step === 'oppdrag') {
      // Append only the new lines, so the live region announces just them and earlier lines stay put.
      const shown = region('meeting-lines');
      if (shown) {
        const html = lines
          .slice(shown.children.length, ui.meetingLine + 1)
          .map(meetingLineHtml)
          .join('');
        if (html) shown.insertAdjacentHTML('beforeend', html);
      }
      const next = form.querySelector<HTMLElement>('[data-action="meetingNext"]');
      if (next) next.textContent = meetingNextLabel(ui.meetingLine, lines.length);
    }
  }

  const focus = (selector: string) => region('form')?.querySelector<HTMLElement>(selector)?.focus();

  /** Leaves the open step (logged) and opens `step`; a meeting always restarts at line 1. */
  function goTo(step: Step, ui: { meetingLine?: number; seenLines?: number } = {}): void {
    store.dispatch({ type: 'leaveStep', at: deps.now(), step: store.getUi().step });
    store.setUi({ step, ...ui, ...(step === 'oppdrag' ? { meetingLine: 0 } : {}) });
  }

  /** Skip or end: both targets are shown and Konsept opens. */
  function endMeeting(): void {
    goTo('konsept', { seenLines: Math.max(store.getUi().seenLines, lines.length) });
    focus('.step-title');
  }

  const input = (id: string) => root.querySelector<HTMLInputElement>(`#${id}`);

  /**
   * A duration field commits on blur or Enter: whole weeks 1–999, or empty for none. Anything else,
   * or the value it already has, sends no command, and the field shows the last accepted value again.
   */
  function commitDuration(el: HTMLInputElement): void {
    const part = el.dataset.part as Part | undefined;
    if (!part) return;
    const raw = el.value.trim();
    const weeks = raw === '' ? null : /^\d{1,3}$/.test(raw) && Number(raw) >= 1 ? Number(raw) : undefined;
    // Enter commits, and the browser's change on blur or Enter would commit the same value again.
    if (weeks !== undefined && weeks !== store.get().draft.estimates[part]) {
      store.dispatch({ type: 'setDuration', at: deps.now(), part, weeks });
    }
    const kept = store.get().draft.estimates[part];
    el.value = kept === null ? '' : String(kept);
  }

  card = mountFrame(
    root,
    {
      conceptNext: () => {
        if (store.getUi().step !== 'konsept' || blocked(store.get())) return;
        goTo('tidsplan');
        focus('.step-title');
      },
      scheduleNext: () => {
        if (store.getUi().step !== 'tidsplan' || scheduleIncomplete(store.get())) return;
        goTo('risiko');
        focus('.step-title');
      },
      meetingNext: () => {
        const ui = store.getUi();
        if (ui.step !== 'oppdrag') return;
        if (ui.meetingLine >= lastLine) {
          endMeeting();
          return;
        }
        const line = ui.meetingLine + 1;
        store.setUi({ meetingLine: line, seenLines: Math.max(ui.seenLines, line + 1) });
      },
      meetingSkip: () => {
        if (store.getUi().step === 'oppdrag') endMeeting();
      },
      step: el => {
        const step = el.dataset.step as Step | undefined;
        // Only done steps open; the current and upcoming steps do nothing. A step after Konsept stays
        // shut while the concept breaks a zoning limit, and one after Tidsplan while a part has no
        // estimate, as their Neste buttons do.
        if (!step || frameView(store.get(), store.getUi()).steps[step] !== 'done') return;
        const after = (s: Step) => STEP_ORDER.indexOf(step) > STEP_ORDER.indexOf(s);
        if (after('konsept') && blocked(store.get())) return;
        if (after('tidsplan') && scheduleIncomplete(store.get())) return;
        goTo(step);
        focus(step === 'oppdrag' ? '.meeting-heading' : '.step-title');
      },
    },
    deps.view3d,
  );
  onInput(root, {
    // The slider: every stop commits at once; the number field mirrors it.
    floors: (el, e) => {
      // A drag ends with a change event carrying the value input already committed.
      if (e.type !== 'input') return;
      store.dispatch({ type: 'setFloors', at: deps.now(), floors: Number(el.value) });
      const number = input(CONCEPT_IDS.number);
      if (number) number.value = String(store.get().draft.concept.floors);
    },
    // The number field: a whole number in range commits while typing; anything else is ignored, and
    // on change (blur or Enter) the field goes back to the current floors.
    floorsNumber: (el, e) => {
      if (/^\d+$/.test(el.value)) {
        store.dispatch({ type: 'setFloors', at: deps.now(), floors: Number(el.value) });
      }
      const floors = String(store.get().draft.concept.floors);
      const slider = input(CONCEPT_IDS.slider);
      if (slider) slider.value = floors;
      if (e.type === 'change') el.value = floors;
    },
    // Radios: arrow keys move the selection and fire change; the figures and 3D follow at once.
    system: (el, e) => {
      if (e.type !== 'change' || !el.checked) return;
      store.dispatch({ type: 'setSystem', at: deps.now(), system: el.value as System });
    },
    // Duration fields: typing changes nothing until blur (change) or Enter (below).
    duration: (el, e) => {
      if (e.type === 'change') commitDuration(el);
    },
  });
  root.addEventListener('keydown', e => {
    const el = e.target as HTMLInputElement | null;
    if ((e as KeyboardEvent).key === 'Enter' && el?.dataset?.input === 'duration') commitDuration(el);
  });
  store.subscribe(render);
  render();
  focus('.meeting-heading');
}
