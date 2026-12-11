// The debrief's first three sections (story 5.4, FR-24, FR-26, FR-38): Resultat, Budsjettbroen and Det som
// betydde mest. Pure HTML builders over a DebriefView; figures and bands come from the view, text from
// content. The bridge is one list of bars that drives both the waterfall SVG and its "Vis som tabell".
import {
  BAND_ICON,
  BRIDGE,
  BRIDGE_LABEL,
  bridgeValue,
  DEBRIEF_SECTIONS,
  type DebriefSectionId,
  decisionName,
  IMPACT,
  impactWording,
  planGapCost,
  planGapWeeks,
  RESULT,
  resultVerdict,
  targetCost,
  targetWeek,
} from '../../content/debrief';
import { formatNokAsMnok, formatNokDeltaAsMnok, formatWeek, shownNokDifference } from '../../content/format';
import type { DebriefView } from '../../engine/debrief/types';
import type { Band } from '../../engine/targets';
import { NOK_PER_MNOK, roundDiv } from '../../engine/units';
import { bandBadge } from './concept';

/** How many ranked decisions the debrief shows (decision 2026-12-07: no "Vis alle"). */
export const TOP_IMPACTS = 3;

/** The id of a section; the rail links to it. */
export const sectionId = (id: DebriefSectionId) => `debrief-${id}`;

/** A waterfall bar: a total from the axis, or a cause from the running total. */
export interface BridgeBar {
  readonly id: 'target' | 'plan' | 'estimate' | 'events' | 'decisions' | 'final';
  /** `zero` for a cause that rounds to 0,0 MNOK: neutral, since its label has no sign. */
  readonly kind: 'total' | 'up' | 'down' | 'zero';
  /** NOK at the bar's two ends; a total starts at null (the axis). */
  readonly from: number | null;
  readonly to: number;
  /** The signed change for a cause, or the value for a total, in NOK. */
  readonly nok: number;
  readonly label: string;
  readonly value: string;
}

/** A cause's colour follows its label: its shown tenths of an MNOK, so 0,0 is neither up nor down. */
function causeKind(tenths: number): BridgeBar['kind'] {
  return tenths > 0 ? 'up' : tenths < 0 ? 'down' : 'zero';
}

const TENTH = NOK_PER_MNOK / 10;
const tenthsOf = (nok: number) => roundDiv(nok, TENTH);

/**
 * Playtest of 97cc61f (display only): the causes' shown tenths of an MNOK, rounded with the largest-remainder
 * method so they add up exactly to the shown Resultat − Mål. Each cause is floored, then the tenths still
 * missing go to the largest remainders (or, if too many, come off the smallest). Engine figures are unchanged.
 */
export function shownCauseTenths(causes: readonly number[], totalTenths: number): number[] {
  const floors = causes.map(nok => Math.floor(nok / TENTH));
  const order = causes
    .map((nok, i) => ({ i, rest: nok - floors[i] * TENTH }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  let missing = totalTenths - floors.reduce((a, b) => a + b, 0);
  const shown = [...floors];
  for (let k = 0; missing > 0; k = (k + 1) % order.length, missing--) shown[order[k].i] += 1;
  for (let k = order.length - 1; missing < 0; k = (k - 1 + order.length) % order.length, missing++) {
    shown[order[k].i] -= 1;
  }
  return shown;
}

/** The bars in order: target, the four causes (R26 order), final. */
export function bridgeBars(view: DebriefView): BridgeBar[] {
  const total = (id: 'target' | 'final', nok: number): BridgeBar => ({
    id,
    kind: 'total',
    from: null,
    to: nok,
    nok,
    label: BRIDGE_LABEL[id],
    value: bridgeValue(nok, true),
  });
  const bars: BridgeBar[] = [total('target', view.targets.cost)];
  const shown = shownCauseTenths(
    view.bridge.causes.map(c => c.nok),
    tenthsOf(view.final.cost) - tenthsOf(view.targets.cost),
  );
  let running = view.targets.cost;
  view.bridge.causes.forEach(({ cause, nok }, i) => {
    bars.push({
      id: cause,
      kind: causeKind(shown[i]),
      from: running,
      to: running + nok,
      nok,
      label: BRIDGE_LABEL[cause],
      value: bridgeValue(shown[i] * TENTH, false),
    });
    running += nok;
  });
  bars.push(total('final', view.final.cost));
  return bars;
}

// Waterfall geometry, in SVG user units.
const WIDTH = 640;
const HEIGHT = 260;
const TOP = 28;
const BOTTOM = 36;
const SIDE = 16;
const PLOT_H = HEIGHT - TOP - BOTTOM;
const BAR_SHARE = 0.6;
/** The axis sits this share of the figures' span below the lowest figure, so totals stay visible. */
const FLOOR_SHARE = 0.6;
const HEADROOM_SHARE = 0.1;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The bridge as an inline SVG waterfall; `role="img"` with every bar in its accessible name. */
export function bridgeSvgHtml(bars: readonly BridgeBar[]): string {
  const ends = bars.flatMap(b => (b.from === null ? [b.to] : [b.from, b.to]));
  const min = Math.min(...ends);
  const max = Math.max(...ends);
  const span = max - min || 1;
  const lo = min - span * FLOOR_SHARE;
  const hi = max + span * HEADROOM_SHARE;
  const y = (nok: number) => r1(TOP + ((hi - nok) / (hi - lo)) * PLOT_H);
  const slot = (WIDTH - 2 * SIDE) / bars.length;
  const barW = r1(slot * BAR_SHARE);
  const parts: string[] = [];
  const axis = HEIGHT - BOTTOM;
  parts.push(`<line x1="${SIDE}" y1="${axis}" x2="${WIDTH - SIDE}" y2="${axis}" class="wf-axis"/>`);
  bars.forEach((b, i) => {
    const x = r1(SIDE + i * slot + (slot - barW) / 2);
    const cx = r1(SIDE + i * slot + slot / 2);
    const yTop = y(b.from === null ? b.to : Math.max(b.from, b.to));
    const yBottom = b.from === null ? axis : y(Math.min(b.from, b.to));
    const h = Math.max(r1(yBottom - yTop), 1);
    parts.push(
      `<rect x="${x}" y="${yTop}" width="${barW}" height="${h}" class="wf-bar wf-${b.kind}" data-step="${b.id}"/>`,
    );
    parts.push(`<text x="${cx}" y="${r1(yTop - 6)}" class="wf-value" text-anchor="middle">${b.value}</text>`);
    parts.push(`<text x="${cx}" y="${axis + 20}" class="wf-label" text-anchor="middle">${b.label}</text>`);
    // A thin link from this bar's end to the next bar's start, at the running total.
    if (i < bars.length - 1) {
      const ly = y(b.to);
      parts.push(`<line x1="${r1(x + barW)}" y1="${ly}" x2="${r1(x + slot)}" y2="${ly}" class="wf-link"/>`);
    }
  });
  return `<svg class="waterfall" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${BRIDGE.chartName(bars)}">${parts.join('')}</svg>`;
}

/** The table equivalent: the same labels and values as the bars, plus the sum of the causes. */
export function bridgeTableHtml(bars: readonly BridgeBar[]): string {
  const row = (id: string, label: string, value: string) =>
    `<tr data-step="${id}"><th scope="row">${label}</th><td>${value}</td></tr>`;
  // Round 3 (exp): the sum is the difference of the two shown totals (Resultat − Mål), so it agrees with them
  // to the tenth; the causes sum to the same exact NOK (R26).
  const total = (id: BridgeBar['id']) => bars.find(b => b.id === id)?.nok ?? 0;
  const sum = shownNokDifference(total('final'), total('target'));
  // F10: a cause that raised the cost reads red, one that lowered it green; the sign on the value says the same.
  const rows = bars.map(b => {
    const html = row(b.id, b.label, b.value);
    return b.kind === 'up' || b.kind === 'down' ? html.replace('<tr ', `<tr data-tone="${b.kind}" `) : html;
  });
  // The sum goes after the last cause, before the final total.
  rows.splice(bars.length - 1, 0, row('sum', BRIDGE.sum, formatNokDeltaAsMnok(sum)));
  return `
  <table>
    <thead><tr>${BRIDGE.tableHead.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody>
  </table>`;
}

/** A section heading; the rail anchors to its section. Shared with story 5.6 (debriefClose.ts). */
export const heading = (id: DebriefSectionId) =>
  `<h2 class="debrief-title" id="${sectionId(id)}-title" tabindex="-1">${DEBRIEF_SECTIONS[id]}</h2>`;

export const section = (id: DebriefSectionId, body: string) => `
<section class="card debrief-section" id="${sectionId(id)}" aria-labelledby="${sectionId(id)}-title" data-section="${id}">
  ${heading(id)}${body}
</section>`;

/** F10: a band's glyph beside its colour; decorative, the badge names the band in words. */
export const bandIcon = (band: Band) => `<span class="tone-icon" aria-hidden="true">${BAND_ICON[band]}</span>`;

/** One result figure with its band, the reference it is measured against and, against the plan, the gap. */
function resultItem(id: string, label: string, value: string, band: Band, reference: string, gap = ''): string {
  return `
    <div class="debrief-result-item" data-result="${id}" data-tone="${band}">
      <dt>${label}</dt>
      <dd>${bandIcon(band)}<span class="debrief-figure">${value}</span>${bandBadge(band)}<span class="debrief-target">${reference}</span>${gap ? `<span class="debrief-gap">${gap}</span>` : ''}</dd>
    </div>`;
}

function resultHtml(view: DebriefView): string {
  const { final, bands, targets, planResult: p, outcome } = view;
  const cost = formatNokAsMnok(final.cost);
  const week = formatWeek(final.week);
  // The verdict's glyph follows the outcome: all on target, something slightly over, something clearly over.
  const verdictBand: Band = outcome === 'good' ? 'on' : outcome === 'mixed' ? 'slightly' : 'clearly';
  const id = sectionId('resultat');
  return section(
    'resultat',
    `
  <p class="debrief-intro">${RESULT.intro}</p>
  <p class="debrief-verdict" data-outcome="${outcome}" data-tone="${verdictBand}">${bandIcon(verdictBand)}<span>${resultVerdict(bands, p)}</span></p>
  <div class="debrief-compare">
    <div class="debrief-compare-block" data-compare="targets">
      <h3 class="debrief-subtitle" id="${id}-targets">${RESULT.targetsTitle}</h3>
      <dl class="debrief-result">${resultItem('cost', RESULT.cost, cost, bands.cost, targetCost(targets.cost))}${resultItem('week', RESULT.week, week, bands.week, targetWeek(targets.week))}
      </dl>
    </div>
    <div class="debrief-compare-block" data-compare="plan">
      <h3 class="debrief-subtitle" id="${id}-plan">${RESULT.planTitle}</h3>
      <dl class="debrief-result">${resultItem('planCost', RESULT.cost, cost, p.bands.cost, RESULT.planned(formatNokAsMnok(p.plan.cost), p.reserve.cost > 0), planGapCost(shownNokDifference(final.cost, p.plan.cost)))}${resultItem('planWeek', RESULT.week, week, p.bands.week, RESULT.planned(formatWeek(p.plan.week), p.reserve.weeks > 0), planGapWeeks(p.gap.weeks))}
      </dl>
    </div>
  </div>`,
  );
}

function bridgeHtml(view: DebriefView): string {
  const bars = bridgeBars(view);
  const { used, budget } = view.bridge.reserve;
  return section(
    'bro',
    `
  <p class="debrief-intro">${BRIDGE.intro}</p>
  <div class="waterfall-chart">${bridgeSvgHtml(bars)}</div>
  <p class="debrief-reserve" data-reserve>${BRIDGE.reserve(used, budget)}</p>${
    budget > 0
      ? `
  <p class="debrief-reserve" data-plan-costs>${BRIDGE.planCosts(view.planResult.plan.cost - budget, view.planResult.plan.cost)}</p>`
      : ''
  }
  <details class="debrief-table">
    <summary>${BRIDGE.showTable}</summary>${bridgeTableHtml(bars)}
  </details>`,
  );
}

function impactHtml(view: DebriefView): string {
  const top = view.impact.slice(0, TOP_IMPACTS);
  const list = top.length
    ? `<ol class="impact-list">${top
        .map(
          (row, i) => `
    <li class="impact-row" data-rank="${i + 1}"${row.small ? ' data-small' : ''}>
      <span class="impact-name">${decisionName(row.decision)}</span>
      <span class="impact-wording">${impactWording(row)}</span>
    </li>`,
        )
        .join('')}
  </ol>`
    : `<p class="debrief-empty">${IMPACT.empty}</p>`;
  return section(
    'viktigst',
    `
  <p class="debrief-intro">${IMPACT.intro}</p>
  ${list}`,
  );
}

/**
 * The debrief page's sections in order: Resultat, Budsjettbroen, Det som betydde mest, then `after` (stage 3
 * adds story 5.5's Plan mot faktisk, story 5.6's sections 5–8 and the log download).
 */
export function debriefHtml(view: DebriefView, after = ''): string {
  return `<div class="debrief">${resultHtml(view)}${bridgeHtml(view)}${impactHtml(view)}${after}</div>`;
}
