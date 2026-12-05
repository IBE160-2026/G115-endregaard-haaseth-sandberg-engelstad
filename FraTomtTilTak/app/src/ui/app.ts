// The app's single entry point (AD-17). main.ts passes the real dependencies;
// tests pass fakes. The published site still shows the landing page; the start screen and everything
// after it show only with `?ramme` in the URL. That switch is temporary: it stays until the plan is
// playable, and story 2.9 removes it.
import { meetingLines } from '../content/meeting';
import { DEFAULT_DIFFICULTY } from '../content/start';
import { fixed } from '../engine/data/params';
import { derive } from '../engine/derive';
import { type Difficulty, start, type Step } from '../engine/playthrough';
import { mountLanding } from '../landing';
import { type ActionHandlers, onAction, setHtml } from './dom';
import { frameHtml, frameView, keyFiguresHtml, stepsHtml } from './frame';
import { setLeaveGuard } from './leaveGuard';
import { canUseWebGL, mountViewCard, type View3dFactory } from './scene/card';
import { sceneState } from './scene/sceneState';
import { createStore, type Store } from './store';
import { conceptHtml } from './surfaces/concept';
import { meetingHtml, meetingLineHtml, meetingNextLabel } from './surfaces/meeting';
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

/** Renders the frame into root, attaches the one delegated click listener, and mounts the 3D card. */
export function mountFrame(root: HTMLElement, handlers: ActionHandlers, view3d?: View3dFactory): void {
  setHtml(root, frameHtml());
  onAction(root, handlers);
  // The 3D card shows the empty site until story 2.5 feeds it the chosen concept (2.4, decision 5).
  const card = root.querySelector<HTMLElement>('[data-region="view3d"]');
  if (card) mountViewCard(card, sceneState(null), view3d, view3d ? canUseWebGL() : false);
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

/** Mounts the frame for a started playthrough and wires the step rail and the meeting. */
function runPlaythrough(root: HTMLElement, store: Store, deps: AppDeps): void {
  const lines = meetingLines({ workplaces: fixed.workplaces.value, ...derive(store.get()).targets });
  const lastLine = lines.length - 1;
  const region = (name: string) => root.querySelector<HTMLElement>(`[data-region="${name}"]`);
  let openStep: Step | null = null;

  /** Writes the output regions; mounts the step's surface into the form region when the step changes. */
  function render(): void {
    const ui = store.getUi();
    const view = frameView(store.get(), ui);
    const figures = region('key-figures');
    const steps = region('steps');
    const form = region('form');
    if (figures) setHtml(figures, keyFiguresHtml(view));
    if (steps) setHtml(steps, stepsHtml(view));
    if (!form) return;
    if (ui.step !== openStep) {
      openStep = ui.step;
      // Until 2.6 only Oppdrag and Konsept can be opened.
      setHtml(form, ui.step === 'oppdrag' ? meetingHtml(lines, ui.meetingLine) : conceptHtml());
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

  mountFrame(
    root,
    {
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
        // Only done steps open; the current and upcoming steps do nothing.
        if (!step || frameView(store.get(), store.getUi()).steps[step] !== 'done') return;
        goTo(step);
        focus(step === 'oppdrag' ? '.meeting-heading' : '.step-title');
      },
    },
    deps.view3d,
  );
  store.subscribe(render);
  render();
  focus('.meeting-heading');
}
