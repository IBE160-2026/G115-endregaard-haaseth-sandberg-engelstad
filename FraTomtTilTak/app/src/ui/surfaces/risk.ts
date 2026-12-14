// The Risiko og reserve step (story 2.8, FR-10–FR-12): the concept's known risks, each a radio group of
// its offered responses with cost now and effect if it occurs, and the reserve in weeks and MNOK. The
// form is mounted once per opening; after that only the outputs change: the consequence table, the
// primary button's state and reason, and the top bar. Figures come from `derive`; text from content.
import { BAND_NAME, STEPS } from '../../content/frame';
import { formatMnokField } from '../../content/format';
import {
  missingRiskReason,
  optionText,
  PLAN_SO_FAR,
  planSoFarText,
  RISK,
  RISK_NAME,
  riskFacts,
  riskRows,
  riskWarningInfo,
} from '../../content/risk';
import { PART_NAME } from '../../content/schedule';
import { warn } from '../../engine/adviser/warn';
import { derive } from '../../engine/derive';
import type { Playthrough } from '../../engine/playthrough';
import { type ConceptRisk, knownRisks, responseOutcomes } from '../../engine/risks';
import { BAND_CLASS, warningInfobarHtml } from './concept';

/** Ids the form uses for labels and descriptions. */
export const RISK_IDS = { reason: 'risk-reason', weeks: 'reserve-weeks', cost: 'reserve-cost' } as const;

/** True while a risk has no response or a reserve field is empty; it blocks "Neste" and Legg frem. */
export function riskIncomplete(state: Playthrough): boolean {
  const d = derive(state);
  return d.missingResponses.length > 0 || !d.reserveComplete;
}

/** The visible reason under a blocked "Neste", or '' when it is enabled. */
export function riskReason(state: Playthrough): string {
  const { reserve } = state.draft;
  return missingRiskReason(derive(state).missingResponses.length, reserve.weeks === null, reserve.cost === null);
}

/** A reserve field's text: whole weeks, or MNOK with a comma; empty when not set. */
export const reserveWeeksValue = (state: Playthrough) =>
  state.draft.reserve.weeks === null ? '' : String(state.draft.reserve.weeks);
export const reserveCostValue = (state: Playthrough) =>
  state.draft.reserve.cost === null ? '' : formatMnokField(state.draft.reserve.cost);

const riskHtml = (state: Playthrough) => (cr: ConceptRisk) => {
  const { risk, p } = cr;
  const chosen = state.draft.choices[risk.id];
  const options = responseOutcomes(cr)
    .filter(o => o.offered)
    .map(o => {
      const t = optionText(o);
      return `
        <label class="risk-option">
          <input type="radio" name="risk-${risk.id}" value="${o.response}" data-input="response" data-risk="${risk.id}"${o.response === chosen ? ' checked' : ''}>
          <span class="option-name">${t.name}</span>
          <span class="option-now">${t.now}</span>
          <span class="option-effect">${t.effect}</span>
        </label>`;
    })
    .join('');
  const accept = responseOutcomes(cr)[0];
  return `
    <fieldset class="risk" data-risk="${risk.id}">
      <legend class="risk-legend">
        <span class="risk-name">${RISK_NAME[risk.id]}</span>
        <span class="risk-facts">${riskFacts(p, PART_NAME[risk.part], accept.delay, accept.cost)}</span>
      </legend>${options}
    </fieldset>`;
};

/** A reserve field; weeks get a numeric keypad, MNOK a decimal one. The unit is part of the description. */
const reserveFieldHtml = (
  id: string,
  input: string,
  label: string,
  unit: string,
  value: string,
  mode: 'numeric' | 'decimal',
) => `
    <div class="duration-row">
      <label class="duration-label" for="${id}">${label}</label>
      <input type="text" class="number-field duration-field" id="${id}" data-input="${input}" inputmode="${mode}" autocomplete="off" aria-describedby="${id}-unit" value="${value}">
      <span class="duration-unit" id="${id}-unit">${unit}</span>
    </div>`;

/**
 * The inside of the InfoBar region: one yellow InfoBar per empty reserve or response that costs more
 * than its risk (FR-36), or nothing.
 */
export const riskAlertHtml = (state: Playthrough) =>
  warn(state)
    .filter(r => r.ruleId === 'FR-36')
    .map(r => warningInfobarHtml(riskWarningInfo(r)))
    .join('');

/**
 * R3 follow-up F14: the inside of the strip that stays in view while the form scrolls: the plan's cost and finish
 * week with the choices so far, each against its target. Over the target is said in words, not by colour alone.
 */
export function planSoFarHtml(state: Playthrough): string {
  const d = derive(state);
  const t = planSoFarText(d.planSoFar, d.targets);
  const label = `<span class="plan-so-far-label">${PLAN_SO_FAR.label}</span>`;
  if (!t) return `${label}<span class="plan-so-far-figure">${PLAN_SO_FAR.empty}</span>`;
  const figure = (name: string, text: string, over: boolean) =>
    `<span class="plan-so-far-figure${over ? ' is-over' : ''}" data-so-far="${name}">${text}${over ? ` <span class="plan-so-far-over">${PLAN_SO_FAR.over}</span>` : ''}</span>`;
  return `${label}${figure('cost', t.cost, t.costOver)}${figure('week', t.week, t.weekOver)}<span class="plan-so-far-note">${t.note}</span>`;
}

/** The Risiko og reserve form, mounted once per opening with the draft's current choices. */
export function riskStepHtml(state: Playthrough): string {
  const blocked = riskIncomplete(state);
  return `
<div class="risk-step">
  <h2 class="step-title" tabindex="-1">${STEPS.risiko}</h2>
  <div class="step-alert" data-region="risk-alert" aria-live="polite">${riskAlertHtml(state)}</div>
  <p class="step-intro">${RISK.intro(derive(state).concept.siteOverheadPerWeek)}</p>
  <h3 class="field-label">${RISK.risksLegend}</h3>
  <div class="risk-list">${knownRisks(state.draft.concept).map(riskHtml(state)).join('')}
  </div>
  <fieldset class="duration-fields">
    <legend class="field-label">${RISK.reserveLegend}</legend>${reserveFieldHtml(RISK_IDS.weeks, 'reserveWeeks', RISK.reserveWeeks, RISK.weeksUnit, reserveWeeksValue(state), 'numeric')}${reserveFieldHtml(RISK_IDS.cost, 'reserveCost', RISK.reserveCost, RISK.mnokUnit, reserveCostValue(state), 'decimal')}
  </fieldset>
  <div class="action-row">
    <button type="button" class="button button-primary" data-action="riskNext" aria-describedby="${RISK_IDS.reason}"${blocked ? ' aria-disabled="true"' : ''}>${RISK.next}</button>
  </div>
  <p class="blocked-reason" id="${RISK_IDS.reason}" data-region="risk-reason">${riskReason(state)}</p>
  <p class="plan-so-far" data-region="plan-so-far">${planSoFarHtml(state)}</p>
</div>`;
}

/** The consequence table on Risiko og reserve: exposure, upfront, and the plan with its bands once complete. */
export function riskConsequenceHtml(state: Playthrough): string {
  const { exposure, plan, bands } = derive(state);
  const rows = riskRows({
    expectedTotal: exposure.expectedTotal,
    delayTenths: exposure.expectedDelayTenths,
    upfront: exposure.upfront,
    planCost: plan?.cost ?? null,
    planWeek: plan?.week ?? null,
  });
  const band = (id: string) => (id === 'planCost' ? bands?.cost : id === 'planWeek' ? bands?.week : undefined);
  const badge = (id: string) => {
    const b = band(id);
    return b ? ` <span class="badge ${BAND_CLASS[b]}" data-band="${b}">${BAND_NAME[b]}</span>` : '';
  };
  return `
<div class="consequence-live" data-region="consequence-live" aria-live="polite">
<table class="consequence-table">
  <caption>${RISK.tableCaption}</caption>
  <tbody>${rows.map(r => `<tr data-row="${r.id}"><th scope="row">${r.label}</th><td>${r.value}${badge(r.id)}</td></tr>`).join('')}
  </tbody>
</table>
</div>`;
}
