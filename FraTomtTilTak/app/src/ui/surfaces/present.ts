// The Legg frem step (story 2.9, FR-13): back in the site office, the whole plan against the targets
// with R29 bands, and "Godkjenn planen", which opens the plan-approval dialog, the only modal. After
// approval the step says the plan is approved. Figures come from `derive`; text from content.
import { SYSTEM_LABEL } from '../../content/concept';
import { STEPS } from '../../content/frame';
import { formatNokAsMnok, formatWeek } from '../../content/format';
import { PATHS, RUN } from '../../content/execution';
import { APPROVAL, PRESENT, UNREALISTIC, warningText } from '../../content/present';
import { exposureText } from '../../content/risk';
import { GANTT, MILESTONE_NAME } from '../../content/schedule';
import { unrealisticSchedule, warn } from '../../engine/adviser/warn';
import { derive } from '../../engine/derive';
import type { Playthrough } from '../../engine/playthrough';
import { ganttSvgHtml } from '../gantt';
import { bandBadge, conceptReason, warningInfobarHtml } from './concept';
import { ganttView } from './schedule';

/** Ids the step and the dialog use for labels and descriptions. */
export const PRESENT_IDS = {
  reason: 'present-reason',
  dialogTitle: 'approval-title',
  dialogLock: 'approval-lock',
  dialogUnrealistic: 'approval-unrealistic',
} as const;

/**
 * Why approval is blocked, or '' when `derive`'s `canApprove` allows it: a zoning breach gets the
 * Konsept reason ("Velg 7 etasjer eller færre …"), anything else the incomplete-plan text.
 */
export function approvalBlockedReason(state: Playthrough): string {
  if (derive(state).canApprove) return '';
  return conceptReason(state) || PRESENT.incomplete;
}

/**
 * F1: one yellow InfoBar when the schedule as a whole is too far below the references, or ''. The
 * figures are the engine's (`unrealisticSchedule`); the plan can still be approved (FR-13).
 */
export function unrealisticHtml(state: Playthrough): string {
  const totals = unrealisticSchedule(state);
  if (!totals) return '';
  return warningInfobarHtml({ lead: UNREALISTIC.lead, text: UNREALISTIC.text(totals.estimate, totals.reference) });
}

const row = (id: string, label: string, value: string) =>
  `<tr data-row="${id}"><th scope="row">${label}</th><td>${value}</td></tr>`;

function summaryHtml(state: Playthrough): string {
  const d = derive(state);
  const { concept } = state.draft;
  const { plan, bands, targets, exposure } = d;
  const vsTarget = (planValue: string | null, target: string) => `${planValue ?? '–'} / ${target}`;
  // Playtest 2026-12-11: under "Tidsplanen holder neppe" the week gets no green "På mål" (F1).
  const weekBadge =
    bands?.week === 'on' && unrealisticSchedule(state)
      ? ` <span class="badge badge-neutral" data-band="below-reference">${PATHS.belowReference}</span>`
      : bandBadge(bands?.week);
  const milestones = d.milestones.map(m => PRESENT.milestoneValue(MILESTONE_NAME[m.part], m.week)).join('<br>');
  return `
  <table class="consequence-table present-summary">
    <caption>${PRESENT.summaryCaption}</caption>
    <tbody>
      ${row('concept', PRESENT.concept, PRESENT.conceptValue(concept.floors, SYSTEM_LABEL[concept.system]))}
      ${row('cost', PRESENT.cost, vsTarget(plan ? formatNokAsMnok(plan.cost) : null, formatNokAsMnok(targets.cost)) + bandBadge(bands?.cost))}
      ${row('week', PRESENT.week, vsTarget(plan ? formatWeek(plan.week) : null, formatWeek(targets.week)) + weekBadge)}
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
    <p class="present-approved-text">${PRESENT.approvedText}</p>${
      state.stage === 'plan'
        ? `
    <p class="present-approved-text">${RUN.startText}</p>
    <div class="action-row">
      <button type="button" class="button button-primary" data-action="startRun">${RUN.start}</button>
    </div>`
        : ''
    }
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
  <p class="meeting-line">${PRESENT.clientLine}</p>
  <div class="step-alert" data-region="present-alert" aria-live="polite">${state.approved ? '' : unrealisticHtml(state)}</div>${summaryHtml(state)}${actionHtml(state)}
</div>`;
}

/** The plan-approval dialog: every open warning, the lock sentence, and the two buttons. */
export function approvalDialogHtml(state: Playthrough): string {
  // One line per open warn() record, in warn() order (story 3.3 part 2).
  const warnings = warn(state);
  // F1: the headline comes first and is read out with the lock sentence when the dialog opens.
  const headline = unrealisticHtml(state);
  const describedBy = headline ? `${PRESENT_IDS.dialogUnrealistic} ${PRESENT_IDS.dialogLock}` : PRESENT_IDS.dialogLock;
  const list = warnings.length
    ? `<ul class="dialog-warnings">${warnings.map(w => `<li>${warningText(w)}</li>`).join('')}</ul>`
    : `<p class="dialog-none">${APPROVAL.noWarnings}</p>`;
  return `
<div class="scrim"></div>
<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="${PRESENT_IDS.dialogTitle}" aria-describedby="${describedBy}">
  <h2 class="dialog-title" id="${PRESENT_IDS.dialogTitle}">${APPROVAL.title}</h2>${headline ? `<div id="${PRESENT_IDS.dialogUnrealistic}">${headline}</div>` : ''}
  <p id="${PRESENT_IDS.dialogLock}">${APPROVAL.lock}</p>
  <h3 class="field-label">${APPROVAL.warnings}</h3>${list}
  <div class="action-row">
    <button type="button" class="button button-primary" data-action="confirmApprove">${APPROVAL.confirm}</button>
    <button type="button" class="button button-secondary" data-action="cancelApprove">${APPROVAL.back}</button>
  </div>
</div>`;
}
