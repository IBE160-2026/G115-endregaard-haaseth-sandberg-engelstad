// The app frame (DESIGN.md Layout & Spacing, AD-17): top bar, step rail, main grid and adviser zone.
// Pure HTML builders; all text comes from content. The key figures and the step rail are rendered from
// a FrameView (story 2.3), so the app can re-render just those regions; the other zones are filled by
// later stories. The adviser zone holds the adviser window's shell (story 3.3).
import {
  DEBRIEF_FIGURES,
  DEBRIEF_RAIL,
  DEBRIEF_SECTIONS,
  type DebriefFigureId,
  type DebriefSectionId,
} from '../content/debrief';
import { formatNokAsMnok, formatWeek } from '../content/format';
import {
  DEBRIEF_STAGE_LABEL,
  DECISION_LOG,
  DESKTOP_NOTICE,
  EMPTY_VALUE,
  KEY_FIGURES,
  type KeyFigureId,
  PROJECT_NAME,
  SKIP_TO_ADVISER,
  STAGE_LABEL,
  DONE_STEP,
  STEPS,
  type StepId,
  withTarget,
  ZONES,
} from '../content/frame';
import { TARGET_LINE } from '../content/meeting';
import { exposureText } from '../content/risk';
import { derive } from '../engine/derive';
import type { DebriefView } from '../engine/debrief/types';
import type { Playthrough } from '../engine/playthrough';
import type { Band } from '../engine/targets';
import { adviserWindowHtml } from './adviserWindow';
import { bandBadge } from './surfaces/concept';
import { debriefHtml, sectionId } from './surfaces/debrief';
import type { UiState } from './store';
import { termSupportHtml } from './terms';

/** The id the skip link points at. */
export const ADVISER_ID = 'radgiver';

export type StepStatus = 'done' | 'current' | 'upcoming';

/** What the key figures and the step rail show. */
export interface FrameView {
  readonly figures: Readonly<Record<KeyFigureId, string>>;
  readonly steps: Readonly<Record<StepId, StepStatus>>;
}

const stepIds = Object.keys(STEPS) as StepId[];
const figureIds = Object.keys(KEY_FIGURES) as KeyFigureId[];

/** Before a playthrough: no figures, the first step current and the rest upcoming. */
export const EMPTY_VIEW: FrameView = {
  figures: { budget: EMPTY_VALUE, finish: EMPTY_VALUE, risk: EMPTY_VALUE },
  steps: Object.fromEntries(stepIds.map((id, i) => [id, i === 0 ? 'current' : 'upcoming'])) as Record<
    StepId,
    StepStatus
  >,
};

/**
 * The frame's figures and steps for a playthrough. A target shows from the meeting line that names it
 * on, and stays. A step is done when it has been left (a `stepLeft` in the log) and is not the open one.
 * Risk exposure shows from when Risiko og reserve first opens (story 2.8): open now or left before.
 * After approval every step but the open one is done: `reduce` logs nothing more, and the rail opens
 * any stage 1 step to look at (story 2.9).
 */
export function frameView(state: Playthrough, ui: UiState): FrameView {
  const { targets, plan, exposure } = derive(state);
  const figure = (value: string, target: string, line: number) =>
    ui.seenLines > line ? withTarget(value, target) : EMPTY_VALUE;
  const left = new Set(state.log.flatMap(entry => (entry.kind === 'stepLeft' ? [entry.step] : [])));
  const riskShown = ui.step === 'risiko' || ui.step === 'leggFrem' || left.has('risiko');
  const status = (id: StepId): StepStatus =>
    id === ui.step ? 'current' : left.has(id) || state.approved ? 'done' : 'upcoming';
  return {
    figures: {
      budget: figure(plan ? formatNokAsMnok(plan.cost) : EMPTY_VALUE, formatNokAsMnok(targets.cost), TARGET_LINE.cost),
      finish: figure(plan ? formatWeek(plan.week) : EMPTY_VALUE, formatWeek(targets.week), TARGET_LINE.week),
      risk: riskShown ? exposureText(exposure.expectedTotal, exposure.expectedDelayTenths) : EMPTY_VALUE,
    },
    steps: Object.fromEntries(stepIds.map(id => [id, status(id)])) as Record<StepId, StepStatus>,
  };
}

function keyFigureHtml(view: FrameView, id: KeyFigureId): string {
  return `
      <div class="key-figure" data-figure="${id}">
        <span class="key-figure-label">${KEY_FIGURES[id]}</span>
        <span class="key-figure-value">${view.figures[id]}</span>
        <span class="key-figure-meter" aria-hidden="true"><span class="key-figure-meter-fill"></span></span>
      </div>`;
}

/** The inside of `[data-region="key-figures"]`. */
export function keyFiguresHtml(view: FrameView): string {
  return figureIds.map(id => keyFigureHtml(view, id)).join('');
}

// Only done steps can be opened. The current step and the upcoming steps (aria-disabled) stay
// focusable, and clicking them does nothing.
const stepAttributes: Record<StepStatus, string> = {
  current: 'aria-current="step"',
  done: 'data-status="done"',
  upcoming: 'aria-disabled="true"',
};

const stepHtml = (view: FrameView) => (id: StepId, index: number) => {
  const status = view.steps[id];
  const done = status === 'done' ? `<span class="visually-hidden">${DONE_STEP}</span>` : '';
  return `
        <li>
          <button type="button" class="step" data-action="step" data-step="${id}" ${stepAttributes[status]}>
            <span class="step-number">${index + 1}</span>
            <span class="step-label">${STEPS[id]}</span>${done}
          </button>
        </li>`;
};

/** The inside of `[data-region="steps"]`, the step rail's list. */
export function stepsHtml(view: FrameView): string {
  return stepIds.map(stepHtml(view)).join('');
}

/**
 * The debrief's key figures (story 5.4): final cost and week against the targets, each with its band
 * badge from the view (never recomputed here).
 */
export function debriefFiguresHtml(view: DebriefView): string {
  const card = (id: DebriefFigureId, value: string, band: Band) => `
      <div class="key-figure" data-figure="${id}">
        <span class="key-figure-label">${DEBRIEF_FIGURES[id]}</span>
        <span class="key-figure-value">${value}${bandBadge(band)}</span>
      </div>`;
  const { final, targets, bands } = view;
  return (
    card('cost', withTarget(formatNokAsMnok(final.cost), formatNokAsMnok(targets.cost)), bands.cost) +
    card('week', withTarget(formatWeek(final.week), formatWeek(targets.week)), bands.week)
  );
}

const debriefSectionIds = Object.keys(DEBRIEF_SECTIONS) as DebriefSectionId[];

/**
 * Stage 3 (story 5.4): the top bar with the result, a rail that links to the sections, and the debrief
 * page. Shown with `?ramme&debrief` until stage 2 hands over real data.
 */
export function debriefFrameHtml(view: DebriefView): string {
  const links = debriefSectionIds
    .map(
      id =>
        `<li><a class="step" href="#${sectionId(id)}"><span class="step-label">${DEBRIEF_SECTIONS[id]}</span></a></li>`,
    )
    .join('');
  return `
<div class="desktop-notice" data-region="desktop-notice">
  <p>${DESKTOP_NOTICE}</p>
</div>
<div class="app-frame debrief-frame">
  <header class="top-bar" data-region="top-bar" aria-label="${ZONES.topBar}">
    <div class="project">
      <h1 class="project-name">${PROJECT_NAME}</h1>
      <span class="project-stage">${DEBRIEF_STAGE_LABEL}</span>
    </div>
    <div class="key-figures" data-region="key-figures">${debriefFiguresHtml(view)}</div>
    <div class="top-bar-tools">
      <button type="button" class="log-button" data-action="log" aria-disabled="true">${DECISION_LOG}</button>
    </div>
  </header>
  <nav class="step-rail" data-region="step-rail" aria-label="${DEBRIEF_RAIL}">
    <ol class="steps">${links}</ol>
  </nav>
  <main class="debrief-main" data-region="main">${debriefHtml(view)}</main>
</div>`;
}

/** The whole frame with `data-region` hooks for the parts later stories render into. */
export function frameHtml(view: FrameView = EMPTY_VIEW): string {
  return `
<div class="desktop-notice" data-region="desktop-notice">
  <p>${DESKTOP_NOTICE}</p>
</div>
<div class="app-frame">
  <a class="skip-link" href="#${ADVISER_ID}">${SKIP_TO_ADVISER}</a>
  <header class="top-bar" data-region="top-bar" aria-label="${ZONES.topBar}">
    <div class="project">
      <h1 class="project-name">${PROJECT_NAME}</h1>
      <span class="project-stage">${STAGE_LABEL}</span>
    </div>
    <div class="key-figures" data-region="key-figures">${keyFiguresHtml(view)}</div>
    <div class="top-bar-tools">
      <span class="warnings" data-region="warnings"></span>
      <button type="button" class="log-button" data-action="log">${DECISION_LOG}</button>
    </div>
  </header>
  <nav class="step-rail" data-region="step-rail" aria-label="${ZONES.stepRail}">
    <ol class="steps" data-region="steps">${stepsHtml(view)}</ol>
  </nav>
  <main class="main-grid" data-region="main">
    <div class="form-column">
      <section class="card form-card" data-region="form" aria-label="${ZONES.form}"></section>
      <section class="card consequence-card" data-region="consequence" aria-label="${ZONES.consequence}"></section>
    </div>
    <section class="card view-card" data-region="view3d" aria-label="${ZONES.view3d}"></section>
    <section class="card gantt-card" data-region="gantt" aria-label="${ZONES.gantt}" hidden></section>
    <aside class="adviser-zone" id="${ADVISER_ID}" data-region="adviser" aria-label="${ZONES.adviser}" tabindex="-1">${adviserWindowHtml()}</aside>
  </main>
</div>
<div class="dialog-layer" data-region="dialog" hidden></div>${termSupportHtml()}`;
}
