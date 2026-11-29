// The app frame (DESIGN.md Layout & Spacing, AD-17): top bar, step rail, main grid and adviser zone.
// Pure HTML builders; all text comes from content/frame.ts. The zones are empty placeholders until
// the stories that fill them (2.3 onwards, adviser in Epic 3). Figures show the empty-value dash
// until story 2.1 supplies `derive`.
import {
  DECISION_LOG,
  DESKTOP_NOTICE,
  EMPTY_VALUE,
  KEY_FIGURES,
  type KeyFigureId,
  PROJECT_NAME,
  SKIP_TO_ADVISER,
  STAGE_LABEL,
  STEPS,
  type StepId,
  ZONES,
} from '../content/frame';

/** The id the skip link points at. */
export const ADVISER_ID = 'radgiver';

const keyFigureHtml = (id: KeyFigureId) => `
      <div class="key-figure" data-figure="${id}">
        <span class="key-figure-label">${KEY_FIGURES[id]}</span>
        <span class="key-figure-value">${EMPTY_VALUE}</span>
        <span class="key-figure-meter" aria-hidden="true"><span class="key-figure-meter-fill"></span></span>
      </div>`;

// Until the surfaces arrive (2.3), the first step is current and the later ones are upcoming:
// aria-disabled keeps them focusable while they cannot be opened yet.
const stepState = (index: number) => (index === 0 ? 'aria-current="step"' : 'aria-disabled="true"');

const stepHtml = (id: StepId, index: number) => `
        <li>
          <button type="button" class="step" data-action="step" data-step="${id}" ${stepState(index)}>
            <span class="step-number">${index + 1}</span>
            <span class="step-label">${STEPS[id]}</span>
          </button>
        </li>`;

/** The whole frame with `data-region` hooks for the parts later stories render into. */
export function frameHtml(): string {
  const figures = (Object.keys(KEY_FIGURES) as KeyFigureId[]).map(keyFigureHtml).join('');
  const steps = (Object.keys(STEPS) as StepId[]).map(stepHtml).join('');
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
    <div class="key-figures">${figures}
    </div>
    <div class="top-bar-tools">
      <span class="warnings" data-region="warnings"></span>
      <button type="button" class="log-button" data-action="log" aria-disabled="true">${DECISION_LOG}</button>
    </div>
  </header>
  <nav class="step-rail" data-region="step-rail" aria-label="${ZONES.stepRail}">
    <ol class="steps">${steps}
    </ol>
  </nav>
  <main class="main-grid" data-region="main">
    <section class="card form-card" data-region="form" aria-label="${ZONES.form}"></section>
    <section class="card consequence-card" data-region="consequence" aria-label="${ZONES.consequence}"></section>
    <section class="card view-card" data-region="view3d" aria-label="${ZONES.view3d}"></section>
    <aside class="adviser-zone" id="${ADVISER_ID}" data-region="adviser" aria-label="${ZONES.adviser}" tabindex="-1"></aside>
  </main>
</div>`;
}
