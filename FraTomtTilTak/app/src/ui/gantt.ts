// The plan's Gantt chart (story 2.6, FR-8, UX-DR27): six main parts in R6 order, all on the critical
// path, with the target week as a labelled dashed line. Pure: an SVG string plus a "Vis som tabell"
// equivalent from the same rows, so the picture and the table cannot disagree. Rewritten from the
// v0.5 chart, which was built on the removed scenario simulation. Milestones are diamonds with their
// week in text (story 2.7). Stage 2 adds actual and late bars.
import { GANTT, MILESTONE_NAME, PART_NAME } from '../content/schedule';
import { PARTS } from '../engine/concept';
import type { Part } from '../engine/data/params';

export interface GanttView {
  /** The student's estimates in whole weeks; null where not filled in. */
  readonly durations: Readonly<Record<Part, number | null>>;
  readonly targetWeek: number;
  /** The milestones in R6 order; a null week (unedited, not computable yet) draws nothing. */
  readonly milestones: readonly { readonly part: Part; readonly week: number | null }[];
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

/** The chart's layout in SVG units; story 5.5's plan-against-actual chart uses the same. */
export const GANTT_LAYOUT = { LABEL_W, CHART_W, ROW_H, TOP, BOTTOM, WIDTH } as const;

/**
 * The time axis for weeks up to `last`: the step, the span, the x of a week, and the grid and labels for a
 * chart `height` high (story 5.5 lifted this from ganttSvgHtml).
 */
export function ganttAxis(last: number, height: number): { x: (week: number) => number; svg: string } {
  const step = AXIS_STEPS.find(st => Math.ceil(last / st) <= 12) ?? AXIS_STEPS[AXIS_STEPS.length - 1];
  const span = Math.ceil(last / step) * step;
  const x = (week: number) => LABEL_W + (week / span) * CHART_W;
  const lines: string[] = [];
  for (let w = 0; w <= span; w += step) {
    lines.push(`<line x1="${x(w)}" y1="${TOP - 4}" x2="${x(w)}" y2="${height - BOTTOM}" class="g-grid"/>`);
    lines.push(`<text x="${x(w)}" y="${TOP - 10}" class="g-axis" text-anchor="middle">${GANTT.axis(w)}</text>`);
  }
  return { x, svg: lines.join('') };
}

/** The chart as an SVG string. */
export function ganttSvgHtml(view: GanttView): string {
  const rows = ganttRows(view.durations);
  const placed = rows.filter(r => r.to !== null);
  const end = rows.at(-1)?.to ?? null;
  const marked = view.milestones.filter((m): m is { part: Part; week: number } => m.week !== null);
  const last = Math.max(view.targetWeek, ...placed.map(r => r.to as number), ...marked.map(m => m.week)) + 4;
  const height = TOP + rows.length * ROW_H + BOTTOM;
  const axis = ganttAxis(last, height);
  const x = axis.x;
  const parts: string[] = [axis.svg];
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
  if (placed.length === 0 && marked.length === 0) {
    parts.push(
      `<text x="${LABEL_W + CHART_W / 2}" y="${TOP + (rows.length * ROW_H) / 2}" class="g-empty" text-anchor="middle">${GANTT.empty}</text>`,
    );
  }
  for (const m of marked) {
    const cx = x(m.week);
    const cy = TOP + PARTS.indexOf(m.part) * ROW_H + ROW_H / 2;
    parts.push(
      `<rect x="${cx - 6}" y="${cy - 6}" width="12" height="12" transform="rotate(45 ${cx} ${cy})" class="g-milestone" data-part="${m.part}"/>`,
    );
    // Near the right edge the label goes left of the diamond, so it is not cut off.
    const left = cx > LABEL_W + CHART_W - 60;
    parts.push(
      `<text x="${left ? cx - 11 : cx + 11}" y="${cy + 4}" class="g-milestone-label" text-anchor="${left ? 'end' : 'start'}">${GANTT.milestone(m.week)}</text>`,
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

/** The table equivalent's milestone rows. */
export function ganttMilestoneRowsHtml(view: GanttView): string {
  return view.milestones
    .map(m => `<tr data-part="${m.part}"><th scope="row">${MILESTONE_NAME[m.part]}</th><td>${cell(m.week)}</td></tr>`)
    .join('');
}

/**
 * The Gantt region, mounted once per opening: the chart and a closed "Vis som tabell". Later updates
 * rewrite only `gantt-chart`, `gantt-rows` and `gantt-milestones`, so an opened table stays open.
 */
export function ganttShellHtml(view: GanttView): string {
  return `
<h2 class="gantt-title">${GANTT.title}</h2>
<div class="gantt-chart" data-region="gantt-chart">${ganttSvgHtml(view)}</div>
<p class="gantt-legend">${GANTT.allCritical}</p>
<details class="gantt-table">
  <summary>${GANTT.showTable}</summary>
  <table>
    <thead><tr>${GANTT.tableHead.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody data-region="gantt-rows">${ganttTableRowsHtml(view)}</tbody>
  </table>
  <table>
    <caption>${GANTT.milestonesCaption}</caption>
    <thead><tr>${GANTT.milestonesHead.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody data-region="gantt-milestones">${ganttMilestoneRowsHtml(view)}</tbody>
  </table>
  <p class="gantt-note">${GANTT.targetNote(view.targetWeek)}</p>
</details>`;
}
