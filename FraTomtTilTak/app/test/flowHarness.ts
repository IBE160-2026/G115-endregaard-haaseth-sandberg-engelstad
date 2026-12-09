// Shared setup for the click-flow tests of epic 6 (src/ui/app.flow.test.ts, src/ui/app.edgeFlows.test.ts), also
// used by src/ui/a11y.test.ts and src/ui/app.hut.test.ts.
// A flow clicks through the mounted app like a student; the expected values come from a shadow playthrough the
// test feeds to the engine with the same commands, never from the app's store.
import { STAGE_LABEL } from '../src/content/frame';
import { params } from '../src/engine/data/params';
import { deriveCard, deriveRun } from '../src/engine/derive';
import { type Command, type Playthrough, pendingEvent, reduce, start } from '../src/engine/playthrough';
import { type AppDeps, mountApp } from '../src/ui/app';

/** `deriveRun` at a week past any run: the end figures, as the app shows them in stage 3. */
export const END = 999;
/** Weeks the clock may play after the last event before the run must be over (the longest run is far shorter). */
export const TO_THE_END = 400;

/** Where the student is: the stage label, and in stage 1 the step marked current in the rail. */
export function openStep(root: HTMLElement): string {
  const stage = root.querySelector('.project-stage')?.textContent ?? '';
  const step = root.querySelector('[data-region="step-rail"] [aria-current="step"]')?.getAttribute('data-step');
  return step && stage === STAGE_LABEL ? `${stage} / ${step}` : stage;
}

/** The element, or a failure that names where the student was. */
export const q = <T extends HTMLElement = HTMLElement>(root: HTMLElement, s: string) => {
  const el = root.querySelector<T>(s);
  if (!el) throw new Error(`Not on screen: ${s} (open step: ${openStep(root)})`);
  return el;
};

/** Sets a field's value (or checks a radio) and fires `change`, as a student's edit does. */
export function change(el: HTMLInputElement, value?: string) {
  if (value !== undefined) el.value = value;
  else el.checked = true;
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Moves the floors slider, as dragging it does. */
export function slide(root: HTMLElement, floors: number) {
  const slider = q<HTMLInputElement>(root, '#floors-slider');
  slider.value = String(floors);
  slider.dispatchEvent(new Event('input', { bubbles: true }));
}

export const settle = () => new Promise(r => setTimeout(r, 0));

/** A fake clock: playback moves only when the test ticks it. */
export function fakeClock() {
  let fn: (() => void) | null = null;
  const clock = {
    running: false,
    every: (_ms: number, f: () => void) => {
      fn = f;
      clock.running = true;
      return () => {
        clock.running = false;
      };
    },
    tick: (n = 1) => {
      for (let i = 0; i < n && clock.running; i++) fn?.();
    },
  };
  return clock;
}
export type FakeClock = ReturnType<typeof fakeClock>;

/** Mounts the app at `/?ramme&seed=…` in a fresh body and returns its root. */
export function mount(deps: AppDeps, seed: number): HTMLElement {
  window.history.replaceState(null, '', `/?ramme&seed=${seed}`);
  document.body.innerHTML = '<div id="app"></div>';
  const root = q(document.body, '#app');
  mountApp(root, deps);
  return root;
}

/** The shadow playthrough, and the test's own tally of decisions (one log row each). */
export function shadowOf(seed: number, at: number) {
  const shadow = {
    state: start({ seed, difficulty: 'medium' }) as Playthrough,
    decisions: 0,
    run(c: Command) {
      shadow.state = reduce(shadow.state, c);
    },
    /** A step left through its Neste or the meeting's skip: logged. */
    leave(step: Extract<Command, { type: 'leaveStep' }>['step']) {
      shadow.run({ type: 'leaveStep', at, step });
      shadow.decisions++;
    },
    approve() {
      shadow.run({ type: 'approvePlan', at });
      shadow.decisions++;
    },
  };
  return shadow;
}
export type Shadow = ReturnType<typeof shadowOf>;

/**
 * Stage 2 to the end: "Start byggingen", every event decided with its first option on the app's card and in the
 * shadow, the path comparison closed, then the clock plays to stage 3. `started` runs once stage 2 is open.
 * Returns the number of events decided.
 */
export function playRun(root: HTMLElement, clock: FakeClock, shadow: Shadow, at: number, started?: () => void): number {
  q(root, '[data-action="startRun"]').click();
  shadow.run({ type: 'startRun', at });
  started?.();
  clock.tick(2);
  let events = 0;
  for (let guard = 0; guard < 50 && pendingEvent(shadow.state) !== null; guard++) {
    if (!root.querySelector('.event-card')) q(root, '[data-action="skipToEvent"]').click();
    const card = deriveCard(shadow.state, params.S32.value.start);
    if (!card) throw new Error(`The shadow has no card where the app stopped (open step: ${openStep(root)})`);
    const option = card.rows[0].option.id;
    // The first option on the app's card is the engine's first, so both sides take the same one.
    const first = root.querySelector<HTMLInputElement>('input[data-input="eventOption"]')?.value;
    if (first !== option)
      throw new Error(`The card's first option is ${first}, the engine's is ${option} (open step: ${openStep(root)})`);
    change(q<HTMLInputElement>(root, `input[data-input="eventOption"][value="${option}"]`));
    q(root, '[data-action="confirmChoice"]').click();
    shadow.run({
      type: 'decideEvent',
      at,
      index: card.pending.index,
      option,
      ...(option === 'hire' ? { h: params.S32.value.start } : {}),
    });
    shadow.decisions++;
    events++;
    q(root, '[data-action="continueRun"]').click();
    clock.tick(1);
  }
  if (events !== deriveRun(shadow.state, 0).run.events.length)
    throw new Error(
      `Decided ${events} events, the run has ${deriveRun(shadow.state, 0).run.events.length} (open step: ${openStep(root)})`,
    );
  clock.tick(TO_THE_END);
  if (clock.running) throw new Error(`The run did not end (open step: ${openStep(root)})`);
  shadow.run({ type: 'finishRun', at });
  return events;
}
