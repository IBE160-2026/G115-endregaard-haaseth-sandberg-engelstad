// The Tidsplan step (story 2.6, FR-7, FR-8): six whole-week fields in R6 order. The form is mounted
// once per opening, so the fields keep focus and caret; after that only the outputs change: the
// consequence table, the Gantt region and the primary button's state and reason. A field commits on
// blur or Enter. Figures come from `derive`. Pure HTML; text from content. The steps after it are
// still headings (2.8, 2.9).
import { BAND_NAME, STEPS } from '../../content/frame';
import { missingReason, PART_NAME, SCHEDULE, scheduleRows } from '../../content/schedule';
import { PARTS } from '../../engine/concept';
import { derive } from '../../engine/derive';
import type { Playthrough, Step } from '../../engine/playthrough';
import type { GanttView } from '../gantt';
import { BAND_CLASS } from './concept';

/** Ids the form uses for labels and descriptions. */
export const SCHEDULE_IDS = { reason: 'schedule-reason', field: (part: string) => `duration-${part}` } as const;

/** A heading for a step that has no surface yet. */
export function placeholderHtml(step: Exclude<Step, 'oppdrag' | 'konsept' | 'tidsplan'>): string {
  return `
<h2 class="step-title" tabindex="-1">${STEPS[step]}</h2>`;
}

/** True while a main part has no estimate; it blocks "Neste" and the steps after Tidsplan. */
export const scheduleIncomplete = (state: Playthrough) => derive(state).missingParts.length > 0;

/** The visible reason under a blocked "Neste", or '' when it is enabled. */
export const scheduleReason = (state: Playthrough) => missingReason(derive(state).missingParts.length);

/** What the Gantt chart needs. */
export const ganttView = (state: Playthrough): GanttView => ({
  durations: state.draft.estimates,
  targetWeek: derive(state).targets.week,
});

const fieldHtml = (state: Playthrough) => (part: (typeof PARTS)[number]) => {
  const value = state.draft.estimates[part];
  const id = SCHEDULE_IDS.field(part);
  return `
    <div class="duration-row">
      <label class="duration-label" for="${id}">${PART_NAME[part]}</label>
      <input type="text" class="number-field duration-field" id="${id}" data-input="duration" data-part="${part}" inputmode="numeric" autocomplete="off" aria-describedby="${id}-unit" value="${value ?? ''}">
      <span class="duration-unit" id="${id}-unit">${SCHEDULE.weeksUnit}</span>
    </div>`;
};

/** The Tidsplan form, mounted once per opening with the draft's current estimates. */
export function scheduleHtml(state: Playthrough): string {
  const blocked = scheduleIncomplete(state);
  return `
<div class="schedule">
  <h2 class="step-title" tabindex="-1">${STEPS.tidsplan}</h2>
  <p class="step-intro">${SCHEDULE.intro}</p>
  <fieldset class="duration-fields">
    <legend class="field-label">${SCHEDULE.fieldsLegend}</legend>${PARTS.map(fieldHtml(state)).join('')}
  </fieldset>
  <div class="action-row">
    <button type="button" class="button button-primary" data-action="scheduleNext" aria-describedby="${SCHEDULE_IDS.reason}"${blocked ? ' aria-disabled="true"' : ''}>${SCHEDULE.next}</button>
  </div>
  <p class="blocked-reason" id="${SCHEDULE_IDS.reason}" data-region="schedule-reason">${scheduleReason(state)}</p>
</div>`;
}

/** The consequence table on Tidsplan: finish week (with its band once complete), target, site overhead. */
export function scheduleConsequenceHtml(state: Playthrough): string {
  const { schedule, targets } = derive(state);
  const rows = scheduleRows({
    estimatedWeek: schedule.estimatedWeek,
    targetWeek: targets.week,
    siteOverhead: schedule.siteOverhead,
  });
  const band = schedule.weekBand;
  const badge = (id: string) =>
    id === 'week' && band
      ? ` <span class="badge ${BAND_CLASS[band]}" data-band="${band}">${BAND_NAME[band]}</span>`
      : '';
  return `
<div class="consequence-live" data-region="consequence-live" aria-live="polite">
<table class="consequence-table">
  <caption>${SCHEDULE.tableCaption}</caption>
  <tbody>${rows.map(r => `<tr data-row="${r.id}"><th scope="row">${r.label}</th><td>${r.value}${badge(r.id)}</td></tr>`).join('')}
  </tbody>
</table>
</div>`;
}
