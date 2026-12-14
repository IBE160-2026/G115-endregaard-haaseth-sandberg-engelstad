// @vitest-environment jsdom
// Round 2 (exp/f7-f9-debrief): Plan mot faktisk measures the parts against the plan without the time reserve,
// while Resultat and Konklusjon give the plan's week with it. The section states both weeks once, draws the
// reserve as its own bar after the last part, and says when the last part was late but within the reserve.

import { describe, expect, it } from 'vitest';
import { PARTS } from '../../engine/concept';
import type { PlanVsActual } from '../../engine/debrief/planActual';
import { debriefPlanHtml } from './debriefPlan';

/** Six parts of 9 weeks planned (plan without reserve: week 54); the last part finishes `finish`. */
function view(finish: number, reserveWeeks: number): PlanVsActual {
  const parts = PARTS.map((part, i) => {
    const plan = { start: i * 9, finish: (i + 1) * 9 };
    const actual = i === PARTS.length - 1 ? { start: plan.start, finish } : plan;
    return { part, plan, actual, lateWeeks: Math.max(0, actual.finish - plan.finish) };
  });
  return {
    parts,
    milestones: [],
    warnings: [],
    targets: { week: 67, cost: 171_000_000 },
    final: { week: finish, cost: 170_000_000 },
    plan: { week: 54 + reserveWeeks, reserveWeeks },
  };
}

function render(v: PlanVsActual): HTMLElement {
  const root = document.createElement('div');
  root.innerHTML = debriefPlanHtml(v);
  return root;
}

const text = (el: Element | null) => (el?.textContent ?? '').replace(/ /g, ' ');

describe('Plan mot faktisk with the time reserve (round 2)', () => {
  it('states the plan without and with the reserve, and the finish, once', () => {
    const root = render(view(60, 8));
    expect(text(root.querySelector('[data-plan-weeks]'))).toBe(
      'Planen uten tidsreserve: ferdig uke 54. Med tidsreserven på 8 uker: uke 62. Bygget ble ferdig uke 60.',
    );
    expect(text(root.querySelector('.plan-actual-intro'))).toContain('uten tidsreserve');
  });

  it('draws the reserve as its own bar and legend key, and the late last part is within it', () => {
    const root = render(view(60, 8));
    const reserve = root.querySelector('rect[data-reserve]');
    expect(reserve?.getAttribute('class')).toBe('g-bar g-reserve');
    expect(text(root.querySelector('.plan-actual-legend'))).toContain('Tidsreserve');
    const last = root.querySelector('tr[data-part="handover"] td:last-child');
    expect(text(last)).toBe('✗6 uker for sent, innenfor tidsreserven');
  });

  it('past the reserve, or with none, the last part is plainly late and no reserve bar is drawn', () => {
    expect(text(render(view(64, 8)).querySelector('tr[data-part="handover"] td:last-child'))).toBe('✗10 uker for sent');
    const none = render(view(60, 0));
    expect(none.querySelector('rect[data-reserve]')).toBeNull();
    expect(text(none.querySelector('.plan-actual-legend'))).not.toContain('Tidsreserve');
    expect(text(none.querySelector('[data-plan-weeks]'))).toBe(
      'Planen din: ferdig uke 54, uten tidsreserve. Bygget ble ferdig uke 60.',
    );
  });
});
