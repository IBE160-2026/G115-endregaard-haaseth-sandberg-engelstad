// The Tidsplan step (story 2.6, FR-7, FR-8): six whole-week fields in R6 order. The form is mounted
// once per opening, so the fields keep focus and caret; after that only the outputs change: the
// consequence table, the Gantt region and the primary button's state and reason. A field commits on
// blur or Enter. Figures come from `derive`. Pure HTML; text from content. The steps after it are
// still headings (2.8, 2.9). Below the fields sit the 2–3 milestones (story 2.7): their list is
// rewritten only when one is added, removed or renamed; a week change updates only its row's texts.
import { shortReason } from '../../content/durations';
import { BAND_NAME, STEPS } from '../../content/frame';
import {
  MILESTONE_NAME,
  MILESTONES,
  missingReason,
  PART_NAME,
  SCHEDULE,
  scheduleRows,
  scheduleWarningInfo,
  USE_SUGGESTION,
} from '../../content/schedule';
import { warn } from '../../engine/adviser/warn';
import { minEstimate, PARTS, referenceDurations } from '../../engine/concept';
import type { Part } from '../../engine/data/params';
import { derive, type MilestoneFigures } from '../../engine/derive';
import { MILESTONE_LIMITS as LIMITS, type Playthrough } from '../../engine/playthrough';
import type { GanttView } from '../gantt';
import { BAND_CLASS, warningInfobarHtml } from './concept';

/** Ids the form uses for labels and descriptions. */
export const SCHEDULE_IDS = {
  reason: 'schedule-reason',
  field: (part: string) => `duration-${part}`,
  basis: (part: string) => `duration-basis-${part}`,
  floor: (part: string) => `duration-floor-${part}`,
  milestoneName: (part: string) => `milestone-name-${part}`,
  milestoneWeek: (part: string) => `milestone-week-${part}`,
  milestoneState: (part: string) => `milestone-state-${part}`,
  milestoneLimit: 'milestone-limit',
} as const;

/** True while a main part has no estimate; it blocks "Neste" and the steps after Tidsplan. */
export const scheduleIncomplete = (state: Playthrough) => derive(state).missingParts.length > 0;

/** The visible reason under a blocked "Neste", or '' when it is enabled. */
export const scheduleReason = (state: Playthrough) => missingReason(derive(state).missingParts.length);

/** What the Gantt chart needs. */
export const ganttView = (state: Playthrough): GanttView => ({
  durations: state.draft.estimates,
  targetWeek: derive(state).targets.week,
  milestones: derive(state).milestones,
});

/**
 * The R12 weeks a part's value came from: the weeks of the last "Bruk forslaget" that filled it, while
 * the estimate and the current reference still equal them; null once the student typed another value,
 * the concept changed the reference, or none was taken.
 */
export function suggestionBasis(state: Playthrough, part: Part): number | null {
  for (let i = state.log.length - 1; i >= 0; i--) {
    const entry = state.log[i];
    if (entry.kind !== 'suggestionFollowed' || !entry.parts.includes(part)) continue;
    const weeks = entry.recommendation.weeks[part];
    // A concept changed since then has another reference: the note would no longer be the suggestion.
    const current = referenceDurations(state.draft.concept)[part];
    return weeks !== undefined && state.draft.estimates[part] === weeks && weeks === current ? weeks : null;
  }
  return null;
}

/** The basis note under a duration row, or '' when its value is not a taken suggestion. */
export const basisNote = (state: Playthrough, part: Part) => {
  const weeks = suggestionBasis(state, part);
  return weeks === null ? '' : USE_SUGGESTION.basis(weeks, shortReason(part, state.draft.concept.system));
};

const fieldHtml = (state: Playthrough) => (part: (typeof PARTS)[number]) => {
  const value = state.draft.estimates[part];
  const id = SCHEDULE_IDS.field(part);
  const basis = SCHEDULE_IDS.basis(part);
  const suggested = referenceDurations(state.draft.concept)[part];
  // Only a part with a floor above one week (the permit phase, S20) shows the minimum in its unit, which describes
  // the field, and gets the note that says why a value was refused; the note starts empty and is live so the
  // refusal is announced.
  const min = minEstimate(part);
  const floor = min > 1 ? SCHEDULE_IDS.floor(part) : '';
  return `
    <div class="duration-row">
      <label class="duration-label" for="${id}">${PART_NAME[part]}</label>
      <input type="text" class="number-field duration-field" id="${id}" data-input="duration" data-part="${part}" inputmode="numeric" autocomplete="off" aria-describedby="${id}-unit ${basis}${floor ? ` ${floor}` : ''}" value="${value ?? ''}">
      <span class="duration-unit" id="${id}-unit">${floor ? SCHEDULE.weeksUnitMin(min) : SCHEDULE.weeksUnit}</span>
      <button type="button" class="button button-secondary use-suggestion" data-action="useSuggestion" data-part="${part}" aria-label="${USE_SUGGESTION.oneLabel(part, suggested)}">${USE_SUGGESTION.one}</button>
      <p class="duration-basis" id="${basis}" data-region="${basis}">${basisNote(state, part)}</p>${floor ? `\n      <p class="duration-floor" id="${floor}" data-region="${floor}" aria-live="polite"></p>` : ''}
    </div>`;
};

/** "følger planen" or "endret". */
export const milestoneState = (m: MilestoneFigures) => (m.edited ? MILESTONES.edited : MILESTONES.follows);

/** The neutral note under an edited week that is earlier than its part's planned finish, or ''. */
export const milestoneNote = (m: MilestoneFigures) =>
  m.edited && m.week !== null && m.plannedFinish !== null && m.week < m.plannedFinish
    ? MILESTONES.beforeFinish(m.plannedFinish)
    : '';

/** The value a week field shows: the typed week, or the planned finish while unedited. */
export const milestoneValue = (m: MilestoneFigures) => (m.week === null ? '' : String(m.week));

/** Why add or remove is unavailable: at 2 none can go, at 3 none can come. */
export const milestoneLimitReason = (count: number) =>
  count <= LIMITS.min ? MILESTONES.minReason : count >= LIMITS.max ? MILESTONES.maxReason : '';

/** The parts in the list a milestone's dropdown may pick: its own and every free one, in R6 order. */
function partChoices(own: Part, used: readonly Part[]): readonly Part[] {
  return PARTS.filter(part => part === own || !used.includes(part));
}

const milestoneRowHtml = (count: number, used: readonly Part[]) => (m: MilestoneFigures, i: number) => {
  const name = MILESTONE_NAME[m.part];
  const ids = {
    name: SCHEDULE_IDS.milestoneName(m.part),
    week: SCHEDULE_IDS.milestoneWeek(m.part),
    state: SCHEDULE_IDS.milestoneState(m.part),
  };
  const options = partChoices(m.part, used)
    .map(part => `<option value="${part}"${part === m.part ? ' selected' : ''}>${MILESTONE_NAME[part]}</option>`)
    .join('');
  const removeBlocked = count <= LIMITS.min;
  return `
    <div class="milestone-row" data-milestone="${m.part}">
      <label class="visually-hidden" for="${ids.name}">${MILESTONES.nameLabel(i + 1)}</label>
      <select class="milestone-name" id="${ids.name}" data-input="milestoneName" data-part="${m.part}">${options}</select>
      <label class="visually-hidden" for="${ids.week}">${MILESTONES.weekLabel(name)}</label>
      <span class="duration-unit" aria-hidden="true">${MILESTONES.weekPrefix}</span>
      <input type="text" class="number-field duration-field" id="${ids.week}" data-input="milestoneWeek" data-part="${m.part}" inputmode="numeric" autocomplete="off" aria-describedby="${ids.state} milestone-note-${m.part}" value="${milestoneValue(m)}">
      <span class="milestone-state" id="${ids.state}" data-region="${ids.state}">${milestoneState(m)}</span>
      <button type="button" class="button button-secondary milestone-remove" data-action="removeMilestone" data-part="${m.part}" aria-label="${MILESTONES.removeLabel(name)}"${removeBlocked ? ` aria-disabled="true" aria-describedby="${SCHEDULE_IDS.milestoneLimit}"` : ''}>${MILESTONES.remove}</button>
      <p class="milestone-note" id="milestone-note-${m.part}" data-region="milestone-note-${m.part}">${milestoneNote(m)}</p>
    </div>`;
};

/** The milestone rows; `data-parts` lets the app see when the set changed and the list must be rewritten. */
export function milestoneListHtml(state: Playthrough): string {
  const { milestones } = derive(state);
  const used = milestones.map(m => m.part);
  return milestones.map(milestoneRowHtml(milestones.length, used)).join('');
}

/** The key of the milestone set, to compare with the shown list. */
export const milestoneKey = (state: Playthrough) => state.draft.milestones.map(m => m.part).join(',');

function milestonesHtml(state: Playthrough): string {
  const count = state.draft.milestones.length;
  return `
  <fieldset class="milestones">
    <legend class="field-label">${MILESTONES.legend}</legend>
    <p class="milestone-help">${MILESTONES.intro}</p>
    <div class="milestone-list" data-region="milestone-list" data-parts="${milestoneKey(state)}">${milestoneListHtml(state)}
    </div>
    <button type="button" class="button button-secondary" data-action="addMilestone"${count >= LIMITS.max ? ` aria-disabled="true" aria-describedby="${SCHEDULE_IDS.milestoneLimit}"` : ''}>${MILESTONES.add}</button>
    <p class="milestone-help" id="${SCHEDULE_IDS.milestoneLimit}" data-region="milestone-limit">${milestoneLimitReason(count)}</p>
  </fieldset>`;
}

/** The inside of the InfoBar region: one yellow InfoBar per estimate far from its reference (R9), or nothing. */
export const scheduleAlertHtml = (state: Playthrough) =>
  warn(state)
    .filter(r => r.ruleId === 'R9')
    .map(r => warningInfobarHtml(scheduleWarningInfo(r)))
    .join('');

/** The Tidsplan form, mounted once per opening with the draft's current estimates. */
export function scheduleHtml(state: Playthrough): string {
  const blocked = scheduleIncomplete(state);
  return `
<div class="schedule">
  <h2 class="step-title" tabindex="-1">${STEPS.tidsplan}</h2>
  <div class="step-alert" data-region="schedule-alert" aria-live="polite">${scheduleAlertHtml(state)}</div>
  <p class="step-intro">${SCHEDULE.intro}</p>
  <fieldset class="duration-fields">
    <legend class="field-label">${SCHEDULE.fieldsLegend}</legend>${PARTS.map(fieldHtml(state)).join('')}
    <button type="button" class="button button-secondary use-all-suggestions" data-action="useSuggestion" data-part="all" aria-label="${USE_SUGGESTION.allLabel}">${USE_SUGGESTION.all}</button>
  </fieldset>${milestonesHtml(state)}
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
