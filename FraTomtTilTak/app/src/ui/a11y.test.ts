// @vitest-environment jsdom
// Story 6.4: axe-core on every surface of a click flow (NFR-5, UX-DR20, UX-DR23, UX-DR24). Serious and critical
// findings fail, as in e2e/helpers.ts. Moderate and minor findings are pinned per surface and element, so a new one
// fails, and so does a fixed one until it is taken off the list; each pinned one is listed with its reason in
// docs/manual-test-plan.md ("Accessibility (story 6.4)").
// Rules that need layout (`color-contrast`, `target-size`) give no answer in jsdom: contrast is checked in Node
// (styles.test.ts), and the focus ring and target sizes by hand (manual-test-plan.md, keyboard rows 11 and 12).
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';
import { change, fakeClock, mount, openStep, q, settle, slide } from '../../test/flowHarness';
import { PARTS } from '../engine/concept';
import { knownRisks } from '../engine/risks';

const SEED = 115;

/** `region`: the desktop notice sits outside the landmarks; it shows only below 1024 px, where the frame is hidden. */
const NOTICE = 'region .desktop-notice';
/** `landmark-unique`: in stage 2 the consequence card is labelled "Hendelser så langt", as is the section inside it. */
const TWICE = 'landmark-unique .consequence-card';

/** Each surface: what shows it is open, and the moderate and minor findings it has today (rule and element). */
const SURFACES: Record<string, { on: string; pinned: readonly string[] }> = {
  start: { on: '[data-action="start"]', pinned: [NOTICE] },
  oppdrag: { on: '[data-action="meetingSkip"]', pinned: [NOTICE] },
  konsept: { on: '[data-action="conceptNext"][aria-disabled="true"]', pinned: [NOTICE] },
  popover: { on: '#term-popover:not([hidden])', pinned: [NOTICE] },
  tidsplan: { on: '[data-action="scheduleNext"]', pinned: [NOTICE] },
  risiko: { on: '[data-action="riskNext"]', pinned: [NOTICE] },
  leggFrem: { on: '[data-action="approve"]', pinned: [NOTICE] },
  approval: { on: '[data-action="confirmApprove"]', pinned: [NOTICE] },
  run: { on: '[data-action="skipToEvent"]', pinned: [TWICE, NOTICE] },
  eventCard: { on: '.event-card', pinned: [TWICE, NOTICE] },
  paths: { on: '[data-action="continueRun"]', pinned: [TWICE, NOTICE] },
  debrief: { on: '.debrief-section', pinned: [NOTICE] },
  log: { on: '.dialog-log', pinned: [NOTICE] },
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
  it('no serious or critical finding anywhere, and only the pinned moderate ones', async () => {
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

    for (const part of PARTS) change(q<HTMLInputElement>(root, `#duration-${part}`), '8');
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

    expect([...found.keys()]).toEqual(Object.keys(SURFACES));
    const serious = [...found].flatMap(([surface, f]) => f.serious.map(s => `${surface}: ${s}`));
    expect(serious, serious.join('\n')).toEqual([]);
    const other = Object.fromEntries([...found].map(([surface, f]) => [surface, f.other]));
    const pinned = Object.fromEntries(Object.entries(SURFACES).map(([surface, s]) => [surface, [...s.pinned].sort()]));
    expect(other).toEqual(pinned);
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
