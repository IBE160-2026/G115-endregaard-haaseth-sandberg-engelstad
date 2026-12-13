// The debrief's Plan mot faktisk (story 5.5, FR-15, FR-23, FR-32, UX-DR27): the plan as an outline bar and
// the run as a solid bar per part, the milestones, a "Vis som tabell" equivalent from the same data, and
// the warnings open at approval beside what happened. Markup follows story 5.4's debrief sections, so the
// debrief page can place it as section 4.

import { PLAN_ACTUAL, pastWarningText } from '../../content/debriefPlan';
import { MILESTONES_RUN } from '../../content/execution';
import { GANTT, MILESTONE_NAME, PART_NAME } from '../../content/schedule';
import type { PartPlanActual, PlanVsActual } from '../../engine/debrief/planActual';
import { GANTT_LAYOUT, ganttAxis } from '../gantt';
import { bandIcon } from './debrief';

const ID = 'debrief-plan';
const { LABEL_W, CHART_W, ROW_H, TOP, BOTTOM, WIDTH } = GANTT_LAYOUT;

/** A part's status; the last part, late but finished within the time reserve, says so (round 2, exp). */
function status(p: PartPlanActual, view: PlanVsActual): string {
  if (p.lateWeeks === 0) return PLAN_ACTUAL.onTime;
  const last = p === view.parts[view.parts.length - 1];
  return last && view.plan.reserveWeeks > 0 && p.actual.finish <= view.plan.week
    ? PLAN_ACTUAL.withinReserve(p.lateWeeks)
    : PLAN_ACTUAL.late(p.lateWeeks);
}

/** F10: late or missed reads red with a cross, on time or reached green with a tick; the words say the same. */
const tone = (bad: boolean) => (bad ? 'clearly' : 'on');
const missed = (m: PlanVsActual['milestones'][number]) => m.state !== 'reached';

/** Plan (outline) and actual (solid, late in its own class) per part; target line; milestone diamonds. */
export function planActualSvgHtml(view: PlanVsActual): string {
  const last = Math.max(view.targets.week, view.final.week, view.plan.week, ...view.parts.map(p => p.plan.finish)) + 4;
  const height = TOP + view.parts.length * ROW_H + BOTTOM;
  const { x, svg } = ganttAxis(last, height);
  const out: string[] = [svg];
  view.parts.forEach((p, i) => {
    const y = TOP + i * ROW_H;
    if (i % 2 === 0) out.push(`<rect x="0" y="${y}" width="${WIDTH}" height="${ROW_H}" class="g-stripe"/>`);
    out.push(`<text x="8" y="${y + 17}" class="g-label">${PART_NAME[p.part]}</text>`);
    out.push(
      `<text x="8" y="${y + 32}" class="g-critical-label g-status-${p.lateWeeks > 0 ? 'late' : 'ok'}">${status(p, view)}</text>`,
    );
    const bar = (from: number, to: number, top: number, cls: string) =>
      `<rect x="${x(from)}" y="${y + top}" width="${Math.max(2, x(to) - x(from))}" height="10" rx="2" class="${cls}" data-part="${p.part}"/>`;
    out.push(bar(p.plan.start, p.plan.finish, 8, 'g-bar g-plan'));
    // The time reserve as its own dashed bar after the last part's plan, up to the plan's week incl. reserve.
    if (i === view.parts.length - 1 && view.plan.reserveWeeks > 0)
      out.push(bar(p.plan.finish, view.plan.week, 8, 'g-bar g-reserve').replace('<rect ', '<rect data-reserve '));
    out.push(bar(p.actual.start, p.actual.finish, 22, `g-bar g-actual${p.lateWeeks > 0 ? ' g-late' : ''}`));
  });
  for (const m of view.milestones) {
    const cx = x(m.week);
    const cy = TOP + view.parts.findIndex(p => p.part === m.part) * ROW_H + ROW_H / 2;
    out.push(
      `<rect x="${cx - 6}" y="${cy - 6}" width="12" height="12" transform="rotate(45 ${cx} ${cy})" class="g-milestone g-milestone-${m.state}" data-part="${m.part}"/>`,
    );
  }
  const tx = x(view.targets.week);
  out.push(`<line x1="${tx}" y1="${TOP - 4}" x2="${tx}" y2="${height - BOTTOM}" class="g-target"/>`);
  out.push(
    `<text x="${tx}" y="${height - 6}" class="g-target-label" text-anchor="${tx > LABEL_W + CHART_W - 40 ? 'end' : 'middle'}">${GANTT.target(view.targets.week)}</text>`,
  );
  return `<svg class="gantt plan-actual" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${PLAN_ACTUAL.chartName(view.final.week, view.targets.week)}">${out.join('')}</svg>`;
}

function tableHtml(view: PlanVsActual): string {
  const head = (cols: readonly string[]) =>
    `<thead><tr>${cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead>`;
  const rows = view.parts
    .map(
      p =>
        `<tr data-part="${p.part}"${p.lateWeeks > 0 ? ' data-late' : ''} data-tone="${tone(p.lateWeeks > 0)}"><th scope="row">${PART_NAME[p.part]}</th><td>${PLAN_ACTUAL.span(p.plan.start, p.plan.finish)}</td><td>${PLAN_ACTUAL.span(p.actual.start, p.actual.finish)}</td><td>${bandIcon(tone(p.lateWeeks > 0))}${status(p, view)}</td></tr>`,
    )
    .join('');
  const milestones = view.milestones
    .map(
      m =>
        `<tr data-part="${m.part}" data-tone="${tone(missed(m))}"><th scope="row">${MILESTONE_NAME[m.part]}</th><td>${m.week}</td><td>${m.finish}</td><td>${bandIcon(tone(missed(m)))}${MILESTONES_RUN.state[m.state]}</td></tr>`,
    )
    .join('');
  return `
  <details class="gantt-table plan-actual-table">
    <summary>${PLAN_ACTUAL.showTable}</summary>
    <table>${head(PLAN_ACTUAL.tableHead)}<tbody>${rows}</tbody></table>
    <table><caption>${PLAN_ACTUAL.milestonesTitle}</caption>${head(PLAN_ACTUAL.milestonesHead)}<tbody>${milestones}</tbody></table>
  </details>`;
}

function milestonesHtml(view: PlanVsActual): string {
  const items = view.milestones
    .map(
      m =>
        `<li class="plan-actual-milestone" data-part="${m.part}" data-state="${m.state}" data-tone="${tone(missed(m))}">${bandIcon(tone(missed(m)))}${PLAN_ACTUAL.milestoneLine(MILESTONE_NAME[m.part], m.week, m.finish)} · <span class="badge ${m.state === 'reached' ? 'badge-ok' : 'badge-bad'}">${MILESTONES_RUN.state[m.state]}</span></li>`,
    )
    .join('');
  return `<h3 class="plan-actual-subtitle">${PLAN_ACTUAL.milestonesTitle}</h3><ul class="plan-actual-milestones">${items}</ul>`;
}

function warningsHtml(view: PlanVsActual): string {
  const body = view.warnings.length
    ? `<ul class="plan-actual-warnings">${view.warnings
        .map(
          w => `<li data-warning="${w.key}"${'right' in w && !w.right ? ' data-wrong' : ''}>${pastWarningText(w)}</li>`,
        )
        .join('')}</ul>`
    : `<p class="plan-actual-none">${PLAN_ACTUAL.noWarnings}</p>`;
  return `<h3 class="plan-actual-subtitle">${PLAN_ACTUAL.warningsTitle}</h3>${body}`;
}

/** The plan's finish without the time reserve: the last part's planned finish. */
const planWithoutReserve = (view: PlanVsActual) => view.parts[view.parts.length - 1]?.plan.finish ?? 0;

/** The section (story 5.5), in story 5.4's debrief section markup. */
export function debriefPlanHtml(view: PlanVsActual): string {
  return `
<section class="card debrief-section" id="${ID}" aria-labelledby="${ID}-title" data-section="plan">
  <h2 class="debrief-title" id="${ID}-title">${PLAN_ACTUAL.title}</h2>
  <p class="plan-actual-intro">${PLAN_ACTUAL.intro}</p>
  <p class="plan-actual-weeks" data-plan-weeks>${PLAN_ACTUAL.weeks(planWithoutReserve(view), view.plan.reserveWeeks, view.plan.week, view.final.week)}</p>
  <div class="gantt-chart">${planActualSvgHtml(view)}</div>
  <p class="plan-actual-legend"><span class="key key-plan"></span>${PLAN_ACTUAL.legendPlan} <span class="key key-actual"></span>${PLAN_ACTUAL.legendActual} <span class="key key-late"></span>${PLAN_ACTUAL.legendLate}${view.plan.reserveWeeks > 0 ? ` <span class="key key-reserve"></span>${PLAN_ACTUAL.legendReserve}` : ''}</p>
  ${tableHtml(view)}
  ${milestonesHtml(view)}
  ${warningsHtml(view)}
</section>`;
}
