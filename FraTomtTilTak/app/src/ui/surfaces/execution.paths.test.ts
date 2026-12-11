// @vitest-environment jsdom
// Playtest 2026-12-11 (seed 115, permit 12 and the rest 1–2 weeks): the path comparison is honest about
// what Din vei counts with, gives no green "På mål" to a week that rests on an unrealistic schedule, and
// shows the long AI-veien note once per run.
import { describe, expect, it } from 'vitest';
import { AI_OWN_PLAN, AI_OWN_PLAN_SHORT, PATHS } from '../../content/execution';
import { BAND_NAME } from '../../content/frame';
import { fixed } from '../../engine/data/params';
import type { PathsFigures } from '../../engine/derive';
import { targets } from '../../engine/targets';
import { pathsHtml } from './execution';

const paths = (over: Partial<PathsFigures> = {}): PathsFigures => ({
  student: { cost: 157_500_000, week: 28, costBand: 'on', weekBand: 'on' },
  ai: { cost: 168_200_000, week: 58, costBand: 'on', weekBand: 'on' },
  recommended: 'delay',
  targets: targets(),
  remaining: { estimate: 6, reference: 36 },
  optimistic: true,
  first: true,
  ...over,
});

function render(p: PathsFigures): HTMLElement {
  const box = document.createElement('div');
  box.innerHTML = pathsHtml(p, 'delay');
  return box;
}

const text = (box: HTMLElement, selector: string) => box.querySelector(selector)?.textContent ?? null;

describe('pathsHtml after the playtest (2026-12-11)', () => {
  it('says what Din vei counts the unstarted parts with, in weeks both ways', () => {
    const box = render(paths());
    expect(text(box, '[data-region="paths-remaining"]')).toBe(
      'Din vei regner delene som ikke er startet, med anslagene dine: 6 uker. Referansen for de samme delene er 36 uker, og AI-veien regner med referansen.',
    );
    expect(
      render(paths({ remaining: null, optimistic: false })).querySelector('[data-region="paths-remaining"]'),
    ).toBeNull();
  });

  it('an optimistic Din vei gets a neutral "Under referansen" for the week, not a green "På mål"; cost keeps its band', () => {
    const box = render(paths());
    const week = box.querySelector('[data-path="mine"] [data-cell="week"] .badge')!;
    expect(week.textContent).toBe(PATHS.belowReference);
    expect(week.className).toBe('badge badge-neutral');
    expect(text(box, '[data-path="mine"] [data-cell="cost"] .badge')).toBe(BAND_NAME.on);
    expect(text(box, '[data-path="ai"] [data-cell="week"] .badge')).toBe(BAND_NAME.on);
    // A week already over the target keeps its band: it is informative even on low estimates.
    const late = render(paths({ student: { cost: 157_500_000, week: 75, costBand: 'on', weekBand: 'clearly' } }));
    expect(text(late, '[data-path="mine"] [data-cell="week"] .badge')).toBe(BAND_NAME.clearly);
    // Not optimistic: the green band as before.
    expect(text(render(paths({ optimistic: false })), '[data-path="mine"] [data-cell="week"] .badge')).toBe(
      BAND_NAME.on,
    );
  });

  it('the full AI-veien note the first time in a run, the short one after; floors and system from the parameters', () => {
    expect(text(render(paths()), '[data-path="ai"] .path-note')).toBe(AI_OWN_PLAN);
    expect(text(render(paths({ first: false })), '[data-path="ai"] .path-note')).toBe(AI_OWN_PLAN_SHORT);
    const { floors } = fixed.referenceConcept.value;
    expect(AI_OWN_PLAN).toBe(
      `AI-en bygger referanseplanen (${floors} etasjer i stål) på samme tomt og samme trekning som deg, og velger det beste ved hver hendelse. Den kan møte andre hendelser enn deg.`,
    );
    for (const note of [AI_OWN_PLAN, AI_OWN_PLAN_SHORT]) expect(note).toContain('samme tomt og samme trekning');
    expect(AI_OWN_PLAN.split(/\s+/).length).toBeLessThan(35);
  });
});
