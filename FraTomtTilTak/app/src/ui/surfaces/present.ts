// The Legg frem step (story 2.9, FR-13): back in the site office, the whole plan against the targets
// with R29 bands, and "Godkjenn planen", which opens the plan-approval dialog, the only modal. After
// approval the step says the plan is approved. Figures come from `derive`; text from content.
import { SYSTEM_LABEL } from '../../content/concept';
import { BAND_NAME, STEPS } from '../../content/frame';
import { formatNokAsMnok, formatWeek } from '../../content/format';
import { APPROVAL, PRESENT, type WarningFigures, warningText } from '../../content/present';
import { exposureText } from '../../content/risk';
import { GANTT, MILESTONE_NAME } from '../../content/schedule';
import { derive } from '../../engine/derive';
import type { Playthrough } from '../../engine/playthrough';
import type { Band } from '../../engine/targets';
import { ganttSvgHtml } from '../gantt';
import { BAND_CLASS, conceptReason } from './concept';
import { ganttView } from './schedule';

/** Ids the step and the dialog use for labels and descriptions. */
export const PRESENT_IDS = {
  reason: 'present-reason',
  dialogTitle: 'approval-title',
  dialogLock: 'approval-lock',
} as const;

const badge = (band: Band | undefined) =>
  band ? ` <span class="badge ${BAND_CLASS[band]}" data-band="${band}">${BAND_NAME[band]}</span>` : '';

/**
 * Why approval is blocked, or '' when `derive`'s `canApprove` allows it: a zoning breach gets the
 * Konsept reason ("Velg 7 etasjer eller færre …"), anything else the incomplete-plan text.
 */
export function approvalBlockedReason(state: Playthrough): string {
  if (derive(state).canApprove) return '';
  return conceptReason(state) || PRESENT.incomplete;
}

/** The figures the warning texts need. */
export function warningFigures(state: Playthrough): WarningFigures {
  const d = derive(state);
  const height = d.breaches.find(b => b.limit === 'height');
  const footprint = d.breaches.find(b => b.limit === 'footprint');
  return {
    height: height?.value ?? d.concept.height,
    maxHeight: height?.max ?? 0,
    footprint: footprint?.value ?? d.concept.plotArea,
    maxFootprint: footprint?.max ?? 0,
    planCost: d.plan?.cost ?? null,
    targetCost: d.targets.cost,
    planWeek: d.plan?.week ?? null,
    targetWeek: d.targets.week,
  };
}

const row = (id: string, label: string, value: string) =>
  `<tr data-row="${id}"><th scope="row">${label}</th><td>${value}</td></tr>`;

function summaryHtml(state: Playthrough): string {
  const d = derive(state);
  const { concept } = state.draft;
  const { plan, bands, targets, exposure } = d;
  const vsTarget = (planValue: string | null, target: string) => `${planValue ?? '–'} / ${target}`;
  const milestones = d.milestones.map(m => PRESENT.milestoneValue(MILESTONE_NAME[m.part], m.week)).join('<br>');
  return `
  <table class="consequence-table present-summary">
    <caption>${PRESENT.summaryCaption}</caption>
    <tbody>
      ${row('concept', PRESENT.concept, PRESENT.conceptValue(concept.floors, SYSTEM_LABEL[concept.system]))}
      ${row('cost', PRESENT.cost, vsTarget(plan ? formatNokAsMnok(plan.cost) : null, formatNokAsMnok(targets.cost)) + badge(bands?.cost))}
      ${row('week', PRESENT.week, vsTarget(plan ? formatWeek(plan.week) : null, formatWeek(targets.week)) + badge(bands?.week))}
      ${row('exposure', PRESENT.exposure, exposureText(exposure.expectedTotal, exposure.expectedDelayTenths))}
      ${row('reserve', PRESENT.reserve, plan ? PRESENT.reserveValue(plan.reserve.weeks, plan.reserve.cost) : '–')}
      ${row('milestones', PRESENT.milestones, milestones)}
    </tbody>
  </table>
  <figure class="present-gantt">
    <figcaption class="field-label">${PRESENT.gantt}</figcaption>
    ${ganttSvgHtml(ganttView(state))}
    <p class="gantt-legend">${GANTT.allCritical}</p>
  </figure>`;
}

/** The action part: "Godkjenn planen" with its reason, or the approved note. */
function actionHtml(state: Playthrough): string {
  if (state.approved) {
    return `
  <div class="present-approved">
    <p class="present-approved-title" tabindex="-1">${PRESENT.approved}</p>
    <p class="present-approved-text">${PRESENT.approvedText}</p>
  </div>`;
  }
  const reason = approvalBlockedReason(state);
  return `
  <div class="action-row">
    <button type="button" class="button button-primary" data-action="approve"${reason ? ` aria-disabled="true" aria-describedby="${PRESENT_IDS.reason}"` : ''}>${PRESENT.approve}</button>
  </div>
  <p class="blocked-reason" id="${PRESENT_IDS.reason}" data-region="present-reason">${reason}</p>`;
}

/** The Legg frem step in the site-office look of the meeting. */
export function presentHtml(state: Playthrough): string {
  return `
<div class="meeting present">
  <h2 class="step-title" tabindex="-1">${STEPS.leggFrem}</h2>
  <p class="meeting-speaker">${PRESENT.setting}</p>
  <p class="meeting-line">${PRESENT.clientLine}</p>${summaryHtml(state)}${actionHtml(state)}
</div>`;
}

/** The plan-approval dialog: the open warnings, the lock sentence, and the two buttons. */
export function approvalDialogHtml(state: Playthrough): string {
  const figures = warningFigures(state);
  const warnings = derive(state).warnings;
  const list = warnings.length
    ? `<ul class="dialog-warnings">${warnings.map(w => `<li>${warningText(w, figures)}</li>`).join('')}</ul>`
    : `<p class="dialog-none">${APPROVAL.noWarnings}</p>`;
  return `
<div class="scrim"></div>
<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="${PRESENT_IDS.dialogTitle}" aria-describedby="${PRESENT_IDS.dialogLock}">
  <h2 class="dialog-title" id="${PRESENT_IDS.dialogTitle}">${APPROVAL.title}</h2>
  <p id="${PRESENT_IDS.dialogLock}">${APPROVAL.lock}</p>
  <h3 class="field-label">${APPROVAL.warnings}</h3>${list}
  <div class="action-row">
    <button type="button" class="button button-primary" data-action="confirmApprove">${APPROVAL.confirm}</button>
    <button type="button" class="button button-secondary" data-action="cancelApprove">${APPROVAL.back}</button>
  </div>
</div>`;
}
