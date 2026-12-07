// Stage 2, the execution surface (story 4.6, AD-6, AD-17): the top-bar forecast cards, the progress rail,
// the progress panel in the form column, and the stage 3 placeholder. Pure HTML builders from `deriveRun`;
// all text comes from content. The app's clock moves the cursor; nothing here keeps time.
import { formatNokAsMnok, formatWeek } from '../../content/format';
import { withTarget } from '../../content/frame';
import {
  FINISHED,
  RESERVE_USED_UP,
  RUN,
  RUN_FIGURES,
  type RunFigureId,
  reserveLeftText,
} from '../../content/execution';
import { PART_NAME } from '../../content/schedule';
import { PARTS } from '../../engine/concept';
import type { RunFigures } from '../../engine/derive';

/**
 * How long one week of playback takes, in ms. The one place to change stage 2's speed (story 6.5): about 70
 * weeks play in a little over 2 minutes, and the decisions fill the rest of the 6 minutes (FR-18).
 */
export const WEEK_MS = 2000;

/** The run cannot go on by itself: the cursor is at an undecided event's week. */
export function isWaiting(f: RunFigures): boolean {
  const { waitingFor, week } = f.timeline;
  return waitingFor !== null && f.run.events[waitingFor].week === week;
}

/** The run is over: the cursor reached the handover's finish with every event decided. */
export const isFinished = (f: RunFigures) => f.timeline.waitingFor === null && f.timeline.week === f.run.week;

/** Either part of the reserve is used up (EXPERIENCE.md State Patterns, "Reserve used up"). */
export const reserveUsedUp = (f: RunFigures) => f.reserveLeft.cost === 0 || f.reserveLeft.weeks === 0;

function figureHtml(id: RunFigureId, value: string, warning: boolean): string {
  const state = warning ? ' data-state="warning"' : '';
  const note = warning ? `<span class="visually-hidden">, ${RESERVE_USED_UP}</span>` : '';
  return `
      <div class="key-figure" data-figure="${id}"${state}>
        <span class="key-figure-label">${RUN_FIGURES[id]}</span>
        <span class="key-figure-value">${value}${note}</span>
        <span class="key-figure-meter" aria-hidden="true"><span class="key-figure-meter-fill"></span></span>
      </div>`;
}

/** The inside of `[data-region="key-figures"]` in stages 2 and 3: the visible forecast against the targets. */
export function runFiguresHtml(f: RunFigures): string {
  const { visible, targets, reserveLeft } = f;
  return [
    figureHtml('cost', withTarget(formatNokAsMnok(visible.cost), formatNokAsMnok(targets.cost)), false),
    figureHtml('finish', withTarget(formatWeek(visible.week), formatWeek(targets.week)), false),
    figureHtml('reserve', reserveLeftText(reserveLeft.cost, reserveLeft.weeks), reserveUsedUp(f)),
  ].join('');
}

/** The inside of the rail in stages 2 and 3: the week, then each main part with weeks done and its state in words. */
export function runRailHtml(f: RunFigures): string {
  const parts = PARTS.map(part => {
    const { done, of } = f.timeline.parts[part];
    const state = done >= of ? 'done' : done > 0 || f.run.parts[part].start === f.timeline.week ? 'active' : 'waiting';
    const percent = of === 0 ? 100 : Math.round((done * 100) / of);
    return `
        <li class="run-part" data-part="${part}" data-state="${state}">
          <span class="run-part-name">${PART_NAME[part]}</span>
          <span class="run-part-progress">${RUN.partProgress(done, of)}, ${RUN.partState[state]}</span>
          <span class="run-part-meter" aria-hidden="true"><span class="run-part-meter-fill" style="width: ${percent}%"></span></span>
        </li>`;
  }).join('');
  return `
      <p class="run-week" data-region="run-week">${RUN.week(f.timeline.week)}</p>
      <ol class="run-parts">${parts}
      </ol>`;
}

/** The status line under the panel title: waiting at an event, playing or paused. */
export function runStatus(f: RunFigures, playing: boolean): string {
  if (isWaiting(f)) return RUN.waiting(f.timeline.week);
  return playing ? RUN.playing : RUN.paused;
}

/** The progress panel in the form column; its status and buttons are updated in place while it is open. */
export function progressPanelHtml(f: RunFigures, playing: boolean): string {
  return `
<div class="run-panel">
  <h2 class="step-title" tabindex="-1">${RUN.title}</h2>
  <p class="run-status" data-region="run-status" role="status">${runStatus(f, playing)}</p>
  <div class="action-row">
    <button type="button" class="button button-secondary" data-action="togglePlay">${playing ? RUN.pause : RUN.resume}</button>
    <button type="button" class="button button-secondary" data-action="skipToEvent">${RUN.skip}</button>
  </div>
</div>`;
}

/** Stage 3's placeholder until the debrief (Epic 5): the final cost and week. */
export function finishedHtml(f: RunFigures): string {
  const [cost, week] = FINISHED.value(f.visible.cost, f.visible.week);
  return `
<div class="run-panel run-finished">
  <h2 class="step-title" tabindex="-1">${FINISHED.title}</h2>
  <dl class="run-final">
    <dt>${FINISHED.cost}</dt><dd data-final="cost">${cost}</dd>
    <dt>${FINISHED.week}</dt><dd data-final="week">${week}</dd>
  </dl>
  <p>${FINISHED.text}</p>
</div>`;
}
