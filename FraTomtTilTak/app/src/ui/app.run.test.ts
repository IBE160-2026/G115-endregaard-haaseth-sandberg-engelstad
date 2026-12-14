// @vitest-environment jsdom
// Stage 2, gjennomføring (stories 4.6, 4.7): the execution surface, playback and the event card, through the app with a fake
// clock (one test per I/O row; the command rows are in engine/run.test.ts).
import { afterEach, describe, expect, it, vi } from 'vitest';

// reduce is wrapped (not replaced), so the tests can read the playthrough the app holds.
// createStore is wrapped too, so a test can read the hire stepper's value in the UI state.
vi.mock('./store', async importOriginal => {
  const actual = await importOriginal<typeof import('./store')>();
  return { ...actual, createStore: vi.fn(actual.createStore) };
});

vi.mock('../engine/playthrough', async importOriginal => {
  const actual = await importOriginal<typeof import('../engine/playthrough')>();
  return { ...actual, reduce: vi.fn(actual.reduce) };
});

import {
  EVENTS_SO_FAR,
  MILESTONES_RUN,
  PATHS,
  RESERVE_USED_UP,
  RUN,
  RUN_FIGURES,
  reserveLeftText,
  STAGE_LABELS,
} from '../content/execution';
import { CALL_OUT, callOutText } from '../content/callOut';
import { CARD, consequenceText, EVENT_DETAIL, eventText, OPTION_NAME } from '../content/events';
import { formatNokAsMnok, formatWeek } from '../content/format';
import { PLAN_ACTUAL } from '../content/debriefPlan';
import { progressSentence } from '../content/scene';
import { MILESTONE_NAME } from '../content/schedule';
import { BAND_NAME, withTarget } from '../content/frame';
import { PARTS } from '../engine/concept';
import { type Part, params } from '../engine/data/params';
import { deriveCard, derivePaths, deriveRun, type PathFigures } from '../engine/derive';
import { eventOptions, forecastOptions, maxHire, type Option, type OptionId } from '../engine/options';
import { aiOwnAt } from '../engine/adviser/ownPlan';
import { type Command, type Playthrough, pendingEvent, reduce, start } from '../engine/playthrough';
import { knownRisks } from '../engine/risks';
import { type AppDeps, CALL_OUT_MS, mountApp } from './app';
import { createStore } from './store';
import { buildProgress } from './scene/sceneState';
import { chipsFor } from '../content/prepared';
import { eventsSoFar, reserveUsedUp } from './surfaces/execution';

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

/**
 * Plays stage 1 with example (c)'s plan and approves it; returns the root with "Start byggingen" showing.
 * `frameWeek` types a week for Råbygg ferdig (story 4.9).
 */
function approvedC(
  seed: number,
  clock: ReturnType<typeof fakeClock>,
  frameWeek?: number,
  extra: Partial<AppDeps> = {},
): HTMLElement {
  window.history.replaceState(null, '', `/?ramme&seed=${seed}`);
  document.body.innerHTML = '<div id="app"></div>';
  const root = q(document.body, '#app');
  const deps: AppDeps = { now: () => 0, seed: () => seed, clock, ...extra };
  mountApp(root, deps);
  q(root, '[data-action="start"]').click();
  q(root, '[data-action="meetingSkip"]').click();
  const slider = q<HTMLInputElement>(root, '#floors-slider');
  slider.value = '7';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  change(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
  q(root, '[data-action="conceptNext"]').click();
  for (const part of PARTS) change(q<HTMLInputElement>(root, `#duration-${part}`), String(estimatesC[part]));
  if (frameWeek !== undefined)
    change(q<HTMLInputElement>(root, 'input[data-input="milestoneWeek"][data-part="frame"]'), String(frameWeek));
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

function running(seed = 115, frameWeek?: number, extra: Partial<AppDeps> = {}) {
  const clock = fakeClock();
  const root = approvedC(seed, clock, frameWeek, extra);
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

/** Selects an option on the open card. */
function choose(root: HTMLElement, id: string) {
  change(q<HTMLInputElement>(root, `input[data-input="eventOption"][value="${id}"]`));
}

/** Chooses `id`, presses "Bekreft valg", and skips to the next stop unless the next event is already waiting. */
function decide(root: HTMLElement, id: string) {
  choose(root, id);
  q(root, '[data-action="confirmChoice"]').click();
  // Story 4.8: the path comparison shows after each commit.
  root.querySelector<HTMLElement>('[data-action="continueRun"]')?.click();
}

/** Skips to the next stop, unless a card is already open there. */
function advance(root: HTMLElement) {
  if (!root.querySelector('.event-card')) root.querySelector<HTMLElement>('[data-action="skipToEvent"]')?.click();
}

/** The options of the event the app waits at, at h. */
function optionsNow(h?: number): Option[] {
  const state = current();
  const p = pendingEvent(state)!;
  const plan = state.approved!;
  return eventOptions(p.event, { concept: plan.concept, choices: plan.choices, W: p.W, mode: p.mode, h });
}

/** The first seed (from 0) whose engine playthrough, deciding by `pick`, reaches an event that `want` accepts. */
function findSeed(want: (state: Playthrough) => boolean, pick: (state: Playthrough) => string): number {
  for (let seed = 0; seed < 1000; seed++) {
    let state = reduce(engineC(seed), { type: 'startRun', at: 0 });
    while (pendingEvent(state)) {
      if (want(state)) return seed;
      state = reduce(state, {
        type: 'decideEvent',
        at: 0,
        index: pendingEvent(state)!.index,
        option: pick(state) as Option['id'],
      });
    }
  }
  throw new Error('no seed found');
}

afterEach(() => {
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
    // Stage 2 polish: the consequence card's place holds "Hendelser så langt".
    expect(q(root, '[data-region="consequence"]').hidden).toBe(false);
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

  it('the run stops at the first undecided event: the clock stops, the card opens, and late ticks change nothing', () => {
    const { root, clock } = running();
    const first = deriveRun(current(), 0).run.events[0].week;
    clock.tick(200);
    expect(clock.running).toBe(false);
    expect(week(root)).toBe(RUN.week(first));
    expect(root.querySelector('.event-card')).not.toBeNull();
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

  it('R1 F2: Space pauses with focus on a dotted term, which Space does nothing to, and a held Space toggles once', () => {
    const { root, clock } = running();
    const press = (target: EventTarget, repeat = false) =>
      target.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat, bubbles: true, cancelable: true }));
    // A student who Tabs to or clicks "MNOK" or "Reserve" in the top bar while the run plays.
    const term = q(root, '[data-region="top-bar"] .term');
    expect(term.tabIndex).toBe(0);
    term.focus();
    expect(press(term)).toBe(false);
    expect(clock.running).toBe(false);
    expect(q(root, '[data-action="togglePlay"]').textContent).toBe(RUN.resume);
    // The student keeps their place: the pause does not replace the focused mark.
    expect(document.activeElement).toBe(term);
    // Auto-repeat while the key is held: no scroll, and the run stays as the first press left it.
    expect(press(term, true)).toBe(false);
    expect(press(term, true)).toBe(false);
    expect(clock.running).toBe(false);
    press(term);
    expect(clock.running).toBe(true);
    // Inside the decision log the frame is inert: Space on anything there leaves the run alone. The open log
    // holds the clock, but the run is still playing: closing it goes on.
    q(root, '[data-action="log"]').click();
    const layer = q(root, '[data-region="dialog"]');
    expect(layer.hidden).toBe(false);
    press(layer.querySelector('.term') ?? layer.querySelector('h2') ?? layer);
    expect(clock.running).toBe(false);
    expect(q(root, '[data-action="togglePlay"]').textContent).toBe(RUN.pause);
    q(layer, '[data-action="closeLog"]').click();
    expect(clock.running).toBe(true);
  });

  it.each([
    ['log', 'closeLog'],
    ['goals', 'closeGoals'],
  ])(
    'deferred work: the %s dialog holds the clock, no week passes behind it, and closing it plays on',
    (open, close) => {
      const { root, clock } = running();
      clock.tick(2);
      expect(week(root)).toBe(RUN.week(2));
      q(root, `[data-action="${open}"]`).click();
      expect(clock.running).toBe(false);
      clock.tick(5);
      expect(week(root)).toBe(RUN.week(2));
      // The label is the run's, not the dialog's: still Pause.
      expect(q(root, '[data-action="togglePlay"]').textContent).toBe(RUN.pause);
      q(root, `[data-region="dialog"] [data-action="${close}"]`).click();
      expect(clock.running).toBe(true);
      clock.tick(1);
      expect(week(root)).toBe(RUN.week(3));
    },
  );

  it('deferred work: a dialog opened while paused does not start the clock when it closes', () => {
    const { root, clock } = running();
    q(root, '[data-action="togglePlay"]').click();
    expect(clock.running).toBe(false);
    q(root, '[data-action="log"]').click();
    q(root, '[data-region="dialog"] [data-action="closeLog"]').click();
    expect(clock.running).toBe(false);
    expect(q(root, '[data-action="togglePlay"]').textContent).toBe(RUN.resume);
  });

  it('review: Space with a dialog shown and focus on the body leaves Pause/Fortsett alone', () => {
    const { root, clock } = running();
    q(root, '[data-action="log"]').click();
    // A click on the dialog's text leaves focus on the body.
    (document.activeElement as HTMLElement | null)?.blur();
    expect(document.activeElement).toBe(document.body);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(q(root, '[data-action="togglePlay"]').textContent).toBe(RUN.pause);
    q(root, '[data-region="dialog"] [data-action="closeLog"]').click();
    expect(clock.running).toBe(true);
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
    choose(root, q<HTMLInputElement>(root, 'input[data-input="eventOption"]').value);
    expect(root.querySelectorAll('[data-kind="reserveUsedUp"]')).toHaveLength(1);
  });
});

describe('story 4.7 the event card', () => {
  const firstOption = (state: Playthrough) => {
    const p = pendingEvent(state)!;
    const plan = state.approved!;
    return eventOptions(p.event, { concept: plan.concept, choices: plan.choices, W: p.W, mode: p.mode })[0].id;
  };
  const isE1 = (state: Playthrough) => pendingEvent(state)?.event.id === 'E1' && pendingEvent(state)?.mode === null;

  it('a stop opens the card: focus on the title, one row per option, one "Rådgiver anbefaler" tag and its Forslag', () => {
    const seed = findSeed(isE1, firstOption);
    const { root } = running(seed);
    q(root, '[data-action="skipToEvent"]').click();
    while (!isE1(current())) {
      decide(root, firstOption(current()));
      advance(root);
    }
    const title = q(root, '.event-card .event-title');
    expect(document.activeElement).toBe(title);
    expect([...root.querySelectorAll<HTMLElement>('.option-row')].map(r => r.dataset.option)).toEqual([
      'delay',
      'overtime',
      'hire',
    ]);
    expect(root.querySelectorAll('.option-row .badge-neutral')).toHaveLength(1);
    expect(q(root, '.option-row .badge-neutral').textContent).toBe(CARD.recommended);
    expect(root.querySelectorAll('[data-kind="recommendation"]').length).toBeGreaterThan(0);
    expect(q(root, '[data-action="confirmChoice"]').getAttribute('aria-disabled')).toBe('true');
  });

  it('R34 each row\'s "senere" is the visible forecast from forecastOptions', () => {
    const { root } = running();
    q(root, '[data-action="skipToEvent"]').click();
    const state = current();
    const p = pendingEvent(state)!;
    const forecasts = forecastOptions(state.approved!, state.draws, p.decisions, p.index, optionsNow(), p.week);
    for (const f of forecasts) {
      expect(q(root, `[data-option="${f.option.id}"] [data-cell="later"]`).textContent).toBe(
        CARD.laterValue(f.visible.week, f.visible.cost),
      );
    }
  });

  it('F5 and F8: the card shows what the event means and, under each option, what it leads to', () => {
    const seed = findSeed(isE1, firstOption);
    const { root } = running(seed);
    q(root, '[data-action="skipToEvent"]').click();
    while (!isE1(current())) {
      decide(root, firstOption(current()));
      advance(root);
    }
    const card = deriveCard(current(), 12)!;
    expect(q(root, '.event-card .event-detail').textContent).toBe(EVENT_DETAIL[card.pending.event.id]);
    for (const row of card.rows)
      expect(q(root, `[data-option="${row.option.id}"] [data-cell="consequence"]`).textContent).toBe(
        consequenceText(row),
      );
    // The hire row's line follows the stepper, in place.
    q(root, '[data-action="hireStep"][data-step="1"]').click();
    const hire = deriveCard(current(), maxHire())!.rows.find(r => r.option.id === 'hire')!;
    expect(q(root, '[data-option="hire"] [data-cell="consequence"]').textContent).toBe(consequenceText(hire));
    // Rådgiver's chip answers about the event on the card, without a key.
    const chip = [...root.querySelectorAll<HTMLElement>('.adviser-chip')].find(
      c => c.textContent === 'Hva har skjedd, og hva fører valgene til?',
    )!;
    chip.click();
    const svar = [...root.querySelectorAll('.adviser-message')].at(-1)?.textContent ?? '';
    expect(svar).toContain(EVENT_DETAIL.E1);
    expect(svar).toContain(consequenceText(hire));
  });

  it('R32 the stepper moves in steps of 4; at 16 plus is disabled with the note and one capacity message', () => {
    const seed = findSeed(isE1, firstOption);
    const { root } = running(seed);
    q(root, '[data-action="skipToEvent"]').click();
    while (!isE1(current())) {
      decide(root, firstOption(current()));
      advance(root);
    }
    const plus = q(root, '[data-action="hireStep"][data-step="1"]');
    const minus = q(root, '[data-action="hireStep"][data-step="-1"]');
    const before = q(root, '[data-option="hire"] [data-cell="now"]').textContent;
    plus.click();
    expect(q(root, '[data-region="hire-value"]').textContent).toBe(String(maxHire()));
    expect(plus.getAttribute('aria-disabled')).toBe('true');
    expect(q(root, '[data-region="hire-note"]').hidden).toBe(false);
    expect(q(root, '[data-region="hire-note"]').textContent).toBe(CARD.capacity(40));
    expect(q(root, '[data-option="hire"] [data-cell="now"]').textContent).not.toBe(before);
    plus.click();
    expect(root.querySelectorAll('[data-kind="capacity"]')).toHaveLength(1);
    // FR-33: the first time at capacity is one log entry, however often plus is pressed.
    expect(current().log.filter(e => e.kind === 'capacityReached')).toHaveLength(1);
    for (let i = 0; i < 5; i++) minus.click();
    expect(q(root, '[data-region="hire-value"]').textContent).toBe('4');
    expect(minus.getAttribute('aria-disabled')).toBe('true');
    // The hire choice commits the stepper's h.
    decide(root, 'hire');
    const entry = current().log.at(-1)!;
    expect(entry.kind === 'eventDecided' && entry.choice.h).toBe(4);
  });

  it('R20 heavy overtime shows the warning row and one Varsel, and is logged with its warning', () => {
    const hasHeavy = (state: Playthrough) =>
      eventOptions(pendingEvent(state)!.event, {
        concept: state.approved!.concept,
        choices: state.approved!.choices,
        W: pendingEvent(state)!.W,
        mode: pendingEvent(state)!.mode,
      }).some(o => o.id === 'heavyOvertime');
    const pickOvertime = (state: Playthrough) => {
      const p = pendingEvent(state)!;
      const plan = state.approved!;
      const ids = eventOptions(p.event, { concept: plan.concept, choices: plan.choices, W: p.W, mode: p.mode }).map(
        o => o.id,
      );
      return ids.includes('overtime') ? 'overtime' : ids[0];
    };
    const seed = findSeed(hasHeavy, pickOvertime);
    const { root } = running(seed);
    q(root, '[data-action="skipToEvent"]').click();
    while (!hasHeavy(current())) {
      decide(root, pickOvertime(current()));
      advance(root);
    }
    const warning = q(root, '[data-option="heavyOvertime"] [data-region="heavy-warning"]');
    expect(warning.hidden).toBe(true);
    choose(root, 'heavyOvertime');
    expect(warning.hidden).toBe(false);
    choose(root, 'heavyOvertime');
    expect(root.querySelectorAll('[data-kind="overtimeCap"]')).toHaveLength(1);
    q(root, '[data-action="confirmChoice"]').click();
    expect(current().log.at(-1)).toMatchObject({ kind: 'eventDecided', warning: { ruleId: 'R20' } });
  });

  it("R33 an opportunity's saving shows in good", () => {
    const isOpportunity = (state: Playthrough) => ['O1', 'O2'].includes(pendingEvent(state)!.event.id);
    const seed = findSeed(isOpportunity, firstOption);
    const { root } = running(seed);
    q(root, '[data-action="skipToEvent"]').click();
    while (!isOpportunity(current())) {
      decide(root, firstOption(current()));
      advance(root);
    }
    expect(q(root, '[data-option="take"] [data-cell="delta"]').dataset.tone).toBe('good');
    expect(q(root, '[data-option="decline"] [data-cell="delta"]').dataset.tone).toBe('neutral');
  });

  it('"Bekreft valg" logs one entry and the run goes on past the event', () => {
    const { root, clock } = running();
    q(root, '[data-action="skipToEvent"]').click();
    const card = deriveCard(current(), 12)!;
    const id = card.rows[0].option.id;
    const entries = current().log.length;
    decide(root, id);
    expect(current().log).toHaveLength(entries + 1);
    expect(current().log.at(-1)).toMatchObject({
      kind: 'eventDecided',
      index: card.pending.index,
      choice: { option: id },
    });
    expect(root.querySelector('.event-card')).toBeNull();
    expect(clock.running).toBe(true);
    clock.tick(1);
    expect(week(root)).toBe(RUN.week(card.pending.week + 1));
  });

  it('a whole run decided by the first option reaches stage 3 with the final figures', () => {
    for (const seed of [0, 115]) {
      const { root, clock } = running(seed);
      while (current().stage === 'run') {
        advance(root);
        if (current().stage !== 'run') break;
        decide(root, firstOption(current()));
      }
      expect(current().log.filter(e => e.kind === 'eventDecided')).toHaveLength(
        deriveRun(current(), 0).run.events.length,
      );
      expect(clock.running).toBe(false);
      expect(q(root, '.project-stage').textContent).toBe(STAGE_LABELS.debrief);
      const f = deriveRun(current(), 999);
      // Story 5.4: the debrief on the real playthrough, its final the same as stage 2's run.
      const shown = (sel: string) => q(root, sel).textContent?.replaceAll(' ', ' ');
      expect(shown('[data-result="cost"] .debrief-figure')).toBe(formatNokAsMnok(f.run.cost).replaceAll(' ', ' '));
      expect(shown('[data-result="week"] .debrief-figure')).toBe(`uke ${f.run.week}`);
      const sections = [...root.querySelectorAll<HTMLElement>('[data-region="form"] section.debrief-section')];
      expect(sections.map(el => el.dataset.section)).toEqual([
        'resultat',
        'bro',
        'viktigst',
        'plan',
        'risikoer',
        'ai',
        'tillit',
        'konklusjon',
      ]);
      const links = [...root.querySelectorAll('[data-region="step-rail"] a')].map(a => a.getAttribute('href'));
      expect(links).toEqual(sections.map(el => `#${el.id}`));
      expect(root.querySelectorAll('.top-bar [data-figure] .badge')).toHaveLength(2);
      expect(root.querySelector('.app-frame')?.getAttribute('data-stage')).toBe('debrief');
      expect(root.querySelector('[data-region="adviser"]')).not.toBeNull();
      expect(root.querySelector('.debrief-log [data-action="downloadLog"]')).not.toBeNull();
      // AC1: the log download follows Konklusjon.
      const conclusion = root.querySelector('[data-section="konklusjon"]')!;
      const log = root.querySelector('.debrief-log')!;
      expect(conclusion.compareDocumentPosition(log) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });
});

describe('R34 the rail shows the visible run', () => {
  it("at week 3 every part that has not started shows the student's estimate", () => {
    const { root, clock } = running(0);
    clock.tick(3);
    for (const part of ['ground', 'frame', 'envelope', 'interior', 'handover'] as const) {
      expect(q(root, `[data-part="${part}"] .run-part-progress`).textContent).toBe(
        `${RUN.partProgress(0, estimatesC[part])}, ${RUN.partState.waiting}`,
      );
    }
  });
});

describe('story 4.8 path comparison', () => {
  /** Opens the first card, chooses `pick` from its rows, and presses "Bekreft valg" (no Fortsett). */
  function commit(root: HTMLElement, pick: (ids: string[], recommended: string) => string) {
    advance(root);
    const card = deriveCard(current(), 12)!;
    const id = pick(
      card.rows.map(r => r.option.id),
      String(card.recommendation.values.option),
    );
    choose(root, id);
    q(root, '[data-action="confirmChoice"]').click();
    return { card, id };
  }
  const cell = (root: HTMLElement, path: string, name: string) =>
    q(root, `[data-path="${path}"] [data-cell="${name}"]`).textContent;
  const shows = (root: HTMLElement, path: string, p: PathFigures) => {
    expect(cell(root, path, 'week')).toBe(`${withTarget(formatWeek(p.week), 'uke 67')} ${BAND_NAME[p.weekBand]}`);
    expect(cell(root, path, 'cost')).toBe(
      `${withTarget(formatNokAsMnok(p.cost), formatNokAsMnok(171_000_000))} ${BAND_NAME[p.costBand]}`,
    );
  };

  it('R34 after a commit: two cards from the same state, focus on the title, the clock stopped, nothing logged', () => {
    const { root, clock } = running();
    const { card, id } = commit(root, ids => ids[0]);
    const entries = current().log.length;
    expect(document.activeElement).toBe(q(root, '.paths-panel .step-title'));
    expect(clock.running).toBe(false);
    const paths = derivePaths(current(), card.pending.index);
    shows(root, 'mine', paths.student);
    shows(root, 'ai', paths.ai);
    // Din vei is the card's "Senere" for the committed option. AI-veien is the opponent's own run (F7) at the
    // same week, with the parts up to the event's part started and one event met at this week (the first card).
    const row = card.rows.find(r => r.option.id === id)!;
    expect([paths.student.cost, paths.student.week]).toEqual([row.later.cost, row.later.week]);
    expect(card.pending.index).toBe(0);
    const started = PARTS.indexOf(card.pending.event.part) + 1;
    const own = aiOwnAt(current().draws, card.pending.week, started, 1);
    expect([paths.ai.cost, paths.ai.week]).toEqual([own.cost, own.week]);
    expect(current().log).toHaveLength(entries);
  });

  it('R25 when the student chooses as Rådgiver recommended, Din vei says so; AI-veien plays its own plan', () => {
    const { root } = running();
    const { id } = commit(root, (_ids, recommended) => recommended);
    expect(q(root, '[data-path="mine"] .path-note').textContent).toBe(PATHS.same(OPTION_NAME[id as OptionId]));
    expect(q(root, '[data-path="ai"] .path-note').textContent).toBe(PATHS.aiNote);
    expect(PATHS.aiNote).toContain('samme tomt og samme trekning');
    expect(PATHS.aiNote).toContain('7 etasjer i stål');
  });

  it('F7: another choice names both the option chosen and what Rådgiver recommended, on Din vei', () => {
    const { root } = running();
    const { card, id } = commit(root, (ids, recommended) => ids.find(i => i !== recommended)!);
    const recommended = String(card.recommendation.values.option) as OptionId;
    expect(id).not.toBe(recommended);
    expect(q(root, '[data-path="mine"] .path-note').textContent).toBe(
      `${PATHS.youChose(OPTION_NAME[id as OptionId])} ${PATHS.adviserChose(OPTION_NAME[recommended])}`,
    );
    expect(root.querySelector('.paths-panel [data-path="adviser"]')).toBeNull();
  });

  it('Space does nothing while comparing; "Fortsett byggingen" resumes playback', () => {
    const { root, clock } = running();
    commit(root, ids => ids[0]);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    expect(clock.running).toBe(false);
    expect(root.querySelector('.paths-panel')).not.toBeNull();
    q(root, '[data-action="continueRun"]').click();
    expect(root.querySelector('.paths-panel')).toBeNull();
    expect(clock.running || root.querySelector('.event-card') !== null).toBe(true);
  });

  it('a whole run: every comparison matches derivePaths at its index, and the run reaches stage 3', () => {
    const { root } = running(1);
    while (current().stage === 'run') {
      advance(root);
      if (current().stage !== 'run') break;
      const { card } = commit(root, ids => ids[0]);
      const paths = derivePaths(current(), card.pending.index);
      shows(root, 'mine', paths.student);
      shows(root, 'ai', paths.ai);
      q(root, '[data-action="continueRun"]').click();
    }
    expect(current().stage).toBe('debrief');
    // Stage 2 polish: "Hendelser så langt" is stage 2's; stage 3 hides it.
    expect(q(root, '[data-region="consequence"]').hidden).toBe(true);
  });
});

describe('R31 milestone status in the rail (story 4.9)', () => {
  /** Each milestone row as [name, week, state text]. */
  const rows = (root: HTMLElement) =>
    [...root.querySelectorAll<HTMLElement>('.run-milestone')].map(r => [
      r.querySelector('.run-milestone-name')!.textContent,
      r.querySelector('.run-milestone-week')!.textContent,
      r.querySelector('.badge')!.textContent,
    ]);
  /** What the rail should show: deriveRun's milestones at the week the rail shows. */
  const expected = (root: HTMLElement) => {
    const at = Number(week(root)!.replace(/\D/g, ''));
    return deriveRun(current(), at).milestones.map(m => [
      MILESTONE_NAME[m.part],
      formatWeek(m.week),
      MILESTONES_RUN.state[m.state],
    ]);
  };

  it('R31 at week 0 the rail lists Råbygg ferdig and Tett bygg, each Planlagt in words', () => {
    const { root } = running();
    expect(q(root, '.run-milestones-title').textContent).toBe(MILESTONES_RUN.title);
    expect(rows(root)).toEqual([
      [MILESTONE_NAME.frame, formatWeek(29), MILESTONES_RUN.state.planned],
      [MILESTONE_NAME.envelope, formatWeek(37), MILESTONES_RUN.state.planned],
    ]);
  });

  it('R31 the rail follows playback and every decision, in words, through to stage 3', () => {
    const { root, clock } = running(1);
    clock.tick(5);
    expect(rows(root)).toEqual(expected(root));
    while (current().stage === 'run') {
      advance(root);
      if (current().stage !== 'run') break;
      expect(rows(root)).toEqual(expected(root));
      decide(root, optionsNow()[0].id);
      expect(rows(root)).toEqual(expected(root));
    }
    for (const [, , state] of rows(root))
      expect([MILESTONES_RUN.state.reached, MILESTONES_RUN.state.missed]).toContain(state);
  });

  it('R31 a part that finishes by its milestone week shows Nådd from the week it finishes', () => {
    const { root } = running(1, 200);
    // Stage 3's rail links to the debrief instead, so the last row is read while the run still shows.
    let last: string[] = [];
    while (current().stage === 'run') {
      advance(root);
      if (current().stage !== 'run') break;
      last = rows(root)[0];
      decide(root, optionsNow()[0].id);
    }
    expect(last).toEqual([MILESTONE_NAME.frame, formatWeek(200), MILESTONES_RUN.state.reached]);
  });
});

describe('story 4.10 the 3D card follows the run', () => {
  const text = (root: HTMLElement) => q(root, '[data-region="view3d"] [data-part="text"]').textContent ?? '';

  it('week 0 and each tick: the sentence follows playback, with no camera input', () => {
    const { root, clock } = running();
    expect(text(root)).toMatch(
      /^Uke 0: prosjektering og tillatelse er 0 % ferdig, tomta venter på byggestart\. 7 etasjer i stål/,
    );
    clock.tick(3);
    expect(text(root)).toMatch(/^Uke 3: prosjektering og tillatelse er 25 % ferdig/);
  });

  it('at an event the building stands still and the text names the event; stage 3 shows it finished', () => {
    const { root, clock } = running(1);
    clock.tick(200);
    const p = pendingEvent(current())!;
    const title = eventText(p.event, current().approved!.durations[p.event.part], p.W).title;
    expect(text(root)).toContain(`Byggingen står stille: ${title}.`);
    const f = deriveRun(current(), p.week);
    // Story 4.11: the crew on site is part of the sentence (no one hired yet: 24).
    expect(text(root)).toContain(progressSentence(buildProgress(f.timeline.parts, 7, f.timeline.week, title), 7, 24));
    while (current().stage === 'run') {
      advance(root);
      if (current().stage !== 'run') break;
      decide(root, optionsNow()[0].id);
    }
    const end = deriveRun(current(), 0).run.week;
    expect(text(root)).toMatch(new RegExp(`^Uke ${end}: bygget er ferdig og overlevert\\. 7 etasjer i stål`));
  });
});

describe('stage 2 polish (2026-12-08)', () => {
  const chipLabels = (root: HTMLElement) =>
    [...root.querySelectorAll('[data-region="adviser-chips"] .adviser-chip')].map(c => c.textContent);
  const lastSvar = (root: HTMLElement) => [...root.querySelectorAll('.adviser-message')].at(-1)?.textContent ?? '';

  it('Rådgiver shows the chips for the build, and a chip answers with the reserve the top bar shows', () => {
    const { root } = running();
    expect(chipLabels(root)).toEqual(chipsFor('bygging').map(a => a.question));
    const chip = [...root.querySelectorAll<HTMLElement>('.adviser-chip')].find(
      c => c.textContent === 'Hva er reserven til?',
    )!;
    chip.click();
    const [cost, weeks] = (figure(root, 'reserve') ?? '').split(' · ');
    expect(lastSvar(root)).toContain(`igjen ${cost} og ${weeks}`);
  });

  it("stage 2 → 3: the chips become the debrief's three, and each answer's figures are the page's", () => {
    const { root } = running();
    expect(chipLabels(root)).toEqual(chipsFor('bygging').map(a => a.question));
    while (current().stage === 'run') {
      advance(root);
      if (current().stage !== 'run') break;
      decide(root, optionsNow()[0].id);
    }
    expect(current().stage).toBe('debrief');
    expect(chipLabels(root)).toEqual([
      'Hvorfor endte jeg der jeg endte?',
      'Hva betydde mest?',
      'Hvor godt fulgte jeg rådene dine?',
    ]);
    const nb = (s: string | null | undefined) => (s ?? '').replaceAll(' ', ' ');
    const page = (sel: string) => nb(q(root, sel).textContent);
    const press = (label: string) =>
      [...root.querySelectorAll<HTMLElement>('.adviser-chip')].find(c => c.textContent === label)!.click();

    press('Hvorfor endte jeg der jeg endte?');
    let said = nb(lastSvar(root));
    expect(said).toContain(`endte på ${page('[data-result="cost"] .debrief-figure')}`);
    expect(said).toContain(`ferdig ${page('[data-result="week"] .debrief-figure')}`);
    const causes = [...said.matchAll(/«([^»]+)» med (\S+ MNOK)/g)];
    expect(causes).toHaveLength(2);
    const bridgeRows = [...root.querySelectorAll('.debrief-table tbody tr')].map(tr => [
      nb(tr.querySelector('th')?.textContent),
      nb(tr.querySelector('td')?.textContent),
    ]);
    for (const [, label, value] of causes) expect(bridgeRows).toContainEqual([label, value]);

    press('Hva betydde mest?');
    said = nb(lastSvar(root));
    expect(said).toContain(`«${page('[data-rank="1"] .impact-name')}» (${page('[data-rank="1"] .impact-wording')})`);

    press('Hvor godt fulgte jeg rådene dine?');
    said = nb(lastSvar(root));
    const trust = (id: string) => page(`[data-trust="${id}"] .debrief-trust-value`);
    expect(said).toContain(
      trust('followed') === '0'
        ? `Av ${trust('recommendations')} anbefalinger fulgte du ingen, og jeg hadde rett i ${trust('right')} av dem.`
        : `Av ${trust('recommendations')} anbefalinger fulgte du ${trust('followed')}. Jeg hadde rett i ${trust('right')} av dem, og ${trust('rightNotFollowed')} av de riktige rådene fulgte du ikke.`,
    );

    // Free text in the debrief is answered from the debrief's chips.
    q<HTMLInputElement>(root, '#adviser-question').value = 'hva betydde mest';
    q(root, '[data-action="ask"]').click();
    expect(nb(lastSvar(root))).toContain('Den beslutningen som flyttet resultatet mest');
  });

  it('free text in stage 2 is answered about the build, not Legg frem', () => {
    const { root } = running();
    const field = q<HTMLInputElement>(root, '#adviser-question');
    field.value = 'Hva betyr prognosen nå?';
    q(root, '[data-action="ask"]').click();
    expect(lastSvar(root)).toContain('Prognosen regnes på nytt');
  });

  it('"Pause" is a dark pill; "Hopp til neste hendelse" stays a link', () => {
    const { root } = running();
    expect(q(root, '[data-action="togglePlay"]').className).toContain('button-primary');
    expect(q(root, '[data-action="skipToEvent"]').className).toContain('button-secondary');
  });

  it('"Hendelser så langt" says none at first, then lists the decided event with its change to the forecast', () => {
    const { root } = running();
    const card = q(root, '[data-region="consequence"]');
    expect(card.textContent).toContain(EVENTS_SO_FAR.title);
    expect(card.textContent).toContain(EVENTS_SO_FAR.none);
    advance(root);
    decide(root, optionsNow()[0].id);
    const [row] = eventsSoFar(current());
    expect(row).toBeDefined();
    const item = q(card, '.events-so-far-item');
    expect(item.textContent).toContain(row.title);
    expect(item.textContent).toContain(EVENTS_SO_FAR.chosen(row.chosen));
    expect(item.textContent).toContain(CARD.delta(row.weeks, row.cost));
  });
});

describe('story 5.5 plan against actual in stage 3', () => {
  it('a finished run shows Plan mot faktisk: both bars per part, the table, the milestones and the past warnings', () => {
    const { root } = running(1);
    while (current().stage === 'run') {
      advance(root);
      if (current().stage !== 'run') break;
      decide(root, optionsNow()[0].id);
    }
    const section = q(root, '[data-section="plan"]');
    expect(q(section, 'h2').textContent).toBe(PLAN_ACTUAL.title);
    expect(section.querySelectorAll('.g-plan')).toHaveLength(6);
    expect(section.querySelectorAll('.g-actual')).toHaveLength(6);
    const f = deriveRun(current(), 0);
    const rows = [...section.querySelectorAll('.plan-actual-table tbody tr[data-part]')].slice(0, 6);
    expect(rows.map(r => r.querySelectorAll('td')[1].textContent)).toEqual(
      PARTS.map(p => PLAN_ACTUAL.span(f.run.parts[p].start, f.run.parts[p].finish)),
    );
    // A late part is named in text, not by colour alone.
    for (const r of rows)
      if (r.hasAttribute('data-late')) expect(r.querySelectorAll('td')[2].textContent).toMatch(/for sent$/);
    expect(section.querySelectorAll('.plan-actual-milestone').length).toBe(current().approved!.milestones.length);
    expect(section.querySelector('.plan-actual-warnings, .plan-actual-none')).not.toBeNull();
  });
});

describe('story 4.11 the working site follows the crew', () => {
  const text = (root: HTMLElement) => q(root, '[data-region="view3d"] [data-part="text"]').textContent ?? '';
  const hireOffered = (state: Playthrough) => {
    const p = pendingEvent(state)!;
    const plan = state.approved!;
    return eventOptions(p.event, { concept: plan.concept, choices: plan.choices, W: p.W, mode: p.mode }).some(
      o => o.id === 'hire',
    );
  };

  it('24 on site from groundworks; "Leie inn arbeidere" with 12 gives 36 until that part is done, then 24 again', () => {
    const seed = findSeed(hireOffered, () => 'delay');
    const { root, clock } = running(seed);
    while (!hireOffered(current())) {
      advance(root);
      decide(root, 'delay');
    }
    advance(root);
    const part = pendingEvent(current())!.event.part;
    expect(text(root)).toContain('24 arbeidere på plassen.');
    choose(root, 'hire');
    q(root, '[data-action="confirmChoice"]').click();
    expect(text(root)).toContain('36 arbeidere på plassen.');
    root.querySelector<HTMLElement>('[data-action="continueRun"]')?.click();
    // Play on until the hired part is done: the crew is back to 24 (or the site is cleared at the end).
    const shownWeek = () => Number(/^Uke (\d+)/.exec(text(root))?.[1]);
    for (let i = 0; i < 400 && current().stage === 'run'; i++) {
      if (shownWeek() >= deriveRun(current(), 0).run.parts[part].finish) break;
      if (root.querySelector('.event-card')) decide(root, optionsNow()[0].id);
      else clock.tick(1);
    }
    expect(text(root)).not.toContain('36 arbeidere');
    expect(text(root)).toMatch(/24 arbeidere på plassen\.|bygget er ferdig/);
  });
});

describe('story 4.11 part B the call-out before the event card', () => {
  const status = (root: HTMLElement) => q(root, '[data-region="view3d"] [data-part="callout"]').textContent ?? '';
  /** A fake delay: holds the scheduled function until `fire()`. */
  function fakeDelay() {
    let fn: (() => void) | null = null;
    const delay = vi.fn((_ms: number, f: () => void) => {
      fn = f;
      return () => {
        fn = null;
      };
    });
    return { delay, fire: () => fn?.() };
  }

  it('the run stops: the line is read out at once, the card opens only after 1.5 s', () => {
    const d = fakeDelay();
    const { root } = running(115, undefined, { delay: d.delay });
    q(root, '[data-action="skipToEvent"]').click();
    const id = pendingEvent(current())!.event.id;
    expect(status(root)).toBe(callOutText(CALL_OUT[id]));
    expect(root.querySelector('.event-card')).toBeNull();
    expect(d.delay).toHaveBeenCalledWith(CALL_OUT_MS, expect.any(Function));
    d.fire();
    expect(root.querySelector('.event-card')).not.toBeNull();
    expect(status(root)).toBe(callOutText(CALL_OUT[id]));
  });

  it('without a delay (or under reduced motion) the card opens at once, and the line still shows', () => {
    const { root } = running();
    q(root, '[data-action="skipToEvent"]').click();
    expect(root.querySelector('.event-card')).not.toBeNull();
    expect(status(root)).toBe(callOutText(CALL_OUT[pendingEvent(current())!.event.id]));
  });

  it('under prefers-reduced-motion the card opens at once even with a delay', () => {
    const d = fakeDelay();
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
    try {
      const { root } = running(115, undefined, { delay: d.delay });
      q(root, '[data-action="skipToEvent"]').click();
      expect(root.querySelector('.event-card')).not.toBeNull();
      expect(d.delay).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('known issue (R1 adviser events): after "Bekreft valg" with hire 16, the next call-out has hire at S32\'s start', () => {
    const optionsOf = (state: Playthrough) => {
      const p = pendingEvent(state);
      const plan = state.approved!;
      return p ? eventOptions(p.event, { concept: plan.concept, choices: plan.choices, W: p.W, mode: p.mode }) : [];
    };
    // Not every event offers "delay" (an opportunity does not), so the way there takes each event's first option.
    const first = (state: Playthrough) => optionsOf(state)[0].id;
    // An event with the stepper (E1) and another event after it, whose call-out is the one checked.
    const want = (state: Playthrough) =>
      optionsOf(state).some(o => o.id === 'hire') &&
      pendingEvent(
        reduce(state, { type: 'decideEvent', at: 0, index: pendingEvent(state)!.index, option: 'hire', h: maxHire() }),
      ) !== null;
    const seed = findSeed(want, first);
    const d = fakeDelay();
    const { root } = running(seed, undefined, { delay: d.delay });
    const hire = () => vi.mocked(createStore).mock.results.at(-1)!.value.getUi().hire as number;
    advance(root);
    d.fire();
    // `want` calls reduce too, so the app's state is read before it.
    let state = current();
    while (!want(state)) {
      decide(root, first(state));
      advance(root);
      d.fire();
      state = current();
    }
    q(root, '[data-action="hireStep"][data-step="1"]').click();
    expect(hire()).toBe(maxHire());
    expect(maxHire()).not.toBe(params.S32.value.start);
    decide(root, 'hire');
    const entry = current().log.at(-1)!;
    expect(entry.kind === 'eventDecided' && entry.choice.h).toBe(maxHire());
    advance(root);
    // The next event's call-out: the card is not open yet, and Rådgiver's facts would read this hire.
    expect(pendingEvent(current())).not.toBeNull();
    expect(root.querySelector('.event-card')).toBeNull();
    expect(hire()).toBe(params.S32.value.start);
  });

  it.each([
    ['log', 'closeLog'],
    ['goals', 'closeGoals'],
  ])('review: a call-out that ends behind the %s dialog opens its card only when the dialog closes', (open, close) => {
    const d = fakeDelay();
    const { root } = running(115, undefined, { delay: d.delay });
    q(root, '[data-action="skipToEvent"]').click();
    expect(root.querySelector('.event-card')).toBeNull();
    q(root, `[data-action="${open}"]`).click();
    d.fire();
    // The panel stays behind the dialog, and no recommendation is posted yet.
    expect(root.querySelector('.event-card')).toBeNull();
    expect(root.querySelector('.run-panel')).not.toBeNull();
    expect(root.querySelectorAll('[data-kind="recommendation"]')).toHaveLength(0);
    q(root, `[data-region="dialog"] [data-action="${close}"]`).click();
    expect(root.querySelector('.event-card')).not.toBeNull();
    expect(root.querySelectorAll('[data-kind="recommendation"]')).toHaveLength(1);
  });

  it('after the decision the line is gone', () => {
    const { root } = running();
    advance(root);
    choose(root, optionsNow()[0].id);
    q(root, '[data-action="confirmChoice"]').click();
    expect(status(root)).toBe('');
  });
});
