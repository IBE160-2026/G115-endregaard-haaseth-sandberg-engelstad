// The plan's Gantt chart (story 2.6, FR-8, UX-DR27): six main parts in R6 order, all on the critical
// path, with the target week as a labelled dashed line. Pure: an SVG string plus a "Vis som tabell"
// equivalent from the same rows, so the picture and the table cannot disagree. Rewritten from the
// v0.5 chart, which was built on the removed scenario simulation. Stage 2 adds actual and late bars.
import { GANTT, PART_NAME } from '../content/schedule';
import { PARTS } from '../engine/concept';
import type { Part } from '../engine/data/params';

export interface GanttView {
  /** The student's estimates in whole weeks; null where not filled in. */
  readonly durations: Readonly<Record<Part, number | null>>;
  readonly targetWeek: number;
}

/** A part placed on the time axis: from its start week to its end week. */
export interface GanttRow {
  readonly part: Part;
  readonly from: number | null;
  readonly to: number | null;
  readonly weeks: number | null;
}

/**
 * The rows in R6 order. Parts run one after another, so a part is placed only when it and every
 * part before it have an estimate; after the first gap the rest wait.
 */
export function ganttRows(durations: GanttView['durations']): readonly GanttRow[] {
  let at: number | null = 0;
  return PARTS.map(part => {
    const weeks = durations[part];
    if (at === null || weeks === null) {
      at = null;
      return { part, from: null, to: null, weeks };
    }
    const from: number = at;
    at = from + weeks;
    return { part, from, to: at, weeks };
  });
}

const LABEL_W = 190;
const CHART_W = 560;
const ROW_H = 40;
const TOP = 30;
const BOTTOM = 24;
/** Room right of the axis, so the last week label and the target label are not cut off. */
const RIGHT = 36;
const WIDTH = LABEL_W + CHART_W + RIGHT;

/** Week steps for the axis: the smallest that keeps it to at most 12 labels. */
const AXIS_STEPS = [10, 20, 50, 100, 200, 500, 1000];

/** The chart as an SVG string. */
export function ganttSvgHtml(view: GanttView): string {
  const rows = ganttRows(view.durations);
  const placed = rows.filter(r => r.to !== null);
  const end = rows.at(-1)?.to ?? null;
  const last = Math.max(view.targetWeek, ...placed.map(r => r.to as number)) + 4;
  const step = AXIS_STEPS.find(st => Math.ceil(last / st) <= 12) ?? AXIS_STEPS[AXIS_STEPS.length - 1];
  const span = Math.ceil(last / step) * step;
  const x = (week: number) => LABEL_W + (week / span) * CHART_W;
  const height = TOP + rows.length * ROW_H + BOTTOM;
  const parts: string[] = [];

  for (let w = 0; w <= span; w += step) {
    parts.push(`<line x1="${x(w)}" y1="${TOP - 4}" x2="${x(w)}" y2="${height - BOTTOM}" class="g-grid"/>`);
    parts.push(`<text x="${x(w)}" y="${TOP - 10}" class="g-axis" text-anchor="middle">${GANTT.axis(w)}</text>`);
  }
  rows.forEach((r, i) => {
    const y = TOP + i * ROW_H;
    if (i % 2 === 0) parts.push(`<rect x="0" y="${y}" width="${WIDTH}" height="${ROW_H}" class="g-stripe"/>`);
    parts.push(`<text x="8" y="${y + 17}" class="g-label">${PART_NAME[r.part]}</text>`);
    if (r.from === null || r.to === null) return;
    parts.push(`<text x="8" y="${y + 32}" class="g-critical-label">${GANTT.critical}</text>`);
    parts.push(
      `<rect x="${x(r.from)}" y="${y + 9}" width="${Math.max(2, x(r.to) - x(r.from))}" height="${ROW_H - 18}" rx="3" class="g-bar g-critical" data-part="${r.part}"/>`,
    );
  });
  if (placed.length === 0) {
    parts.push(
      `<text x="${LABEL_W + CHART_W / 2}" y="${TOP + (rows.length * ROW_H) / 2}" class="g-empty" text-anchor="middle">${GANTT.empty}</text>`,
    );
  }
  const tx = x(view.targetWeek);
  parts.push(`<line x1="${tx}" y1="${TOP - 4}" x2="${tx}" y2="${height - BOTTOM}" class="g-target"/>`);
  parts.push(
    `<text x="${tx}" y="${height - 6}" class="g-target-label" text-anchor="${tx > LABEL_W + CHART_W - 40 ? 'end' : 'middle'}">${GANTT.target(view.targetWeek)}</text>`,
  );

  return `<svg class="gantt" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${GANTT.name(end)}">${parts.join('')}</svg>`;
}

const cell = (v: number | null) => (v === null ? GANTT.notPlaced : String(v));

/** The table equivalent's body rows. */
export function ganttTableRowsHtml(view: GanttView): string {
  return ganttRows(view.durations)
    .map(
      r =>
        `<tr data-part="${r.part}"><th scope="row">${PART_NAME[r.part]}</th><td>${cell(r.from)}</td><td>${cell(r.to)}</td><td>${cell(r.to === null ? null : r.weeks)}</td></tr>`,
    )
    .join('');
}

/**
 * The Gantt region, mounted once per opening: the chart and a closed "Vis som tabell". Later updates
 * rewrite only `gantt-chart` and `gantt-rows`, so an opened table stays open.
 */
export function ganttShellHtml(view: GanttView): string {
  return `
<h2 class="gantt-title">${GANTT.title}</h2>
<div class="gantt-chart" data-region="gantt-chart">${ganttSvgHtml(view)}</div>
<details class="gantt-table">
  <summary>${GANTT.showTable}</summary>
  <table>
    <thead><tr>${GANTT.tableHead.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody data-region="gantt-rows">${ganttTableRowsHtml(view)}</tbody>
  </table>
  <p class="gantt-note">${GANTT.allCritical} ${GANTT.targetNote(view.targetWeek)}</p>
</details>`;
}
