// The app's single entry point (AD-17). main.ts passes the real dependencies;
// tests pass fakes. The site opens on the landing page; its "Spill" buttons open the game at `?spill` (retro
// A5, 2026-12-09, which also deleted the old /spill prototype). `?ramme`, the switch from before the game was
// complete, still opens it, so tests, bookmarks and the manual test plan keep working.
import type { AdviserSession } from '../ai/ask';
import { debriefOf } from '../ai/facts';
import { warningCount } from '../content/frame';
import { meetingLines } from '../content/meeting';
import { PRESENT } from '../content/present';
import { DEFAULT_DIFFICULTY } from '../content/start';
import { LOG_TEXT, logCsv, logRows } from '../content/decisionLog';
import { CALL_OUT } from '../content/callOut';
import { eventText } from '../content/events';
import { EVENTS_SO_FAR, RUN, STAGE_LABELS } from '../content/execution';
import { fixed, params, type Part, RESPONSES, type Response, type Risk, type System } from '../engine/data/params';
import { suggest } from '../engine/adviser/suggest';
import { warn, warningKey } from '../engine/adviser/warn';
import { type CardFigures, derive, deriveCard, derivePaths, deriveRun, type RunFigures } from '../engine/derive';
import type { DebriefView } from '../engine/debrief/types';
import { DEBRIEF_RAIL } from '../content/debrief';
import { type PlanVsActual, planVsActual } from '../engine/debrief/planActual';
import { maxHire, type OptionId } from '../engine/options';
import { minEstimate, PARTS } from '../engine/concept';
import { estimateFloor } from '../content/durations';
import { timelineAt } from '../engine/replay';
import { knownRisks, responseOutcomes } from '../engine/risks';
import {
  type Difficulty,
  type Playthrough,
  MILESTONE_LIMITS,
  parseMnok,
  parseWeeks,
  pendingEvent,
  STEP_ORDER,
  start,
  type Step,
} from '../engine/playthrough';
import { mountLanding } from '../landing';
import { ADVISER_QUESTION_ID } from './adviserWindow';
import { type ActionHandlers, type InputHandlers, onAction, onInput, setHtml } from './dom';
import { debriefFiguresHtml, debriefRailHtml, frameHtml, frameView, keyFiguresHtml, stepsHtml } from './frame';
import { ganttMilestoneRowsHtml, ganttShellHtml, ganttSvgHtml, ganttTableRowsHtml } from './gantt';
import { setLeaveGuard } from './leaveGuard';
import { measuring, mountMeasure } from './measure';
import { canUseWebGL, mountViewCard, type View3dFactory } from './scene/card';
import { buildProgress, inHut, inHutOn, moodOf, type SceneState, sceneLook, sceneState } from './scene/sceneState';
import { SPEAKER_AT, siteState } from './scene/siteState';
import { type AdviserMessage, createStore, type Store } from './store';
import {
  blocked,
  CONCEPT_IDS,
  conceptAlertHtml,
  conceptFacts,
  conceptHtml,
  conceptReason,
  consequenceHtml,
} from './surfaces/concept';
import { debriefHtml } from './surfaces/debrief';
import { meetingHtml, meetingLineHtml, meetingNextLabel } from './surfaces/meeting';
import { approvalBlockedReason, approvalDialogHtml, presentHtml } from './surfaces/present';
import {
  reserveCostValue,
  reserveWeeksValue,
  planSoFarHtml,
  riskConsequenceHtml,
  riskIncomplete,
  riskAlertHtml,
  riskReason,
  riskStepHtml,
} from './surfaces/risk';
import {
  basisNote,
  ganttView,
  milestoneKey,
  milestoneLimitReason,
  milestoneListHtml,
  milestoneNote,
  milestoneState,
  milestoneValue,
  SCHEDULE_IDS,
  scheduleAlertHtml,
  scheduleConsequenceHtml,
  scheduleHtml,
  scheduleIncomplete,
  scheduleReason,
} from './surfaces/schedule';
import {
  CARD_CELLS,
  CARD_IDS,
  deltaTone,
  eventCardHtml,
  debriefLogHtml,
  pathsHtml,
  isFinished,
  isWaiting,
  eventsSoFar,
  eventsSoFarHtml,
  progressPanelHtml,
  reserveUsedUp,
  runFiguresHtml,
  runRailHtml,
  rowCells,
  runStatus,
  WEEK_MS,
} from './surfaces/execution';
import { debriefCloseHtml } from './surfaces/debriefClose';
import { debriefPlanHtml } from './surfaces/debriefPlan';
import { logDialogHtml } from './surfaces/decisionLog';
import { goalsDialogHtml } from './surfaces/goals';
import { DIFFICULTY_NAME, startHtml } from './surfaces/start';
import { adviserTopic, wireAdviser } from './adviser';
import { markTerms, plainHtml, type TermPopover, wireTerms } from './terms';

/** Everything with an effect that the app needs from outside. Grows with the stories. */
export interface AppDeps {
  /** Wall-clock time in ms: the decision log's `at`, and the stage times of the measuring panel (story 6.5). */
  now(): number;
  /** The seed for a new playthrough: an unsigned 32-bit integer (0 to 2^32 − 1), as mulberry32 takes. */
  seed(): number;
  /**
   * Makes the 3D view (story 2.4). main.ts loads `three` lazily here; without it (tests, or no
   * WebGL) the 3D card shows its static drawing and text instead.
   */
  view3d?: View3dFactory;
  /**
   * Story 3.9: makes the adviser session for a new playthrough. main.ts passes the real `createAdviser`;
   * tests pass a fake. Without it (or while the status route has not said `live: true`) free text is answered
   * from prepared answers at once, as in story 3.6.
   */
  adviser?: () => AdviserSession;
  /**
   * Story 4.6: the stage 2 playback clock. `every(ms, fn)` calls fn every ms until the returned function is
   * called. main.ts passes setInterval; without it (tests) the run moves only by "Hopp til neste hendelse".
   */
  clock?: { every(ms: number, fn: () => void): () => void };
  /** Story 5.7: saves a text file on the student's machine (the decision log). Tests pass a spy; the default downloads it. */
  save?: (filename: string, text: string) => void;
  /**
   * Story 4.11 part B: calls fn once after ms, until the returned function cancels it. main.ts passes setTimeout;
   * without it (tests), or under prefers-reduced-motion, the event card opens at once after the call-out.
   */
  delay?: (ms: number, fn: () => void) => () => void;
}

/** Story 4.11 part B: the event card opens this long after the call-out. */
export const CALL_OUT_MS = 1_500;

/** The narrowest window the frame shows in; below it styles.css shows the desktop notice instead. */
const DESKTOP_MIN_WIDTH = 1024;

const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Story 5.7: the default save: a Blob behind a temporary [download]. Nothing leaves the browser. */
function saveFile(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** The largest seed mulberry32 takes, 2^32 − 1. */
const MAX_SEED = 4_294_967_295;

/** True when the URL asks for the game (`?spill`, or the older `?ramme`) instead of the landing page. */
function wantsFrame(): boolean {
  const params = new URLSearchParams(globalThis.location?.search ?? '');
  return params.has('spill') || params.has('ramme');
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

/** Sets an element's text only when it changed, so a term mark in it is not destroyed and rebuilt. */
function setText(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

/** Actions that change the plan or move on; after approval they do nothing (stage 1 is read-only). */
const READ_ONLY_ACTIONS = [
  'conceptNext',
  'scheduleNext',
  'riskNext',
  'addMilestone',
  'removeMilestone',
  'useSuggestion',
];
const LOCKED_NOTE_ID = 'locked-note';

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

/**
 * After approval no field commits anything (stage 1 is read-only): the fields are disabled, and this
 * guard also covers events that reach a handler anyway.
 */
function lockAfterApproval(store: Store, handlers: InputHandlers): InputHandlers {
  return Object.fromEntries(
    Object.entries(handlers).map(([name, handler]) => [
      name,
      (el: HTMLInputElement, e: Event) => (store.get().approved ? undefined : handler(el, e)),
    ]),
  );
}

/** Mounts the frame for a started playthrough and wires the step rail, the meeting, Konsept and Tidsplan. */
function runPlaythrough(root: HTMLElement, store: Store, deps: AppDeps): void {
  const lines = meetingLines({ workplaces: fixed.workplaces.value, ...derive(store.get()).targets });
  const lastLine = lines.length - 1;
  const region = (name: string) => root.querySelector<HTMLElement>(`[data-region="${name}"]`);
  /** True while a dialog (approval, decision log, learning goals) is shown over the inert frame. */
  const dialogShown = () => region('dialog')?.hidden === false;
  // Story 3.3–3.9: the adviser window's messages, chips, free text and live session (ui/adviser.ts).
  const adviser = wireAdviser(root, store, deps.adviser?.() ?? null);
  let openStep: Step | null = null;
  let card: CardControl | null = null;
  // Assigned right after the frame mounts, before the first render.
  let terms: TermPopover = { show() {}, hide() {}, shownFor: null };
  let shownScene = '';
  // Story 4.6: the stage whose surface is in the form column, and the running clock (null while stopped).
  let shownStage: Playthrough['stage'] = 'plan';
  // Story 4.7: what the form column holds in stages 2 and 3: 'panel', 'card:<index>' or 'debrief'.
  let shownForm = '';
  let stopClock: (() => void) | null = null;
  /** Story 4.11 part B: the pending call-out timer, for one event index. */
  let callOutTimer: { index: number; cancel: () => void } | null = null;

  /** The surface a step mounts into the form region. */
  function surface(step: Step, meetingLine: number): string {
    if (step === 'oppdrag') return meetingHtml(lines, meetingLine);
    if (step === 'konsept') return conceptHtml(store.get());
    if (step === 'tidsplan') return scheduleHtml(store.get());
    if (step === 'risiko') return riskStepHtml(store.get());
    return presentHtml(store.get());
  }

  /** The consequence table of the open step, or '' for a step without one. */
  function consequenceFor(step: Step): string {
    if (step === 'konsept') return consequenceHtml(store.get());
    if (step === 'tidsplan') return scheduleConsequenceHtml(store.get());
    if (step === 'risiko') return riskConsequenceHtml(store.get());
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
      // Compared without the term marks, so a row whose text is unchanged is not rewritten (or re-announced).
      if (plainHtml(shown) !== row.innerHTML) shown.innerHTML = row.innerHTML;
      if (shown.className !== row.className) shown.className = row.className;
    }
  }

  /**
   * The 3D card: the empty site during the meeting, then the draft concept, as an outline until a system
   * is chosen or Konsept is left (story 2.14). Updated only on change.
   */
  function renderScene(step: Step): void {
    const state = store.get();
    const leftKonsept = state.log.some(e => e.kind === 'stepLeft' && e.step === 'konsept');
    const look = sceneLook(step, store.getUi().systemChosen || leftKonsept);
    const facts = look === 'empty' ? null : { ...conceptFacts(state), look };
    // Story 4.12: the start meeting and Legg frem are held in the site hut.
    const hut = inHutOn(step);
    const key = JSON.stringify({ facts, hut });
    if (!card || key === shownScene) return;
    shownScene = key;
    card.update(hut ? inHut(sceneState(facts)) : sceneState(facts));
  }

  /**
   * Story 4.10: the 3D card in stages 2 and 3, the building as far as it has come at the cursor. When the run
   * waits at an event, the text names it. Stage 3 shows the finished building. Updated only on change.
   */
  function renderRunScene(f: RunFigures): void {
    const state = store.get();
    const running = state.stage === 'run';
    const timeline = running ? f.timeline : timelineAt(f.run, f.run.week);
    const pending = running && isWaiting(f) ? pendingEvent(state) : null;
    const event = pending
      ? eventText(pending.event, state.approved?.durations[pending.event.part] ?? 0, pending.W).title
      : null;
    const facts = conceptFacts(state);
    const progress = buildProgress(timeline.parts, facts.floors, timeline.week, event);
    // Story 4.11: the site in stage 2 only; hired workers count on the part they were hired for.
    const ui = store.getUi();
    const hired = state.log.reduce(
      (h, e) =>
        e.kind === 'eventDecided' && e.choice.option === 'hire' && e.event.part === progress.step
          ? (e.choice.h ?? 0)
          : h,
      0,
    );
    const active = running && ui.playing && !isWaiting(f) && ui.comparing === null;
    const site = running ? siteState(progress, hired, active) : undefined;
    // Story 4.11 part B: the person the event concerns calls it out while the run waits (not over a path comparison).
    const id = pending && ui.comparing === null ? pending.event.id : null;
    const callOut = id ? { ...CALL_OUT[id], at: SPEAKER_AT[id] } : undefined;
    // R1 follow-up F12: the closing meeting takes the debrief's outcome (the same bands as Resultat).
    const mood = running ? undefined : moodOf(debriefView().outcome);
    const key = JSON.stringify({ facts, progress, site, callOut, mood });
    if (!card || key === shownScene) return;
    shownScene = key;
    const scene = sceneState({ ...facts, progress, ...(site ? { site } : {}), ...(callOut ? { callOut } : {}) });
    // Story 4.12: stage 3 is the closing meeting in the site hut.
    card.update(running ? scene : inHut(scene, mood));
  }

  /** Konsept's output parts; the inputs themselves are never re-rendered while the step is open. */
  function renderConcept(form: HTMLElement): void {
    const state = store.get();
    const alert = region('concept-alert');
    const reason = region('concept-reason');
    const next = form.querySelector<HTMLElement>('[data-action="conceptNext"]');
    if (alert) setHtml(alert, conceptAlertHtml(state));
    if (reason) setText(reason, conceptReason(state));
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
    const milestones = region('gantt-milestones');
    if (chart) setHtml(chart, ganttSvgHtml(view));
    if (rows) setHtml(rows, ganttTableRowsHtml(view));
    if (milestones) setHtml(milestones, ganttMilestoneRowsHtml(view));
  }

  /**
   * The milestones: the list is rewritten only when the set of parts changed (add, remove, rename);
   * otherwise each row's state, note and, while unedited and not focused, its week follow.
   */
  function renderMilestones(form: HTMLElement): void {
    const state = store.get();
    const list = region('milestone-list');
    const key = milestoneKey(state);
    if (list && list.dataset.parts !== key) {
      list.dataset.parts = key;
      setHtml(list, milestoneListHtml(state));
    }
    for (const m of derive(state).milestones) {
      const week = input(SCHEDULE_IDS.milestoneWeek(m.part));
      if (week && !m.edited && document.activeElement !== week) week.value = milestoneValue(m);
      const shownState = region(SCHEDULE_IDS.milestoneState(m.part));
      if (shownState) setText(shownState, milestoneState(m));
      const note = region(`milestone-note-${m.part}`);
      if (note) setText(note, milestoneNote(m));
    }
    const count = state.draft.milestones.length;
    const add = form.querySelector<HTMLElement>('[data-action="addMilestone"]');
    if (add) blockWith(add, count >= MILESTONE_LIMITS.max);
    for (const remove of form.querySelectorAll<HTMLElement>('[data-action="removeMilestone"]')) {
      blockWith(remove, count <= MILESTONE_LIMITS.min);
    }
    const limit = region('milestone-limit');
    if (limit) setText(limit, milestoneLimitReason(count));
  }

  /** Sets or clears aria-disabled, with the limit reason as the description while blocked. */
  function blockWith(el: HTMLElement, blocked: boolean): void {
    if (blocked) {
      el.setAttribute('aria-disabled', 'true');
      el.setAttribute('aria-describedby', SCHEDULE_IDS.milestoneLimit);
    } else {
      el.removeAttribute('aria-disabled');
      el.removeAttribute('aria-describedby');
    }
  }

  /** Tidsplan's output parts: the yellow InfoBars, the primary button's state and its reason, and the milestones. */
  function renderSchedule(form: HTMLElement): void {
    renderMilestones(form);
    const state = store.get();
    for (const part of PARTS) {
      const note = region(SCHEDULE_IDS.basis(part));
      if (note) setText(note, basisNote(state, part));
    }
    const alert = region('schedule-alert');
    if (alert) setHtml(alert, scheduleAlertHtml(state));
    const reason = region('schedule-reason');
    const next = form.querySelector<HTMLElement>('[data-action="scheduleNext"]');
    if (reason) setText(reason, scheduleReason(state));
    if (next) {
      if (scheduleIncomplete(state)) next.setAttribute('aria-disabled', 'true');
      else next.removeAttribute('aria-disabled');
    }
  }

  /** Risiko og reserve's output parts: the yellow InfoBars, the primary button's state and its reason. */
  function renderRisk(form: HTMLElement): void {
    const state = store.get();
    const alert = region('risk-alert');
    if (alert) setHtml(alert, riskAlertHtml(state));
    const reason = region('risk-reason');
    const next = form.querySelector<HTMLElement>('[data-action="riskNext"]');
    if (reason) setText(reason, riskReason(state));
    // R3 follow-up F14: the strip follows each choice. setHtml writes only when the HTML changed (it keeps what it
    // wrote last), and the strip is not a live region: the consequence table announces the same figures.
    const soFar = region('plan-so-far');
    if (soFar) setHtml(soFar, planSoFarHtml(state));
    if (next) {
      if (riskIncomplete(state)) next.setAttribute('aria-disabled', 'true');
      else next.removeAttribute('aria-disabled');
    }
  }

  /** Writes the output regions; mounts the step's surface into the form region when the step changes. */
  function render(): void {
    const ui = store.getUi();
    const state = store.get();
    // A warning that opened since the last render gets a Varsel. Storing the open codes renders again,
    // so this render stops here and the nested one draws everything.
    if (postOpenedWarnings()) return;
    adviser.render();
    if (state.stage !== 'plan') {
      renderRun();
      return;
    }
    const view = frameView(state, ui);
    const figures = region('key-figures');
    const steps = region('steps');
    const warnings = region('warnings');
    const consequence = region('consequence');
    const form = region('form');
    if (figures) setHtml(figures, keyFiguresHtml(view));
    if (steps) setHtml(steps, stepsHtml(view));
    if (warnings) setHtml(warnings, warningCount(warn(state).length));
    const opened = ui.step !== openStep;
    // The chips change with the step and are written only when it opens, never on input.
    if (opened) adviser.showChips(ui.step);
    if (consequence) renderConsequence(consequence, opened);
    renderColumn(ui.step, opened);
    renderScene(ui.step);
    if (!form) return;
    if (opened) {
      openStep = ui.step;
      setHtml(form, surface(ui.step, ui.meetingLine));
      // Records the InfoBar region's HTML, so the next input does not rewrite (and re-announce) it.
      if (ui.step === 'konsept') renderConcept(form);
      else if (ui.step === 'tidsplan') renderSchedule(form);
      else if (ui.step === 'risiko') renderRisk(form);
    } else if (ui.step === 'konsept') {
      renderConcept(form);
    } else if (ui.step === 'tidsplan') {
      renderSchedule(form);
    } else if (ui.step === 'risiko') {
      renderRisk(form);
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
    // Last on every path, so no partial render can make a control look active again.
    applyReadOnly(form);
    markCards();
  }

  /** Story 5.5: plan against actual for the finished run, with the warnings open at approval. */
  function planView(f: RunFigures): PlanVsActual {
    const state = store.get();
    const approval = state.log.find(e => e.kind === 'planApproved');
    const open = approval?.kind === 'planApproved' ? approval.openWarnings : [];
    if (!state.approved) throw new Error('There is no debrief before the plan is approved');
    return planVsActual(state.approved, f.run, open, f.targets);
  }

  /**
   * Story 5.4: the debrief of the finished playthrough, computed once per state (many replays). Rådgiver's
   * debrief chips read the same view, so their figures are the page's.
   */
  const debriefView = (): DebriefView => debriefOf(store.get());

  /** Stage 2's figures at the cursor (story 4.6). */
  const runFigures = (): RunFigures => deriveRun(store.get(), store.getUi().week);

  /**
   * Stages 2 and 3 (story 4.6): the top bar, the rail and the form column. The panel is written when the
   * stage opens; after that only its status and the play button change, so the status line announces
   * just the change. The clock runs only while playing, not waiting and not finished.
   */
  function renderRun(): void {
    const state = store.get();
    const ui = store.getUi();
    const f = runFigures();
    // The reserve note, once per playthrough. Storing it renders again, so this render stops here.
    if (state.stage === 'run' && reserveUsedUp(f) && !ui.reserveNoted) {
      store.setUi({ reserveNoted: true, messages: [...ui.messages, { kind: 'reserveUsedUp' }] });
      return;
    }
    const opened = shownStage !== state.stage;
    shownStage = state.stage;
    const stageLabel = root.querySelector<HTMLElement>('.project-stage');
    if (stageLabel) setText(stageLabel, STAGE_LABELS[state.stage === 'run' ? 'run' : 'debrief']);
    const running = state.stage === 'run';
    const figures = region('key-figures');
    if (figures) setHtml(figures, running ? runFiguresHtml(f) : debriefFiguresHtml(debriefView()));
    const rail = region('step-rail');
    if (rail && running) {
      rail.setAttribute('aria-label', RUN.railLabel);
      setHtml(rail, runRailHtml(f));
    } else if (rail && opened) {
      // Story 5.4: in stage 3 the rail links to the debrief's sections.
      rail.setAttribute('aria-label', DEBRIEF_RAIL);
      setHtml(rail, `<ol class="steps">${debriefRailHtml()}</ol>`);
    }
    const form = region('form');
    if (opened) {
      const gantt = region('gantt');
      if (gantt) gantt.hidden = true;
      // Stage 2 polish: the consequence card's place holds "Hendelser så langt" during the run.
      const consequence = region('consequence');
      if (consequence) {
        consequence.hidden = state.stage !== 'run';
        consequence.setAttribute('aria-label', EVENTS_SO_FAR.title);
      }
      const view = region('view3d');
      if (view) view.hidden = false;
      // Decision (b), 2026-12-08: in stage 3 the debrief column widens to about 60 %.
      // Stage 3: stage 1's warning count is past; Plan mot faktisk shows those warnings again (story 5.5).
      const warnings = region('warnings');
      if (warnings && state.stage !== 'run') setHtml(warnings, '');
      root.querySelector('.app-frame')?.setAttribute('data-stage', state.stage);
      // Rådgiver's chips for the stage: the build's in stage 2 (stage 2 polish), the debrief's in stage 3.
      adviser.showChips(adviserTopic(state.stage, ui.step));
    }
    renderRunScene(f);
    // Story 4.7: the event card while the run waits. A new event resets the card's UiState and posts the
    // recommendation; storing them renders again, so this render stops here.
    // Story 4.8: the path comparison comes first; the next card waits until "Fortsett byggingen".
    const comparing = state.stage === 'run' ? ui.comparing : null;
    // Story 4.11 part B: a new event's card waits for its call-out (1.5 s); until then the panel stays.
    const waiting = comparing === null && state.stage === 'run' && isWaiting(f) ? deriveCard(state, ui.hire) : null;
    // A shown dialog keeps a new card back (its call-out may finish behind it); closing the dialog renders again.
    const shown = waiting !== null && ui.cardFor === waiting.pending.index;
    const card = waiting && (shown || (!dialogShown() && callOutDone(waiting.pending.index))) ? waiting : null;
    if (card && ui.cardFor !== card.pending.index) {
      store.setUi({
        cardFor: card.pending.index,
        chosen: null,
        hire: params.S32.value.start,
        cardNotes: [],
        messages: [...ui.messages, { kind: 'recommendation', record: card.recommendation }],
      });
      return;
    }
    const formKey =
      state.stage !== 'run'
        ? 'debrief'
        : comparing !== null
          ? `paths:${comparing}`
          : card
            ? `card:${card.pending.index}`
            : 'panel';
    if (form && formKey !== shownForm) {
      shownForm = formKey;
      const consequence = region('consequence');
      if (consequence && state.stage === 'run') setHtml(consequence, eventsSoFarHtml(eventsSoFar(state)));
      const estimate = card ? (state.approved?.durations[card.pending.event.part] ?? 0) : 0;
      setHtml(
        form,
        state.stage !== 'run'
          ? debriefHtml(
              debriefView(),
              debriefPlanHtml(planView(f)) + debriefCloseHtml(debriefView()) + debriefLogHtml(),
            )
          : comparing !== null
            ? pathsHtml(derivePaths(state, comparing), chosenAt(comparing))
            : card
              ? eventCardHtml(card, estimate, ui.hire, ui.chosen)
              : progressPanelHtml(f, ui.playing),
      );
      focus(running ? '.step-title' : '.debrief-title');
    } else if (form && card) {
      updateCard(form, card);
    } else if (form && state.stage === 'run') {
      const status = region('run-status');
      if (status) setText(status, runStatus(f, ui.playing));
      const toggle = form.querySelector<HTMLElement>('[data-action="togglePlay"]');
      if (toggle) setText(toggle, ui.playing ? RUN.pause : RUN.resume);
    }
    // Terms on the new cards (Reserve, MNOK) are marked as on stage 1's (story 2.10).
    markCards();
    syncClock(f);
  }

  /**
   * Starts or stops the week clock: it runs only in stage 2 while playing, with no path comparison, no waiting
   * event, not finished and no dialog shown. A dialog stops it without changing Pause/Fortsett.
   */
  function syncClock(f?: RunFigures): void {
    const state = store.get();
    const ui = store.getUi();
    const live = state.stage === 'run' && ui.playing && ui.comparing === null && !dialogShown();
    const figures = live ? (f ?? runFigures()) : null;
    const shouldRun = figures !== null && !isWaiting(figures) && !isFinished(figures);
    if (shouldRun && !stopClock && deps.clock) stopClock = deps.clock.every(WEEK_MS, tick);
    if (!shouldRun && stopClock) {
      stopClock();
      stopClock = null;
    }
  }

  /**
   * Story 4.11 part B: true once event `index`'s call-out has had its CALL_OUT_MS, or at once without a delay
   * (tests) or under reduced motion. Otherwise starts the timer (once per event) and returns false.
   */
  function callOutDone(index: number): boolean {
    const ui = store.getUi();
    if (ui.cardFor === index || ui.calledOut === index || !deps.delay || reducedMotion()) return true;
    if (callOutTimer?.index !== index) {
      callOutTimer?.cancel();
      const cancel = deps.delay(CALL_OUT_MS, () => {
        callOutTimer = null;
        if (root.isConnected) store.setUi({ calledOut: index });
      });
      callOutTimer = { index, cancel };
    }
    return false;
  }

  /** The open card's figures, stepper and warnings, updated in place so the radios keep focus. */
  function updateCard(form: HTMLElement, card: CardFigures): void {
    const ui = store.getUi();
    for (const row of card.rows) {
      const el = form.querySelector<HTMLElement>(`[data-option="${row.option.id}"]`);
      if (!el) continue;
      const cells = rowCells(card, row);
      for (const cell of CARD_CELLS) {
        const dd = el.querySelector<HTMLElement>(`[data-cell="${cell}"]`);
        if (dd) setText(dd, cells[cell]);
      }
      el.querySelector<HTMLElement>('[data-cell="delta"]')?.setAttribute('data-tone', deltaTone(row));
      const warning = el.querySelector<HTMLElement>('[data-region="heavy-warning"]');
      if (warning) warning.hidden = ui.chosen !== row.option.id;
    }
    const value = form.querySelector<HTMLElement>('[data-region="hire-value"]');
    if (value) setText(value, String(ui.hire));
    const atMax = ui.hire >= maxHire();
    const note = form.querySelector<HTMLElement>('[data-region="hire-note"]');
    if (note) note.hidden = !atMax;
    for (const button of form.querySelectorAll<HTMLElement>('[data-action="hireStep"]')) {
      const blocked = button.dataset.step === '1' ? atMax : ui.hire <= params.S32.value.min;
      if (blocked) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
      if (button.dataset.step === '1') {
        if (atMax) button.setAttribute('aria-describedby', CARD_IDS.capacityNote);
        else button.removeAttribute('aria-describedby');
      }
    }
    const confirm = form.querySelector<HTMLElement>('[data-action="confirmChoice"]');
    const confirmNote = form.querySelector<HTMLElement>(`#${CARD_IDS.confirmNote}`);
    if (confirmNote) confirmNote.hidden = ui.chosen !== null;
    if (ui.chosen === null) {
      confirm?.setAttribute('aria-disabled', 'true');
      confirm?.setAttribute('aria-describedby', CARD_IDS.confirmNote);
    } else {
      confirm?.removeAttribute('aria-disabled');
      confirm?.removeAttribute('aria-describedby');
    }
  }

  /** Posts a card note once per event (R32 capacity, R20 overtime cap). */
  function noteOnce(key: string, message: AdviserMessage): void {
    const ui = store.getUi();
    if (ui.cardNotes.includes(key)) return;
    store.setUi({ cardNotes: [...ui.cardNotes, key], messages: [...ui.messages, message] });
  }

  /** Moves the cursor to `week` (clamped by the run), and opens stage 3 once the run is over. */
  function moveTo(week: number): void {
    if (store.get().stage !== 'run') return;
    store.setUi({ week: deriveRun(store.get(), week).timeline.week });
    if (isFinished(runFigures())) store.dispatch({ type: 'finishRun', at: deps.now() });
  }

  /** One week of playback (AD-6): the clock's only job. */
  function tick(): void {
    if (!root.isConnected) {
      stopClock?.();
      stopClock = null;
      return;
    }
    if (store.get().stage === 'run' && store.getUi().playing) moveTo(store.getUi().week + 1);
  }

  /** The option the student committed for event `index` (story 4.8). */
  function chosenAt(index: number): OptionId {
    const entry = store.get().log.find(e => e.kind === 'eventDecided' && e.index === index);
    return entry?.kind === 'eventDecided' ? entry.choice.option : 'delay';
  }

  /** Pause or resume; nothing while the run waits for a decision or shows a path comparison. */
  function togglePlay(): void {
    if (store.get().stage !== 'run' || store.getUi().comparing !== null || isWaiting(runFigures())) return;
    store.setUi({ playing: !store.getUi().playing });
  }

  /**
   * Compares the open warn() records with those of the last render, by key (`ruleId:subject`). Returns
   * true when it changed the UI state (and so rendered again): each newly opened warning gets one Varsel.
   */
  function postOpenedWarnings(): boolean {
    const ui = store.getUi();
    const state = store.get();
    const records = warn(state);
    const keys = records.map(warningKey);
    if (keys.length === ui.openWarnings.length && keys.every((k, i) => k === ui.openWarnings[i])) return false;
    const posts = records
      .filter(r => !ui.openWarnings.includes(warningKey(r)))
      .map((record): AdviserMessage => ({ kind: 'varsel', record, concept: state.draft.concept }));
    store.setUi({ openWarnings: keys, messages: posts.length ? [...ui.messages, ...posts] : ui.messages });
    return true;
  }

  /** The messages Rådgiver posts on entering a step: a Forslag, or the Vurdering at Legg frem. */
  function entryMessages(step: Step): AdviserMessage[] {
    const state = store.get();
    // After approval the plan is locked: nothing to suggest or assess.
    if (state.approved) return [];
    if (step === 'leggFrem') {
      // The same count as the top bar: every open warn() record.
      const { bands } = derive(state);
      return bands ? [{ kind: 'vurdering', cost: bands.cost, week: bands.week, openWarnings: warn(state).length }] : [];
    }
    const records = suggest(state, step);
    return records.length ? [{ kind: 'forslag', step, records }] : [];
  }

  /** Marks the first occurrence of each term on every card (story 2.10, decision 2: a card is a surface). */
  function markCards(): void {
    for (const name of ['key-figures', 'form', 'consequence', 'gantt', 'dialog']) {
      const card = region(name);
      if (card && !card.hidden) markTerms(card);
    }
    // A popover whose term was rewritten away closes; one still shown follows its term.
    if (terms.shownFor) {
      if (terms.shownFor.isConnected) terms.show(terms.shownFor);
      else terms.hide();
    }
  }

  const focus = (selector: string) => region('form')?.querySelector<HTMLElement>(selector)?.focus();

  /** Leaves the open step (logged) and opens `step`; a meeting always restarts at line 1. */
  function goTo(step: Step, ui: { meetingLine?: number; seenLines?: number } = {}): void {
    store.dispatch({ type: 'leaveStep', at: deps.now(), step: store.getUi().step });
    const messages = [...store.getUi().messages, ...entryMessages(step)];
    store.setUi({ step, ...ui, ...(step === 'oppdrag' ? { meetingLine: 0 } : {}), messages });
  }

  /** Skip or end: both targets are shown and Konsept opens. */
  function endMeeting(): void {
    goTo('konsept', { seenLines: Math.max(store.getUi().seenLines, lines.length) });
    focus('.step-title');
  }

  const input = (id: string) => root.querySelector<HTMLInputElement>(`#${id}`);

  /**
   * A duration field commits on blur or Enter: whole weeks from the part's floor (the engine's `minEstimate`:
   * 12 for the permit phase, S20, otherwise 1) to 999, or empty for none. Anything else, or the value it already
   * has, sends no command, and the field shows the last accepted value again. A value below a floor above one
   * week shows why under the field and marks it invalid; typing again, or a commit that is not the kept value, clears that.
   */
  function commitDuration(el: HTMLInputElement): void {
    const part = el.dataset.part as Part | undefined;
    if (!part) return;
    const before = store.get().draft.estimates[part];
    const parsed = parseWeeks(el.value, 0);
    const belowFloor = typeof parsed === 'number' && parsed < minEstimate(part);
    const weeks = belowFloor ? undefined : parsed;
    // Enter commits, and the browser's change on blur or Enter would commit the same value again.
    if (weeks !== undefined && weeks !== before) {
      store.dispatch({ type: 'setDuration', at: deps.now(), part, weeks });
    }
    // The kept value committed again (the change after Enter, or after a refusal) leaves the note as it is.
    if (belowFloor || parsed !== before) showFloor(part, belowFloor ? parsed : null);
    const kept = store.get().draft.estimates[part];
    el.value = kept === null ? '' : String(kept);
  }

  /**
   * Shows or clears a duration field's floor note and its aria-invalid; parts without a floor have no note.
   * `refused` is the value typed below the floor, which the note quotes, or null to clear.
   */
  function showFloor(part: Part, refused: number | null): void {
    const note = region(SCHEDULE_IDS.floor(part));
    const field = input(SCHEDULE_IDS.field(part));
    if (!note || !field) return;
    setText(note, refused === null ? '' : estimateFloor(part, refused));
    if (refused !== null) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  /**
   * A milestone week commits like a duration: whole weeks 1–999, or empty to follow the plan again.
   * Committing the week an unedited milestone already shows changes nothing, so it keeps following.
   */
  function commitMilestoneWeek(el: HTMLInputElement): void {
    const part = el.dataset.part as Part | undefined;
    if (!part || store.getUi().step !== 'tidsplan') return;
    const shown = () => derive(store.get()).milestones.find(m => m.part === part);
    const before = shown();
    if (!before) return;
    const week = parseWeeks(el.value);
    const same = before.edited ? week === before.week : week === null || week === before.week;
    if (week !== undefined && !same) {
      store.dispatch({ type: 'setMilestoneWeek', at: deps.now(), part, week });
    }
    const after = shown();
    if (after) el.value = milestoneValue(after);
  }

  const focusById = (id: string) => input(id)?.focus();

  /** Reserve weeks commit on blur or Enter: whole 0–999, or empty. Anything else changes nothing. */
  function commitReserveWeeks(el: HTMLInputElement): void {
    if (store.getUi().step !== 'risiko') return;
    const weeks = parseWeeks(el.value, 0);
    if (weeks !== undefined && weeks !== store.get().draft.reserve.weeks) {
      store.dispatch({ type: 'setReserveWeeks', at: deps.now(), weeks });
    }
    el.value = reserveWeeksValue(store.get());
  }

  /** Reserve MNOK commits on blur or Enter: up to 3 decimals with a comma or a point, 0 allowed, or empty. */
  function commitReserveCost(el: HTMLInputElement): void {
    if (store.getUi().step !== 'risiko') return;
    const cost = parseMnok(el.value);
    if (cost !== undefined && cost !== store.get().draft.reserve.cost) {
      store.dispatch({ type: 'setReserveCost', at: deps.now(), cost });
    }
    el.value = reserveCostValue(store.get());
  }

  /**
   * After approval stage 1 is read-only (FR-13): every field is disabled and the primaries do nothing.
   * The rail still opens done steps to look at.
   */
  function applyReadOnly(form: HTMLElement): void {
    if (!store.get().approved) return;
    for (const el of form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')) el.disabled = true;
    const actions = form.querySelectorAll<HTMLElement>(READ_ONLY_ACTIONS.map(a => `[data-action="${a}"]`).join(','));
    // A visible note under the step title says why, and is each locked button's description.
    if (actions.length && !form.querySelector(`#${LOCKED_NOTE_ID}`)) {
      form
        .querySelector('.step-title')
        ?.insertAdjacentHTML('afterend', `<p class="locked-note" id="${LOCKED_NOTE_ID}">${PRESENT.locked}</p>`);
    }
    for (const el of actions) {
      el.setAttribute('aria-disabled', 'true');
      el.setAttribute('aria-describedby', LOCKED_NOTE_ID);
    }
  }

  const appFrame = () => root.querySelector<HTMLElement>('.app-frame');
  const dialogButton = (action: string) => region('dialog')?.querySelector<HTMLElement>(`[data-action="${action}"]`);

  /**
   * While the dialog is open: Esc goes back; Tab and Shift+Tab stay between its two buttons. On the
   * document, so it works wherever focus is.
   */
  function onDialogKey(e: KeyboardEvent): void {
    const layer = region('dialog');
    if (!layer || layer.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDialog(true);
      return;
    }
    if (e.key !== 'Tab') return;
    // The buttons and the term marks in the dialog, in document order.
    const buttons = [...layer.querySelectorAll<HTMLElement>('button, .term[tabindex], .log-scroll')];
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const step = e.shiftKey ? -1 : 1;
    e.preventDefault();
    buttons[(at + step + buttons.length) % buttons.length]?.focus();
  }

  /** Where focus goes when the open dialog closes with returnFocus (the button that opened it). */
  let dialogOpener: (() => HTMLElement | null | undefined) | null = null;
  /** The action of the button the open dialog starts on. */
  let dialogFirst = '';

  /**
   * Below the desktop width the dialog is hidden with the frame, so a focused button in it loses focus to the body.
   * When the window is wide again and focus is still outside the dialog, it goes back to the button the dialog
   * started on; the frame behind is inert, so nothing else could take it.
   */
  function onDialogResize(): void {
    const layer = region('dialog');
    // The same test as the CSS media query, so fractional zoom cannot make the two disagree; jsdom has no matchMedia.
    const wide = globalThis.matchMedia?.('(width >= 1024px)').matches ?? globalThis.innerWidth >= DESKTOP_MIN_WIDTH;
    if (!layer || layer.hidden || !wide) return;
    if (layer.contains(document.activeElement)) return;
    dialogButton(dialogFirst)?.focus();
  }

  /**
   * Opens a dialog over a scrim; the frame behind it is inert. The plan-approval dialog starts on "Gå tilbake"
   * (story 2.9); the decision log (story 5.7) and the learning goals (R1 follow-up F11) on "Lukk".
   */
  function openDialog(html: string, firstFocus: string, opener: () => HTMLElement | null | undefined): void {
    const layer = region('dialog');
    if (!layer) return;
    setHtml(layer, html);
    layer.hidden = false;
    markTerms(layer);
    appFrame()?.setAttribute('inert', '');
    document.addEventListener('keydown', onDialogKey);
    globalThis.addEventListener('resize', onDialogResize);
    dialogOpener = opener;
    dialogFirst = firstFocus;
    dialogButton(firstFocus)?.focus();
    // Stage 2: no week passes behind the dialog.
    syncClock();
  }

  /** Closes the dialog; `returnFocus` puts focus back on the button that opened it. */
  function closeDialog(returnFocus: boolean): void {
    const layer = region('dialog');
    if (!layer || layer.hidden) return;
    layer.hidden = true;
    setHtml(layer, '');
    appFrame()?.removeAttribute('inert');
    document.removeEventListener('keydown', onDialogKey);
    globalThis.removeEventListener('resize', onDialogResize);
    terms.hide();
    if (returnFocus) dialogOpener?.()?.focus();
    dialogOpener = null;
    // Stages 2 and 3: the clock goes on, and a card whose call-out finished behind the dialog opens now.
    if (store.get().stage === 'plan') syncClock();
    else render();
  }

  const handlers: ActionHandlers = {
    approve: () => {
      if (store.getUi().step !== 'leggFrem' || store.get().approved || approvalBlockedReason(store.get())) return;
      openDialog(approvalDialogHtml(store.get()), 'cancelApprove', () =>
        region('form')?.querySelector<HTMLElement>('[data-action="approve"]'),
      );
    },
    confirmApprove: () => {
      if (store.getUi().step !== 'leggFrem' || approvalBlockedReason(store.get())) {
        closeDialog(true);
        return;
      }
      store.dispatch({ type: 'approvePlan', at: deps.now() });
      // If reduce refused, focus goes back to "Godkjenn planen" rather than being lost.
      closeDialog(!store.get().approved);
      const form = region('form');
      if (!form || !store.get().approved) return;
      setHtml(form, presentHtml(store.get()));
      markTerms(form);
      form.querySelector<HTMLElement>('.present-approved-title')?.focus();
    },
    cancelApprove: () => closeDialog(true),
    // Story 5.7: the decision log, read-only in every stage; "Last ned" in stage 3.
    log: () => {
      const finished = store.get().stage === 'debrief';
      openDialog(logDialogHtml(logRows(store.get().log), finished), 'closeLog', () =>
        root.querySelector<HTMLElement>('[data-action="log"]'),
      );
    },
    closeLog: () => closeDialog(true),
    // R1 follow-up F11: the four learning goals, on demand in every stage.
    goals: () =>
      openDialog(goalsDialogHtml(), 'closeGoals', () => root.querySelector<HTMLElement>('[data-action="goals"]')),
    closeGoals: () => closeDialog(true),
    downloadLog: () => {
      if (store.get().stage !== 'debrief') return;
      (deps.save ?? saveFile)(LOG_TEXT.filename, logCsv(logRows(store.get().log)));
    },
    // Story 4.6: "Start byggingen" on the approved Legg frem opens stage 2, playing from week 0.
    startRun: () => {
      if (!store.get().approved || store.get().stage !== 'plan') return;
      store.setUi({ week: 0, playing: true });
      store.dispatch({ type: 'startRun', at: deps.now() });
    },
    togglePlay: () => togglePlay(),
    // Story 4.7: the hire stepper, in steps of S37 between S32's minimum and the site capacity (R32).
    hireStep: el => {
      const card = deriveCard(store.get(), store.getUi().hire);
      if (!card) return;
      const step = params.S37.value * (el.dataset.step === '1' ? 1 : -1);
      const hire = Math.min(maxHire(), Math.max(params.S32.value.min, store.getUi().hire + step));
      if (hire === store.getUi().hire) return;
      store.setUi({ hire });
      if (hire >= maxHire() && card.capacity) {
        noteOnce('capacity', { kind: 'capacity', record: card.capacity });
        // FR-33: the first time is also a log entry; reduce keeps only the first.
        store.dispatch({ type: 'reachCapacity', at: deps.now(), index: card.pending.index });
      }
    },
    // "Bekreft valg": the student's choice, through reduce (AD-8). The run then goes on.
    confirmChoice: () => {
      const ui = store.getUi();
      const card = deriveCard(store.get(), ui.hire);
      if (!card || ui.chosen === null) return;
      const before = store.get();
      store.dispatch({
        type: 'decideEvent',
        at: deps.now(),
        index: card.pending.index,
        option: ui.chosen,
        ...(ui.chosen === 'hire' ? { h: ui.hire } : {}),
      });
      // Story 4.8: the path comparison shows, and the run stays paused until "Fortsett byggingen".
      // The stepper starts again at S32's start, so the next event's call-out never uses this one's value.
      if (store.get() !== before)
        store.setUi({ chosen: null, hire: params.S32.value.start, playing: false, comparing: card.pending.index });
    },
    continueRun: () => {
      if (store.get().stage !== 'run' || store.getUi().comparing === null) return;
      store.setUi({ comparing: null, playing: true });
    },
    // "Hopp til neste hendelse": straight to the next stop, the next undecided event or the end.
    skipToEvent: () => {
      if (store.get().stage !== 'run') return;
      const f = runFigures();
      if (isWaiting(f)) return;
      moveTo(f.run.week);
    },
    // Free text (story 3.6): Send, or Enter in the field.
    // A chip (story 3.5) and free text (story 3.6): the adviser's own wiring, in ui/adviser.ts.
    chip: el => adviser.chip(el),
    ask: () => adviser.ask(),
    conceptNext: () => {
      if (store.getUi().step !== 'konsept' || blocked(store.get())) return;
      goTo('tidsplan');
      focus('.step-title');
    },
    // "Bruk forslaget" (story 3.4, FR-9): the student's press dispatches the command, never adviser code
    // (AD-10). Only the filled fields get their new value; focus stays on the button and no message is posted.
    useSuggestion: el => {
      const part = el.dataset.part;
      if (store.getUi().step !== 'tidsplan' || !part) return;
      const parts = part === 'all' ? [...PARTS] : PARTS.filter(p => p === part);
      if (parts.length === 0) return;
      store.dispatch({ type: 'useSuggestion', at: deps.now(), parts });
      for (const p of parts) {
        const field = input(SCHEDULE_IDS.field(p));
        const weeks = store.get().draft.estimates[p];
        if (field) field.value = weeks === null ? '' : String(weeks);
        // The suggestion is never below the floor, so a refusal note on the row goes away.
        showFloor(p, null);
      }
    },
    addMilestone: () => {
      const state = store.get();
      if (store.getUi().step !== 'tidsplan' || state.draft.milestones.length >= MILESTONE_LIMITS.max) return;
      const used = state.draft.milestones.map(m => m.part);
      const part = PARTS.find(p => !used.includes(p));
      if (!part) return;
      store.dispatch({ type: 'addMilestone', at: deps.now(), part });
      focusById(SCHEDULE_IDS.milestoneName(part));
    },
    removeMilestone: el => {
      const part = el.dataset.part as Part | undefined;
      if (store.getUi().step !== 'tidsplan' || !part || store.get().draft.milestones.length <= MILESTONE_LIMITS.min)
        return;
      const before = store.get();
      store.dispatch({ type: 'removeMilestone', at: deps.now(), part });
      if (store.get() !== before) region('form')?.querySelector<HTMLElement>('[data-action="addMilestone"]')?.focus();
    },
    riskNext: () => {
      if (store.getUi().step !== 'risiko' || riskIncomplete(store.get())) return;
      goTo('leggFrem');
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
      if (after('risiko') && riskIncomplete(store.get())) return;
      goTo(step);
      focus(step === 'oppdrag' ? '.meeting-heading' : '.step-title');
    },
  };
  // The primaries and milestone buttons do nothing after approval; the rail and the dialog still work.
  for (const action of READ_ONLY_ACTIONS) {
    const handler = handlers[action];
    if (handler) handlers[action] = el => (store.get().approved ? undefined : handler(el));
  }
  card = mountFrame(root, handlers, deps.view3d);
  terms = wireTerms(root);
  // Story 2.14: a click on the system that is already selected fires no change, but is a choice too.
  root.addEventListener('click', e => {
    const el = e.target as HTMLInputElement | null;
    if (el?.dataset?.input !== 'system' || store.get().approved || store.getUi().systemChosen) return;
    if (el.value === store.get().draft.concept.system) store.setUi({ systemChosen: true });
  });
  // Opening "Vis som tabell" shows text that was skipped while closed.
  root.addEventListener('toggle', () => markCards(), true);
  // A press on the scrim or the dialog's text keeps focus where it is, inside the dialog.
  region('dialog')?.addEventListener('mousedown', e => {
    if (!(e.target as Element | null)?.closest('button, .term[tabindex]')) e.preventDefault();
  });
  onInput(
    root,
    lockAfterApproval(store, {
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
        if (!store.getUi().systemChosen) store.setUi({ systemChosen: true });
      },
      // Duration fields: typing changes nothing until blur (change) or Enter (below). Typing again clears a floor
      // note, so the next refusal fills an empty note and is announced again.
      duration: (el, e) => {
        if (e.type === 'change') commitDuration(el);
        else if (e.type === 'input' && el.dataset.part) showFloor(el.dataset.part as Part, null);
      },
      // Radios: arrow keys move the selection and fire change; exposure follows at once.
      response: (el, e) => {
        const risk = el.dataset.risk as Risk['id'] | undefined;
        const response = el.value as Response;
        if (e.type !== 'change' || !el.checked || !risk || store.getUi().step !== 'risiko') return;
        // Only the concept's risks with an offered response are rendered; anything else is ignored, not thrown.
        const offered = knownRisks(store.get().draft.concept)
          .filter(cr => cr.risk.id === risk)
          .flatMap(cr =>
            responseOutcomes(cr)
              .filter(o => o.offered)
              .map(o => o.response),
          );
        if (!RESPONSES.includes(response) || !offered.includes(response)) return;
        store.dispatch({ type: 'setResponse', at: deps.now(), risk, response });
      },
      reserveWeeks: (el, e) => {
        if (e.type === 'change') commitReserveWeeks(el);
      },
      reserveCost: (el, e) => {
        if (e.type === 'change') commitReserveCost(el);
      },
      milestoneWeek: (el, e) => {
        if (e.type === 'change') commitMilestoneWeek(el);
      },
      // A new name moves the milestone to that part; the list is rewritten, so focus goes to the new select.
      milestoneName: (el, e) => {
        const from = el.dataset.part as Part | undefined;
        const to = el.value as Part;
        if (e.type !== 'change' || store.getUi().step !== 'tidsplan' || !from || from === to) return;
        if (!PARTS.includes(to)) {
          el.value = from;
          return;
        }
        const before = store.get();
        store.dispatch({ type: 'setMilestonePart', at: deps.now(), from, to });
        if (store.get() === before) el.value = from;
        else focusById(SCHEDULE_IDS.milestoneName(to));
      },
    }),
  );
  root.addEventListener('keydown', e => {
    const el = e.target as HTMLInputElement | null;
    if ((e as KeyboardEvent).key !== 'Enter' || !el?.dataset) return;
    // The adviser's field sends, also after approval (story 3.6).
    if (el.id === ADVISER_QUESTION_ID) {
      // Enter that ends an IME composition is not a send.
      if ((e as KeyboardEvent).isComposing) return;
      e.preventDefault();
      adviser.ask();
      return;
    }
    if (store.get().approved) return;
    if (el.dataset.input === 'duration') commitDuration(el);
    if (el.dataset.input === 'milestoneWeek') commitMilestoneWeek(el);
    if (el.dataset.input === 'reserveWeeks') commitReserveWeeks(el);
    if (el.dataset.input === 'reserveCost') commitReserveCost(el);
  });
  // Story 4.7: choosing an option on the card. Heavy overtime posts its Varsel once per event (R20).
  onInput(root, {
    [CARD_IDS.input]: (el, e) => {
      if (e.type !== 'change' || !el.checked) return;
      const card = deriveCard(store.get(), store.getUi().hire);
      const row = card?.rows.find(r => r.option.id === el.value);
      if (!row) return;
      store.setUi({ chosen: row.option.id as OptionId });
      if (row.option.warning) noteOnce('overtimeCap', { kind: 'overtimeCap', record: row.option.warning });
    },
  });
  // Story 4.6 (UX-DR23): Space pauses and resumes stage 2 when focus is not on a field or a control, which
  // Space would operate. On the document, so it works with focus on the page itself.
  // R1 F2: a dotted term (a focusable mark Space does nothing to) is not such a control, so Space pauses there too;
  // a held key toggles once, not on every auto-repeat.
  const onSpace = (e: KeyboardEvent) => {
    if (!root.isConnected) {
      document.removeEventListener('keydown', onSpace);
      return;
    }
    // Nor while a dialog is shown, wherever focus is (on the body after a click on its text): the run is held.
    if (e.key !== ' ' || store.get().stage !== 'run' || dialogShown()) return;
    const target = e.target as Element | null;
    // Nor inside an open dialog (the decision log): the frame behind it is inert.
    if (target?.closest?.('input, select, textarea, button, [contenteditable], [data-region="dialog"]')) return;
    e.preventDefault();
    if (!e.repeat) togglePlay();
  };
  document.addEventListener('keydown', onSpace);
  // The greeting, once, when the site office opens.
  store.setUi({ messages: [...store.getUi().messages, { kind: 'greeting' }] });
  store.subscribe(render);
  // Story 6.5: the measuring panel for the group's test rounds (`?maaling`).
  if (measuring(globalThis.location?.search ?? '')) {
    const panel = mountMeasure(root, () => store.get().stage, deps.now, deps.clock);
    store.subscribe(() => panel.refresh());
  }
  render();
  focus('.meeting-heading');
  // Story 3.9 (AD-14): the status route, once per playthrough, at Start.
  adviser.start();
}
