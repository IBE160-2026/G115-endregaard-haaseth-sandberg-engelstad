// The Konsept step (story 2.5, FR-3–FR-6): plot card, floors slider with a mirrored number field and
// the structural-system radios. The form is mounted once per opening, so inputs keep focus and caret;
// after that only the output parts change: the InfoBar, the consequence table, and the primary
// button's state and reason. Every figure comes from `derive`. Pure HTML; text from content.
import { blockedReason, breachInfo, CONCEPT, conceptRows, plotFacts, SYSTEM_LABEL } from '../../content/concept';
import { STEPS, BAND_NAME } from '../../content/frame';
import { params, type System } from '../../engine/data/params';
import { derive } from '../../engine/derive';
import type { Playthrough } from '../../engine/playthrough';
import type { Band } from '../../engine/targets';
import type { ConceptFacts } from '../scene/sceneState';

/** The floors a student can choose (the slider's stops, as `reduce` accepts them). */
export const FLOOR_STOPS = [3, 4, 5, 6, 7, 8] as const;

/** The most floors within the height limit: floor(S9 ÷ S4). */
export const MAX_FLOORS_WITHIN = Math.floor(params.S9.value / params.S4.value);

const SYSTEMS = Object.keys(SYSTEM_LABEL) as System[];

/** Ids the form uses for labels and descriptions. */
export const CONCEPT_IDS = { slider: 'floors-slider', number: 'floors-number', reason: 'concept-reason' } as const;

const tickHtml = (floors: number) => (n: number) =>
  `<span class="slider-tick"${n === floors ? ' data-current="true"' : ''}>${n}</span>`;

const radioHtml = (current: System) => (system: System) =>
  `
      <label class="system-option">
        <input type="radio" name="system" value="${system}" data-input="system"${system === current ? ' checked' : ''}>
        <span>${SYSTEM_LABEL[system]}</span>
      </label>`;

/** The Konsept form, mounted once per opening with the draft's current concept. */
export function conceptHtml(state: Playthrough): string {
  const { floors, system } = state.draft.concept;
  const facts = plotFacts(params.S7.value, params.S8.value, params.S9.value);
  const [min, max] = [FLOOR_STOPS[0], FLOOR_STOPS[FLOOR_STOPS.length - 1]];
  return `
<div class="concept">
  <h2 class="step-title" tabindex="-1">${STEPS.konsept}</h2>
  <div class="concept-alert" data-region="concept-alert" aria-live="assertive" aria-atomic="true">${conceptAlertHtml(state)}</div>
  <p class="step-intro">${CONCEPT.intro}</p>
  <section class="plot-card" aria-labelledby="plot-heading">
    <h3 class="plot-heading" id="plot-heading">${CONCEPT.plotHeading}</h3>
    <ul class="plot-facts">${facts.map(f => `<li>${f}</li>`).join('')}</ul>
  </section>
  <div class="field">
    <label class="field-label" for="${CONCEPT_IDS.slider}">${CONCEPT.floorsLabel}</label>
    <div class="floors-control">
      <div class="slider">
        <input type="range" id="${CONCEPT_IDS.slider}" data-input="floors" min="${min}" max="${max}" step="1" value="${floors}">
        <div class="slider-ticks" data-region="floor-ticks" aria-hidden="true">${FLOOR_STOPS.map(tickHtml(floors)).join('')}</div>
      </div>
      <input type="number" class="number-field" id="${CONCEPT_IDS.number}" data-input="floorsNumber" min="${min}" max="${max}" step="1" value="${floors}" inputmode="numeric" aria-label="${CONCEPT.floorsNumberLabel}">
    </div>
  </div>
  <fieldset class="system-options">
    <legend class="field-label">${CONCEPT.systemLegend}</legend>${SYSTEMS.map(radioHtml(system)).join('')}
  </fieldset>
  <div class="action-row">
    <button type="button" class="button button-primary" data-action="conceptNext" aria-describedby="${CONCEPT_IDS.reason}"${blocked(state) ? ' aria-disabled="true"' : ''}>${CONCEPT.next}</button>
  </div>
  <p class="blocked-reason" id="${CONCEPT_IDS.reason}" data-region="concept-reason">${conceptReason(state)}</p>
</div>`;
}

/** True when a zoning breach blocks "Neste". */
export const blocked = (state: Playthrough) => derive(state).breaches.length > 0;

/** The visible reason under a blocked "Neste", or '' when it is enabled. */
export function conceptReason(state: Playthrough): string {
  const [first] = derive(state).breaches;
  return first ? blockedReason(first, MAX_FLOORS_WITHIN) : '';
}

/** The inside of the InfoBar region: one red InfoBar per breach, or nothing. */
export function conceptAlertHtml(state: Playthrough): string {
  const { floors } = state.draft.concept;
  return derive(state)
    .breaches.map(b => {
      const { lead, text } = breachInfo(b, floors);
      return `
    <div class="infobar infobar-error"><span class="infobar-icon" aria-hidden="true">!</span><p><strong>${lead}</strong> ${text}</p></div>`;
    })
    .join('');
}

/**
 * A yellow, non-blocking InfoBar (story 3.3 part 2): an open warning that does not stop "Neste"
 * (EXPERIENCE.md State Patterns). Tidsplan and Risiko og reserve use it.
 */
export const warningInfobarHtml = ({ lead, text }: { lead: string; text: string }) => `
    <div class="infobar infobar-warning"><span class="infobar-icon" aria-hidden="true">!</span><p><strong>${lead}</strong> ${text}</p></div>`;

/** The badge class for each R29 band; shared by every consequence table. */
export const BAND_CLASS = { on: 'badge-ok', slightly: 'badge-warn', clearly: 'badge-bad' } as const;

/** A band badge with a leading space, or '' without a band; shared by Legg frem, the debrief and its top bar. */
export const bandBadge = (band: Band | undefined) =>
  band ? ` <span class="badge ${BAND_CLASS[band]}" data-band="${band}">${BAND_NAME[band]}</span>` : '';

/**
 * The consequence table for the draft concept (FR-6); an offending row is red and names its limit.
 * It sits in a polite live region; the app mounts it once per opening and then patches only the rows
 * that changed, so a screen reader hears the changed values, not the whole table.
 */
export function consequenceHtml(state: Playthrough): string {
  const { concept, breaches } = derive(state);
  const heightBreach = breaches.find(b => b.limit === 'height');
  const plotBreach = breaches.some(b => b.limit === 'footprint');
  const rows = conceptRows({
    plotArea: concept.plotArea,
    plotCost: concept.plotCost,
    buildingCost: concept.buildingCost,
    height: concept.height,
    heightLimit: heightBreach ? heightBreach.max : null,
    week: concept.referenceWeek,
    siteOverheadPerWeek: concept.siteOverheadPerWeek,
  });
  const bad = (id: string) => (id === 'height' && heightBreach) || (id === 'plotArea' && plotBreach);
  const badge = (id: string) =>
    id === 'week'
      ? ` <span class="badge ${BAND_CLASS[concept.weekBand]}" data-band="${concept.weekBand}">${BAND_NAME[concept.weekBand]}</span>`
      : '';
  return `
<div class="consequence-live" data-region="consequence-live" aria-live="polite">
<table class="consequence-table">
  <caption>${CONCEPT.tableCaption}</caption>
  <tbody>${rows
    .map(
      r => `
    <tr data-row="${r.id}"${bad(r.id) ? ' class="row-bad"' : ''}><th scope="row">${r.label}</th><td>${r.value}${badge(r.id)}</td></tr>`,
    )
    .join('')}
  </tbody>
</table>
</div>`;
}

/** What the 3D card needs about the draft concept. */
export function conceptFacts(state: Playthrough): ConceptFacts {
  const { floors, system } = state.draft.concept;
  const { footprint, plotArea } = derive(state).concept;
  return { floors, system, footprintM2: footprint, plotM2: plotArea };
}
