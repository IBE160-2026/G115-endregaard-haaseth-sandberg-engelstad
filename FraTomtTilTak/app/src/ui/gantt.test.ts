// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { GANTT, MILESTONE_NAME, PART_NAME } from '../content/schedule';
import type { Part } from '../engine/data/params';
import {
  type GanttView,
  ganttMilestoneRowsHtml,
  ganttRows,
  ganttShellHtml,
  ganttSvgHtml,
  ganttTableRowsHtml,
} from './gantt';

const none: Record<Part, number | null> = {
  permit: null,
  ground: null,
  frame: null,
  envelope: null,
  interior: null,
  handover: null,
};
const all: Record<Part, number | null> = { permit: 12, ground: 13, frame: 8, envelope: 10, interior: 10, handover: 5 };

describe('ganttRows', () => {
  it('places every part after the one before: the running sums of the estimates', () => {
    expect(ganttRows(all).map(r => [r.part, r.from, r.to])).toEqual([
      ['permit', 0, 12],
      ['ground', 12, 25],
      ['frame', 25, 33],
      ['envelope', 33, 43],
      ['interior', 43, 53],
      ['handover', 53, 58],
    ]);
  });

  it('stops at the first gap: later parts wait even when filled', () => {
    const rows = ganttRows({ ...none, permit: 12, ground: 13, envelope: 10 });
    expect(rows.map(r => r.to)).toEqual([12, 25, null, null, null, null]);
    expect(rows[3].weeks).toBe(10);
  });
});

describe('ganttSvgHtml', () => {
  const bars = (svg: string) =>
    [...svg.matchAll(/<rect [^>]*class="g-bar g-critical" data-part="(\w+)"/g)].map(m => m[1]);

  it('empty: six labelled rows, the empty text, the target line, no bars', () => {
    const svg = ganttSvgHtml({ durations: none, targetWeek: 67, milestones: [] });
    for (const name of Object.values(PART_NAME)) expect(svg).toContain(`>${name}</text>`);
    expect(svg).toContain(GANTT.empty);
    expect(svg).toContain('class="g-target"');
    expect(svg).toContain(`>${GANTT.target(67)}</text>`);
    expect(bars(svg)).toEqual([]);
    expect(svg).toContain(`aria-label="${GANTT.name(null)}"`);
    expect(svg).toContain('role="img"');
  });

  it('all six: six critical bars, each row says kritisk linje, no empty text, named with the finish week', () => {
    const svg = ganttSvgHtml({ durations: all, targetWeek: 67, milestones: [] });
    expect(bars(svg)).toEqual(['permit', 'ground', 'frame', 'envelope', 'interior', 'handover']);
    expect(svg.split(`>${GANTT.critical}</text>`)).toHaveLength(7);
    expect(svg).not.toContain(GANTT.empty);
    expect(svg).toContain(`aria-label="${GANTT.name(58)}"`);
  });

  it('a plan past the target widens the axis so the last bar fits', () => {
    const svg = ganttSvgHtml({ durations: { ...all, frame: 60 }, targetWeek: 67, milestones: [] });
    expect(svg).toContain(`>${GANTT.axis(120)}</text>`);
  });
});

describe('table equivalent', () => {
  it('rows from the same placement, dashes where not placed', () => {
    const html = ganttTableRowsHtml({ durations: { ...none, permit: 12 }, targetWeek: 67, milestones: [] });
    expect(html).toContain(
      '<tr data-part="permit"><th scope="row">Prosjektering og tillatelse</th><td>0</td><td>12</td><td>12</td></tr>',
    );
    expect(html).toContain(
      '<tr data-part="ground"><th scope="row">Grunnarbeid</th><td>–</td><td>–</td><td>–</td></tr>',
    );
  });

  it('the shell holds a closed details with the table, and the regions the app updates', () => {
    const html = ganttShellHtml({ durations: none, targetWeek: 67, milestones: [] });
    expect(html).toContain(`<summary>${GANTT.showTable}</summary>`);
    expect(html).not.toContain('<details class="gantt-table" open');
    expect(html).toContain('data-region="gantt-chart"');
    expect(html).toContain('data-region="gantt-rows"');
    expect(html).toContain(GANTT.targetNote(67));
  });
});

describe('ganttSvgHtml at the edges (review)', () => {
  const svg = (durations: Record<Part, number | null>, targetWeek = 67) => {
    const host = document.createElement('div');
    host.innerHTML = ganttSvgHtml({ durations, targetWeek, milestones: [] });
    return host.querySelector('svg') as SVGSVGElement;
  };

  it('keeps the axis to at most 12 labels for a very long plan', () => {
    const el = svg({ permit: 999, ground: 999, frame: 999, envelope: 999, interior: 999, handover: 999 });
    expect(el.querySelectorAll('.g-axis').length).toBeLessThanOrEqual(13);
    expect(Number(el.querySelector('rect.g-bar')?.getAttribute('width'))).toBeGreaterThanOrEqual(2);
  });

  it('leaves room right of the axis for the last label', () => {
    const el = svg(all);
    const width = Number(el.getAttribute('viewBox')?.split(' ')[2]);
    const lastX = Math.max(...[...el.querySelectorAll('.g-axis')].map(t => Number(t.getAttribute('x'))));
    expect(width).toBeGreaterThan(lastX);
  });

  it('anchors the target label at its end near the right edge', () => {
    const el = svg({ ...none, permit: 1 }, 96);
    expect(el.querySelector('.g-target-label')?.getAttribute('text-anchor')).toBe('end');
  });
});

describe('ganttTableRowsHtml after a gap (review)', () => {
  it('shows no weeks for a filled part that is not placed yet, as the chart', () => {
    const body = document.createElement('tbody');
    body.innerHTML = ganttTableRowsHtml({
      durations: { ...none, permit: 12, envelope: 10 },
      targetWeek: 67,
      milestones: [],
    });
    const cells = [...body.querySelectorAll('tr[data-part="envelope"] td')].map(td => td.textContent);
    expect(cells).toEqual([GANTT.notPlaced, GANTT.notPlaced, GANTT.notPlaced]);
  });
});

describe('milestones on the Gantt (story 2.7)', () => {
  const view = (milestones: GanttView['milestones']) => ({ durations: all, targetWeek: 67, milestones });
  const svgOf = (milestones: GanttView['milestones']) => {
    const host = document.createElement('div');
    host.innerHTML = ganttSvgHtml(view(milestones));
    return host.querySelector('svg') as SVGSVGElement;
  };

  it('draws a diamond with its week in text on the part row', () => {
    const el = svgOf([
      { part: 'frame', week: 33 },
      { part: 'envelope', week: 43 },
    ]);
    const diamonds = [...el.querySelectorAll('.g-milestone')];
    expect(diamonds.map(d => d.getAttribute('data-part'))).toEqual(['frame', 'envelope']);
    expect(diamonds[0].getAttribute('transform')).toContain('rotate(45');
    expect([...el.querySelectorAll('.g-milestone-label')].map(t => t.textContent)).toEqual([
      GANTT.milestone(33),
      GANTT.milestone(43),
    ]);
  });

  it('an edited week on an empty chart replaces the empty text', () => {
    const host = document.createElement('div');
    host.innerHTML = ganttSvgHtml({ durations: none, targetWeek: 67, milestones: [{ part: 'frame', week: 30 }] });
    expect(host.querySelector('.g-empty')).toBeNull();
    expect(host.querySelectorAll('.g-milestone')).toHaveLength(1);
  });

  it('puts the label left of a diamond near the right edge', () => {
    const el = svgOf([{ part: 'handover', week: 96 }]);
    expect(el.querySelector('.g-milestone-label')?.getAttribute('text-anchor')).toBe('end');
  });

  it('draws nothing for a milestone without a week', () => {
    expect(svgOf([{ part: 'frame', week: null }]).querySelectorAll('.g-milestone')).toHaveLength(0);
  });

  it('widens the axis for a milestone past the target', () => {
    const el = svgOf([{ part: 'handover', week: 140 }]);
    const labels = [...el.querySelectorAll('.g-axis')].map(t => t.textContent);
    expect(labels).toContain(GANTT.axis(140));
  });

  it('lists the milestones with name and week in the table, a dash without a week', () => {
    const body = document.createElement('tbody');
    body.innerHTML = ganttMilestoneRowsHtml(
      view([
        { part: 'frame', week: 33 },
        { part: 'envelope', week: null },
      ]),
    );
    expect([...body.querySelectorAll('tr')].map(tr => [...tr.children].map(c => c.textContent))).toEqual([
      [MILESTONE_NAME.frame, '33'],
      [MILESTONE_NAME.envelope, GANTT.notPlaced],
    ]);
  });
});
