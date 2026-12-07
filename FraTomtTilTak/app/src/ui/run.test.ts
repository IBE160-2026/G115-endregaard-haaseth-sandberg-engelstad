// @vitest-environment jsdom
// Story 4.6: the execution surface and playback, through the app with a fake clock (one test per I/O row;
// the command rows are in engine/run.test.ts).
import { afterEach, describe, expect, it, vi } from 'vitest';

// `allDecided` stands in for story 4.7's decisions, so the end of a run can be reached through the app.
const flags = vi.hoisted(() => ({ allDecided: false }));
vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  const decided = (state: import('../engine/playthrough').Playthrough) =>
    actual.decisionsOf(state).map(() => ({ cost: 0, idle: 0 }));
  return {
    ...actual,
    decisionsOf: vi.fn(state => (flags.allDecided ? decided(state) : actual.decisionsOf(state))),
    reduce: vi.fn((state, command) =>
      flags.allDecided && command.type === 'finishRun' && state.stage === 'run'
        ? Object.freeze({ ...state, stage: 'debrief' })
        : actual.reduce(state, command),
    ),
  };
});

import { RESERVE_USED_UP, RUN, RUN_FIGURES, reserveLeftText, STAGE_LABELS } from '../content/execution';
import { formatNokAsMnok } from '../content/format';
import { PARTS } from '../engine/concept';
import type { Part } from '../engine/data/params';
import { deriveRun } from '../engine/derive';
import { type Command, type Playthrough, reduce, start } from '../engine/playthrough';
import { knownRisks } from '../engine/risks';
import { type AppDeps, mountApp } from './app';
import { reserveUsedUp } from './surfaces/execution';

const estimatesC: Record<Part, number> = { permit: 12, ground: 10, frame: 7, envelope: 8, interior: 8, handover: 4 };

/** A fake clock: `tick()` calls the scheduled function while it runs. */
function fakeClock() {
  let fn: (() => void) | null = null;
  const clock = {
    running: false,
    every: vi.fn((_ms: number, f: () => void) => {
      fn = f;
      clock.running = true;
      return () => {
        clock.running = false;
      };
    }),
    /** One clock tick, only while the clock runs. */
    tick(n = 1) {
      for (let i = 0; i < n && clock.running; i++) fn?.();
    },
    /** Calls the last scheduled function even when stopped (a late interval). */
    late: () => fn?.(),
  };
  return clock;
}

/** The playthrough the app holds now: the last accepted reduce result. */
const current = () => vi.mocked(reduce).mock.results.at(-1)!.value as Playthrough;

const q = <T extends HTMLElement = HTMLElement>(root: HTMLElement, s: string) => root.querySelector<T>(s)!;
const figure = (root: HTMLElement, id: string) => q(root, `[data-figure="${id}"] .key-figure-value`).textContent;
const week = (root: HTMLElement) => q(root, '[data-region="run-week"]').textContent;

function change(el: HTMLInputElement, value?: string) {
  if (value !== undefined) el.value = value;
  else el.checked = true;
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Plays stage 1 with example (c)'s plan and approves it; returns the root with "Start byggingen" showing. */
function approvedC(seed: number, clock: ReturnType<typeof fakeClock>): HTMLElement {
  window.history.replaceState(null, '', `/?ramme&seed=${seed}`);
  document.body.innerHTML = '<div id="app"></div>';
  const root = q(document.body, '#app');
  const deps: AppDeps = { now: () => 0, seed: () => seed, clock };
  mountApp(root, deps);
  q(root, '[data-action="start"]').click();
  q(root, '[data-action="meetingSkip"]').click();
  const slider = q<HTMLInputElement>(root, '#floors-slider');
  slider.value = '7';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  change(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
  q(root, '[data-action="conceptNext"]').click();
  for (const part of PARTS) change(q<HTMLInputElement>(root, `#duration-${part}`), String(estimatesC[part]));
  q(root, '[data-action="scheduleNext"]').click();
  for (const cr of knownRisks({ floors: 7, system: 'steel' }))
    change(q<HTMLInputElement>(root, `input[data-risk="${cr.risk.id}"][value="accept"]`));
  change(q<HTMLInputElement>(root, '#reserve-weeks'), '4');
  change(q<HTMLInputElement>(root, '#reserve-cost'), '3');
  q(root, '[data-action="riskNext"]').click();
  q(root, '[data-action="approve"]').click();
  q(root, '[data-action="confirmApprove"]').click();
  return root;
}

function running(seed = 115) {
  const clock = fakeClock();
  const root = approvedC(seed, clock);
  q(root, '[data-action="startRun"]').click();
  return { root, clock };
}

/** Example (c)'s approved plan in the engine alone, to find a seed. */
function engineC(seed: number): Playthrough {
  const at = 0;
  const commands: Command[] = [
    { type: 'setFloors', at, floors: 7 },
    { type: 'setSystem', at, system: 'steel' },
    ...PARTS.map((part): Command => ({ type: 'setDuration', at, part, weeks: estimatesC[part] })),
    ...knownRisks({ floors: 7, system: 'steel' }).map(
      (cr): Command => ({ type: 'setResponse', at, risk: cr.risk.id, response: 'accept' }),
    ),
    { type: 'setReserveWeeks', at, weeks: 4 },
    { type: 'setReserveCost', at, cost: 3_000_000 },
    { type: 'approvePlan', at },
  ];
  return commands.reduce(reduce, start({ seed, difficulty: 'medium' }));
}

afterEach(() => {
  flags.allDecided = false;
  vi.mocked(reduce).mockClear();
});

describe('story 4.6 the execution surface', () => {
  it('"Start byggingen" opens stage 2: label, the three forecast cards, the rail at uke 0 and focus on the panel', () => {
    const { root, clock } = running();
    expect(current().stage).toBe('run');
    expect(q(root, '.project-stage').textContent).toBe(STAGE_LABELS.run);
    expect([...root.querySelectorAll('.key-figure-label')].map(l => l.textContent)).toEqual(Object.values(RUN_FIGURES));
    expect(week(root)).toBe(RUN.week(0));
    expect(root.querySelectorAll('.run-part')).toHaveLength(6);
    expect(document.activeElement).toBe(q(root, '[data-region="form"] .step-title'));
    expect(q(root, '[data-region="consequence"]').hidden).toBe(true);
    expect(clock.running).toBe(true);
  });

  it('R34 example (c) at week 0: 163,4 MNOK and uke 49 against the targets, with all the reserve left', () => {
    const { root } = running();
    expect(figure(root, 'cost')).toBe(`${formatNokAsMnok(163_354_000)} / ${formatNokAsMnok(171_000_000)}`);
    expect(figure(root, 'finish')).toBe('uke 49 / uke 67');
    expect(figure(root, 'reserve')).toBe(reserveLeftText(3_000_000, 4));
  });

  it('each tick moves one week, and the rail and the cards follow deriveRun', () => {
    const { root, clock } = running();
    clock.tick(3);
    expect(week(root)).toBe(RUN.week(3));
    expect(q(root, '[data-part="permit"] .run-part-progress').textContent).toBe(
      `${RUN.partProgress(3, 12)}, ${RUN.partState.active}`,
    );
    const f = deriveRun(current(), 3);
    expect(figure(root, 'cost')).toBe(`${formatNokAsMnok(f.visible.cost)} / ${formatNokAsMnok(171_000_000)}`);
  });

  it('the run stops at the first undecided event: the clock stops, the panel says so, and late ticks change nothing', () => {
    const { root, clock } = running();
    const first = deriveRun(current(), 0).run.events[0].week;
    clock.tick(200);
    expect(clock.running).toBe(false);
    expect(week(root)).toBe(RUN.week(first));
    expect(q(root, '[data-region="run-status"]').textContent).toBe(RUN.waiting(first));
    expect(q(root, '[data-action="togglePlay"]').getAttribute('aria-disabled')).toBe('true');
    clock.late();
    expect(week(root)).toBe(RUN.week(first));
    // The cards show the visible forecast at the stop, as deriveRun does.
    const f = deriveRun(current(), first);
    expect(figure(root, 'finish')).toBe(`uke ${f.visible.week} / uke 67`);
  });

  it('Space pauses and resumes outside fields and controls, and does nothing in the adviser field or on a button', () => {
    const { root, clock } = running();
    const press = (target: EventTarget) =>
      target.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    press(document.body);
    expect(clock.running).toBe(false);
    expect(q(root, '[data-action="togglePlay"]').textContent).toBe(RUN.resume);
    expect(q(root, '[data-region="run-status"]').textContent).toBe(RUN.paused);
    press(q(root, '#adviser-question'));
    press(q(root, '[data-action="skipToEvent"]'));
    expect(clock.running).toBe(false);
    press(q(root, '[data-region="form"] .step-title'));
    expect(clock.running).toBe(true);
    expect(q(root, '[data-action="togglePlay"]').textContent).toBe(RUN.pause);
  });

  it('"Hopp til neste hendelse" at week 0 goes straight to the first event', () => {
    const { root } = running();
    q(root, '[data-action="skipToEvent"]').click();
    expect(week(root)).toBe(RUN.week(deriveRun(current(), 0).run.events[0].week));
  });

  it('R13 a used-up reserve turns the card to warning, with one Rådgiver note that is not repeated', () => {
    let seed = 0;
    while (seed < 1000 && !reserveUsedUp(deriveRun(engineC(seed), 999))) seed++;
    expect(seed).toBeLessThan(1000);
    const { root, clock } = running(seed);
    expect(q(root, '[data-figure="reserve"]').dataset.state).toBeUndefined();
    q(root, '[data-action="skipToEvent"]').click();
    expect(q(root, '[data-figure="reserve"]').dataset.state).toBe('warning');
    expect(figure(root, 'reserve')).toContain(RESERVE_USED_UP);
    clock.late();
    q(root, '[data-action="togglePlay"]').click();
    expect(root.querySelectorAll('[data-kind="reserveUsedUp"]')).toHaveLength(1);
  });

  it('the end: with every event decided the run reaches its last week, and stage 3 shows the final figures', () => {
    flags.allDecided = true;
    const { root, clock } = running();
    q(root, '[data-action="skipToEvent"]').click();
    expect(current().stage).toBe('debrief');
    expect(clock.running).toBe(false);
    expect(q(root, '.project-stage').textContent).toBe(STAGE_LABELS.debrief);
    const f = deriveRun(current(), 999);
    expect(q(root, '[data-final="cost"]').textContent).toBe(formatNokAsMnok(f.run.cost));
    expect(q(root, '[data-final="week"]').textContent).toBe(`uke ${f.run.week}`);
  });
});
