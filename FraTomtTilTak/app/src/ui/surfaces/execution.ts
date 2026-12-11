// Stage 2, the execution surface (story 4.6, AD-6, AD-17): the top-bar forecast cards, the progress rail,
// the progress panel in the form column, and the stage 3 placeholder. Pure HTML builders from `deriveRun`;
// all text comes from content. The app's clock moves the cursor; nothing here keeps time.
import { formatNokAsMnok, formatWeek } from '../../content/format';
import { BAND_NAME, withTarget } from '../../content/frame';
import {
  EVENTS_SO_FAR,
  MILESTONES_RUN,
  PATHS,
  RESERVE_USED_UP,
  RUN,
  RUN_FIGURES,
  type RunFigureId,
  reserveLeftText,
} from '../../content/execution';
import { LOG_TEXT } from '../../content/decisionLog';
import { CARD, consequenceText, EVENT_DETAIL, eventText, OPTION_NAME } from '../../content/events';
import { MILESTONE_NAME, PART_NAME } from '../../content/schedule';
import { PARTS } from '../../engine/concept';
import { params } from '../../engine/data/params';
import type { CardFigures, CardRow, MilestoneState, PathFigures, PathsFigures, RunFigures } from '../../engine/derive';
import { maxHire, type OptionId } from '../../engine/options';
import { decisionsOf, type EventDecided, type Playthrough } from '../../engine/playthrough';
import { replay } from '../../engine/replay';
import { BAND_CLASS } from './concept';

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

/** The badge colour of each R31 state; the badge text always names the state. */
const MILESTONE_CLASS: Record<MilestoneState, string> = {
  planned: 'badge-neutral',
  atRisk: 'badge-warn',
  reached: 'badge-ok',
  missed: 'badge-bad',
};

/** Story 4.9: the approved milestones with their week and R31 state, under the parts. */
function milestonesHtml(f: RunFigures): string {
  const rows = f.milestones
    .map(
      m => `
        <li class="run-milestone" data-part="${m.part}" data-state="${m.state}">
          <span class="run-milestone-name">${MILESTONE_NAME[m.part]}</span>
          <span class="run-milestone-week">${MILESTONES_RUN.week(m.week)}</span>
          <span class="badge ${MILESTONE_CLASS[m.state]}">${MILESTONES_RUN.state[m.state]}</span>
        </li>`,
    )
    .join('');
  return `
      <h2 class="run-milestones-title">${MILESTONES_RUN.title}</h2>
      <ul class="run-milestones">${rows}
      </ul>`;
}

/** The inside of the rail in stages 2 and 3: the week, each main part with weeks done and its state in words, then the milestones. */
export function runRailHtml(f: RunFigures): string {
  // The visible run (R34): a part that has not started shows the student's estimate, never its actual weeks.
  const parts = PARTS.map(part => {
    const { done, of } = f.visibleTimeline.parts[part];
    const started = done > 0 || f.visibleRun.parts[part].start === f.visibleTimeline.week;
    const state = done >= of ? 'done' : started ? 'active' : 'waiting';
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
      </ol>${milestonesHtml(f)}`;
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
    <button type="button" class="button button-primary" data-action="togglePlay">${playing ? RUN.pause : RUN.resume}</button>
    <button type="button" class="button button-secondary" data-action="skipToEvent">${RUN.skip}</button>
  </div>
</div>`;
}

/** One decided event as the "Hendelser så langt" card shows it. */
export interface EventSoFar {
  readonly title: string;
  readonly chosen: string;
  /** What the decision changed in the full forecast: weeks and NOK. */
  readonly weeks: number;
  readonly cost: number;
}

/**
 * Stage 2 polish: each decided event, newest first, with what it and the choice made changed in the forecast
 * (the run with the decisions up to it against the run with those before it). Pure.
 */
export function eventsSoFar(state: Playthrough): EventSoFar[] {
  const plan = state.approved;
  if (!plan) return [];
  const all = decisionsOf(state);
  const forecast = (upTo: number) => replay(plan, state.draws, (_e, j) => (j <= upTo ? (all[j] ?? null) : null));
  return state.log
    .filter((e): e is EventDecided => e.kind === 'eventDecided')
    .map(e => {
      const before = forecast(e.index - 1);
      const after = forecast(e.index);
      const { option, h } = e.choice;
      const name =
        option === 'hire' && h !== undefined ? `${OPTION_NAME.hire} ${LOG_TEXT.hired(h)}` : OPTION_NAME[option];
      return {
        title: eventText(e.event, 0, 0).title,
        chosen: name,
        weeks: after.week - before.week,
        cost: after.cost - before.cost,
      };
    })
    .reverse();
}

/**
 * The card under the progress panel: the events so far, or a line saying there are none yet. A plain block, not a
 * section: the card around it is already the region named "Hendelser så langt" (axe `landmark-unique`).
 */
export function eventsSoFarHtml(rows: readonly EventSoFar[]): string {
  const items = rows
    .map(
      r => `
    <li class="events-so-far-item">
      <span class="events-so-far-title">${r.title}</span>
      <span class="events-so-far-choice">${EVENTS_SO_FAR.chosen(r.chosen)}</span>
      <span class="events-so-far-delta">${CARD.delta(r.weeks, r.cost)}</span>
    </li>`,
    )
    .join('');
  return `
<div class="events-so-far">
  <h2 class="events-so-far-heading">${EVENTS_SO_FAR.title}</h2>
  ${
    rows.length
      ? `<ol class="events-so-far-list">${items}
  </ol>`
      : `<p class="events-so-far-none">${EVENTS_SO_FAR.none}</p>`
  }
</div>`;
}

/** Stage 3 (story 5.7): "Last ned beslutningsloggen" at the end of the debrief page. */
export function debriefLogHtml(): string {
  return `
<p class="debrief-log">
  <button type="button" class="button button-secondary" data-action="downloadLog">${LOG_TEXT.downloadPanel}</button>
</p>`;
}

// Story 4.7: the event card (UX-DR14, UX-DR15, UX-DR24).

/** The radio rows' input name, and ids the card's controls are reached by. */
export const CARD_IDS = {
  input: 'eventOption',
  confirmNote: 'card-confirm-note',
  capacityNote: 'card-capacity',
} as const;

/** The cells of an option row that change with the hire stepper. */
export const CARD_CELLS = ['now', 'later', 'delta', 'consequence'] as const;
export type CardCell = (typeof CARD_CELLS)[number];

const nowText = (card: CardFigures, row: CardRow) =>
  CARD.nowValue(card.pending.event.part, row.now.weeks, row.now.cost);

/** A row's three figures and what the option leads to (F8), as the card shows them; also used to update them in place. */
export function rowCells(card: CardFigures, row: CardRow): Record<CardCell, string> {
  return {
    now: nowText(card, row),
    later: CARD.laterValue(row.later.week, row.later.cost),
    delta: CARD.delta(row.delta.weeks, row.delta.cost),
    consequence: consequenceText(row),
  };
}

/** The tone of a row's delta: good when the forecast cost goes down (FR-35). */
export const deltaTone = (row: CardRow) => (row.delta.cost < 0 ? 'good' : 'neutral');

function stepperHtml(h: number): string {
  const { min } = params.S32.value;
  const atMin = h <= min ? ' aria-disabled="true"' : '';
  const atMax = h >= maxHire() ? ` aria-disabled="true" aria-describedby="${CARD_IDS.capacityNote}"` : '';
  return `
      <div class="hire-stepper" role="group" aria-label="${CARD.workers}">
        <button type="button" class="button button-secondary stepper-button" data-action="hireStep" data-step="-1" aria-label="${CARD.fewer}"${atMin}>−</button>
        <span class="stepper-value" data-region="hire-value" aria-live="polite">${h}</span>
        <button type="button" class="button button-secondary stepper-button" data-action="hireStep" data-step="1" aria-label="${CARD.more}"${atMax}>+</button>
        <span class="stepper-note" id="${CARD_IDS.capacityNote}" data-region="hire-note"${h >= maxHire() ? '' : ' hidden'}>${CARD.capacity(params.S36.value)}</span>
      </div>`;
}

function rowHtml(card: CardFigures, row: CardRow, h: number, chosen: OptionId | null): string {
  const { id } = row.option;
  const cells = rowCells(card, row);
  const tag =
    card.recommendation.values.option === id ? ` <span class="badge badge-neutral">${CARD.recommended}</span>` : '';
  const warning = row.option.warning
    ? `
      <div class="infobar infobar-warning" data-region="heavy-warning"${chosen === id ? '' : ' hidden'}><span class="infobar-icon" aria-hidden="true">!</span><p><strong>${CARD.heavyLead}</strong> ${CARD.heavyWarning(Number(row.option.warning.values.hours), Number(row.option.warning.values.cap))}</p></div>`
    : '';
  return `
    <div class="option-row" data-option="${id}">
      <label class="option-choice">
        <input type="radio" name="${CARD_IDS.input}" value="${id}" data-input="${CARD_IDS.input}"${chosen === id ? ' checked' : ''}>
        <span class="event-option-name">${OPTION_NAME[id]}</span>${tag}
      </label>
      <dl class="option-figures">
        <dt>${CARD.now}</dt><dd data-cell="now">${cells.now}</dd>
        <dt>${CARD.later}</dt><dd data-cell="later">${cells.later}</dd>
        <dt class="visually-hidden">${CARD.deltaLabel}</dt><dd class="option-delta" data-cell="delta" data-tone="${deltaTone(row)}">${cells.delta}</dd>
      </dl>
      <p class="option-consequence" data-cell="consequence">${cells.consequence}</p>${id === 'hire' ? stepperHtml(h) : ''}${warning}
    </div>`;
}

/** The card for the pending event: what happened, then the options as radio rows, then "Bekreft valg". */
export function eventCardHtml(card: CardFigures, estimate: number, h: number, chosen: OptionId | null): string {
  const { title, text } = eventText(card.pending.event, estimate, card.pending.W);
  const disabled = chosen === null ? ` aria-disabled="true" aria-describedby="${CARD_IDS.confirmNote}"` : '';
  return `
<div class="event-card" data-event="${card.pending.event.id}">
  <h2 class="step-title event-title" tabindex="-1">${title}</h2>
  <p class="event-text">${text}</p>
  <p class="event-detail">${EVENT_DETAIL[card.pending.event.id]}</p>
  <fieldset class="event-options">
    <legend>${CARD.legend}</legend>${card.rows.map(row => rowHtml(card, row, h, chosen)).join('')}
  </fieldset>
  <div class="action-row">
    <button type="button" class="button button-primary" data-action="confirmChoice"${disabled}>${CARD.confirm}</button>
  </div>
  <p class="blocked-reason" id="${CARD_IDS.confirmNote}"${chosen === null ? '' : ' hidden'}>${CARD.chooseFirst}</p>
</div>`;
}

// Story 4.8: the path comparison (UX-DR16).

function pathCardHtml(
  id: 'mine' | 'ai',
  path: PathFigures,
  targets: PathsFigures['targets'],
  note: string,
  optimistic = false,
): string {
  const badge = (band: PathFigures['costBand']) =>
    ` <span class="badge ${BAND_CLASS[band]}" data-band="${band}">${BAND_NAME[band]}</span>`;
  // Playtest 2026-12-11: no green "På mål" for a finish week that rests on an unrealistic schedule.
  const weekBadge =
    optimistic && path.weekBand === 'on'
      ? ` <span class="badge badge-neutral" data-band="below-reference">${PATHS.belowReference}</span>`
      : badge(path.weekBand);
  return `
    <section class="path-card" data-path="${id}">
      <h3 class="path-title">${PATHS[id]}</h3>
      <dl class="path-figures">
        <dt>${PATHS.week}</dt><dd data-cell="week">${withTarget(formatWeek(path.week), formatWeek(targets.week))}${weekBadge}</dd>
        <dt>${PATHS.cost}</dt><dd data-cell="cost">${withTarget(formatNokAsMnok(path.cost), formatNokAsMnok(targets.cost))}${badge(path.costBand)}</dd>
      </dl>
      <p class="path-note">${note}</p>
    </section>`;
}

/** "Din vei" (with what Rådgiver recommended) and "AI-veien" (the opponent's own plan, F7) side by side, then "Fortsett byggingen". */
export function pathsHtml(paths: PathsFigures, chosen: OptionId): string {
  const mineNote =
    chosen === paths.recommended
      ? PATHS.same(OPTION_NAME[chosen])
      : `${PATHS.youChose(OPTION_NAME[chosen])} ${PATHS.adviserChose(OPTION_NAME[paths.recommended])}`;
  const aiNote = paths.first ? PATHS.aiNote : PATHS.aiNoteShort;
  const remaining = paths.remaining
    ? `
  <p class="paths-remaining" data-region="paths-remaining">${PATHS.remaining(paths.remaining.estimate, paths.remaining.reference)}</p>`
    : '';
  return `
<div class="paths-panel">
  <h2 class="step-title" tabindex="-1">${PATHS.title}</h2>
  <p>${PATHS.intro}</p>
  <div class="path-cards">${pathCardHtml('mine', paths.student, paths.targets, mineNote, paths.optimistic)}${pathCardHtml('ai', paths.ai, paths.targets, aiNote)}
  </div>${remaining}
  <div class="action-row">
    <button type="button" class="button button-primary" data-action="continueRun">${PATHS.continue}</button>
  </div>
</div>`;
}
