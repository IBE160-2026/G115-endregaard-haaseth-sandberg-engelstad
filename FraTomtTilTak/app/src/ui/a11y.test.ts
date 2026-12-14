// @vitest-environment jsdom
// Story 6.4: axe-core on every surface of a click flow (NFR-5, UX-DR20, UX-DR23, UX-DR24). Serious and critical
// findings fail, as in e2e/helpers.ts. Since the pre-hand-over fixes (2026-12-11) no surface has a moderate or minor
// finding either, so any finding fails.
// Rules that need layout (`color-contrast`, `target-size`) give no answer in jsdom: contrast is checked in Node
// (styles.test.ts), and the focus ring and target sizes by hand (manual-test-plan.md, keyboard rows 11 and 12).
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';
import { change, fakeClock, mount, openStep, q, settle, slide } from '../../test/flowHarness';
import { PARTS } from '../engine/concept';
import { knownRisks } from '../engine/risks';

const SEED = 115;

/** Each surface: what shows it is open. */
const SURFACES: Record<string, { on: string }> = {
  start: { on: '[data-action="start"]' },
  oppdrag: { on: '[data-action="meetingSkip"]' },
  konsept: { on: '[data-action="conceptNext"][aria-disabled="true"]' },
  popover: { on: '#term-popover:not([hidden])' },
  tidsplan: { on: '[data-action="scheduleNext"]' },
  risiko: { on: '[data-action="riskNext"]' },
  leggFrem: { on: '[data-action="approve"]' },
  approval: { on: '[data-action="confirmApprove"]' },
  run: { on: '[data-action="skipToEvent"]' },
  eventCard: { on: '.event-card' },
  paths: { on: '[data-action="continueRun"]' },
  debrief: { on: '.debrief-section' },
  log: { on: '.dialog-log' },
  goals: { on: '.dialog-goals' },
};

/** Every surface scanned, with what axe found there. */
const found = new Map<string, { serious: string[]; other: string[] }>();

/** Scans the page once `surface` is on screen (the test fails, naming it, if it is not). */
async function scan(root: HTMLElement, surface: keyof typeof SURFACES): Promise<void> {
  await settle();
  expect(
    root.querySelector(SURFACES[surface].on),
    `${surface} is not open (open step: ${openStep(root)})`,
  ).not.toBeNull();
  const { violations } = await axe.run(document.body, {
    resultTypes: ['violations'],
    rules: { 'color-contrast': { enabled: false } },
  });
  const isSerious = (impact: string | null | undefined) => impact === 'serious' || impact === 'critical';
  const serious = violations
    .filter(v => isSerious(v.impact))
    .map(v => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map(n => n.target.join(' ')).join(', ')}`);
  const other = violations
    .filter(v => !isSerious(v.impact))
    .flatMap(v => v.nodes.map(n => `${v.id} ${n.target.join(' ')}`));
  found.set(surface, { serious, other: [...new Set(other)].sort() });
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
  document.body.innerHTML = '';
  found.clear();
});

describe('story 6.4 axe on every surface', () => {
  it('no finding of any impact on any surface (no `region` or `landmark-unique` either)', async () => {
    const clock = fakeClock();
    const root = mount({ now: () => 0, seed: () => SEED, clock, save: () => undefined }, SEED);
    await scan(root, 'start');

    q(root, '[data-action="start"]').click();
    await scan(root, 'oppdrag');
    q(root, '[data-action="meetingSkip"]').click();

    // Konsept at 8 floors: the blocked Neste, its reason and the red InfoBar.
    slide(root, 8);
    await scan(root, 'konsept');
    // A term popover, opened as the keyboard does: focus on the first term of the step. Esc closes it.
    const term = q(root, '.term[data-term]');
    term.focus();
    await scan(root, 'popover');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(q(root, '#term-popover').hidden).toBe(true);
    expect(document.activeElement, 'focus stays on the term after Esc').toBe(term);
    slide(root, 7);
    change(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
    q(root, '[data-action="conceptNext"]').click();

    // The permit estimate is at least 12 weeks (simulation rules §1.1); 8 for the rest.
    for (const part of PARTS) change(q<HTMLInputElement>(root, `#duration-${part}`), part === 'permit' ? '12' : '8');
    await scan(root, 'tidsplan');
    q(root, '[data-action="scheduleNext"]').click();

    for (const cr of knownRisks({ floors: 7, system: 'steel' }))
      change(q<HTMLInputElement>(root, `input[data-risk="${cr.risk.id}"][value="accept"]`));
    change(q<HTMLInputElement>(root, '#reserve-weeks'), '4');
    change(q<HTMLInputElement>(root, '#reserve-cost'), '3');
    await scan(root, 'risiko');
    q(root, '[data-action="riskNext"]').click();

    await scan(root, 'leggFrem');
    q(root, '[data-action="approve"]').click();
    await scan(root, 'approval');
    q(root, '[data-action="confirmApprove"]').click();

    // Stage 2: the panel, the first event card and its path comparison; then the rest of the run.
    q(root, '[data-action="startRun"]').click();
    await scan(root, 'run');
    q(root, '[data-action="skipToEvent"]').click();
    await scan(root, 'eventCard');
    change(q<HTMLInputElement>(root, 'input[data-input="eventOption"]'));
    q(root, '[data-action="confirmChoice"]').click();
    await scan(root, 'paths');
    q(root, '[data-action="continueRun"]').click();
    finish(root, clock);
    await scan(root, 'debrief');
    q(root, '[data-action="log"]').click();
    await scan(root, 'log');
    // R1 follow-up F11: the learning goals' dialog from the top bar.
    q(root, '[data-action="closeLog"]').click();
    q(root, '[data-action="goals"]').click();
    await scan(root, 'goals');

    expect([...found.keys()]).toEqual(Object.keys(SURFACES));
    const serious = [...found].flatMap(([surface, f]) => f.serious.map(s => `${surface}: ${s}`));
    expect(serious, serious.join('\n')).toEqual([]);
    const other = Object.fromEntries([...found].map(([surface, f]) => [surface, f.other]));
    const none = Object.fromEntries(Object.keys(SURFACES).map(surface => [surface, []]));
    expect(other).toEqual(none);
  }, 30_000); // The AC asks for under 10 s; the margin keeps slow machines from failing it (checked by hand).
});

/** Decides every remaining event with its first option and plays to stage 3 (no figures checked here, so no shadow). */
function finish(root: HTMLElement, clock: ReturnType<typeof fakeClock>): void {
  for (let i = 0; i < 30 && !root.querySelector('.debrief-section'); i++) {
    if (!root.querySelector('.event-card')) root.querySelector<HTMLElement>('[data-action="skipToEvent"]')?.click();
    const option = root.querySelector<HTMLInputElement>('input[data-input="eventOption"]');
    if (option) {
      change(option);
      q(root, '[data-action="confirmChoice"]').click();
      root.querySelector<HTMLElement>('[data-action="continueRun"]')?.click();
    }
    clock.tick(400);
  }
}
