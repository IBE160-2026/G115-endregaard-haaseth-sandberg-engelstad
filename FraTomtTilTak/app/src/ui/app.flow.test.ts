// @vitest-environment jsdom
// Story 6.1: Sara's playthrough (UJ-1, EXPERIENCE Flow 1) as one click flow, from the start screen to the debrief.
// The expected figures come from a shadow playthrough: the test feeds the same commands to the engine itself, so
// nothing is read back from the app's store. The debrief is checked as it is on main: Resultat and the sections of
// story 5.4, and Plan mot faktisk (5.5); the 5.6 sections are checked by their own story until they are on main.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdviserSession, Answer } from '../ai/ask';
import { LOG_TEXT, logRows } from '../content/decisionLog';
import { STAGE_LABELS } from '../content/execution';
import { formatNokAsMnok, formatWeek } from '../content/format';
import { STAGE_LABEL } from '../content/frame';
import { PLAN_ACTUAL } from '../content/debriefPlan';
import { PARTS } from '../engine/concept';
import { params, type Part, type Response } from '../engine/data/params';
import { planVsActual } from '../engine/debrief/planActual';
import { deriveCard, deriveRun } from '../engine/derive';
import { type Command, type Playthrough, pendingEvent, reduce, start } from '../engine/playthrough';
import { knownRisks } from '../engine/risks';
import { type AppDeps, mountApp } from './app';
import type { View3d } from './scene/sceneState';

const SEED = 115;
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
/** Sara's estimates: the frame well below comparable projects (Flow 1 step 4, kept low as in step 6). */
const SARA: Record<Part, number> = { permit: 12, ground: 10, frame: 4, envelope: 8, interior: 8, handover: 4 };
/** `deriveRun` at a week past any run: the end figures, as the app shows them in stage 3. */
const END = 999;
/** Weeks the clock may play after the last event before the run must be over (the longest run is far shorter). */
const TO_THE_END = 400;
const QUESTION = 'Hvorfor tar råbygget så lang tid?';
const MODEL_ANSWER = 'Råbygget tar tid fordi hver etasje må støpes eller monteres før neste kan starte.';

const q = <T extends HTMLElement = HTMLElement>(root: HTMLElement, s: string) => {
  const el = root.querySelector<T>(s);
  if (!el) throw new Error(`Not on screen: ${s} (open step: ${openStep(root)})`);
  return el;
};
/** Where the student is: the stage label, and in stage 1 the step marked current in the rail. */
function openStep(root: HTMLElement): string {
  const stage = root.querySelector('.project-stage')?.textContent ?? '';
  const step = root.querySelector('[data-region="step-rail"] [aria-current="step"]')?.getAttribute('data-step');
  return step && stage === STAGE_LABEL ? `${stage} / ${step}` : stage;
}

function change(el: HTMLInputElement, value?: string) {
  if (value !== undefined) el.value = value;
  else el.checked = true;
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

/** A fake clock: playback moves only when the test ticks it. */
function fakeClock() {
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

/** A fake adviser port that is live and answers every free-text question with one model reply. */
function fakeAdviser() {
  const ask = vi.fn(
    async (): Promise<Answer> => ({ source: 'model', text: MODEL_ANSWER, basis: 'Tidsplan', onTopic: true }),
  );
  const session: AdviserSession = {
    status: async () => true,
    ask,
    atLimit: () => false,
    stats: () => ({ calls: ask.mock.calls.length, discards: 0 }),
  };
  return { session, ask };
}

const settle = () => new Promise(r => setTimeout(r, 0));

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe("story 6.1 Sara's playthrough", () => {
  it('clicks from start to debrief: every stage, the height block, the final figures and one log row per decision', async () => {
    // jsdom has no WebGL: pretend it does, so the 3D card asks the fake view for every state.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      getExtension: () => null,
    } as unknown as RenderingContext);
    const view: View3d = { update: vi.fn(), setActive: vi.fn(), dispose: vi.fn() };
    const adviser = fakeAdviser();
    const clock = fakeClock();
    const deps: AppDeps = {
      now: () => NOW,
      seed: () => SEED,
      clock,
      view3d: () => Promise.resolve(view),
      adviser: () => adviser.session,
      save: vi.fn(),
    };

    // The shadow playthrough and the test's own tally of decisions (one log row each).
    let shadow: Playthrough = start({ seed: SEED, difficulty: 'medium' });
    const run = (c: Command) => {
      shadow = reduce(shadow, c);
    };
    let decisions = 0;
    const leave = (step: Extract<Command, { type: 'leaveStep' }>['step']) => {
      run({ type: 'leaveStep', at: NOW, step });
      decisions++;
    };
    const stages: string[] = [];
    const seen = (root: HTMLElement) => {
      const now = openStep(root);
      if (stages.at(-1) !== now) stages.push(now);
    };

    window.history.replaceState(null, '', `/?ramme&seed=${SEED}`);
    document.body.innerHTML = '<div id="app"></div>';
    const root = q(document.body, '#app');
    mountApp(root, deps);

    // Start and the site-office meeting (FR-1, FR-2).
    q(root, '[data-action="start"]').click();
    await settle();
    seen(root);
    q(root, '[data-action="meetingSkip"]').click();
    leave('oppdrag');
    seen(root);

    // Konsept: 8 floors is blocked with its reason, and a click on Neste changes nothing (FR-3 to FR-6).
    const slider = q<HTMLInputElement>(root, '#floors-slider');
    slider.value = '8';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    run({ type: 'setFloors', at: NOW, floors: 8 });
    const next = q(root, '[data-action="conceptNext"]');
    expect(next.getAttribute('aria-disabled')).toBe('true');
    expect(q(root, `#${next.getAttribute('aria-describedby')}`).textContent).toBe(
      'Velg 7 etasjer eller færre for å gå videre.',
    );
    next.click();
    expect(openStep(root)).toBe(`${STAGE_LABEL} / konsept`);
    slider.value = '7';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    run({ type: 'setFloors', at: NOW, floors: 7 });
    change(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
    run({ type: 'setSystem', at: NOW, system: 'steel' });
    expect(next.hasAttribute('aria-disabled')).toBe(false);
    q(root, '[data-action="conceptNext"]').click();
    leave('konsept');
    seen(root);

    // Tidsplan: her own estimates, and one free-text question to Rådgiver through the fake port (FR-8, FR-17).
    for (const part of PARTS) {
      change(q<HTMLInputElement>(root, `#duration-${part}`), String(SARA[part]));
      run({ type: 'setDuration', at: NOW, part, weeks: SARA[part] });
    }
    const field = q<HTMLInputElement>(root, '#adviser-question');
    field.focus();
    field.value = QUESTION;
    q(root, '[data-action="ask"]').click();
    await settle();
    expect(adviser.ask).toHaveBeenCalledTimes(1);
    expect(adviser.ask).toHaveBeenCalledWith(expect.objectContaining({ question: QUESTION }));
    const replies = [...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li')];
    expect(replies.at(-1)?.querySelector('.adviser-message-text')?.textContent).toBe(MODEL_ANSWER);
    q(root, '[data-action="scheduleNext"]').click();
    leave('tidsplan');
    seen(root);

    // Risiko og reserve: the wind risk reduced, the rest accepted, a 2-week / 4 MNOK reserve (FR-10 to FR-12).
    for (const cr of knownRisks({ floors: 7, system: 'steel' })) {
      // E2 is wind stopping the crane.
      const response: Response = cr.risk.id === 'E2' ? 'reduce' : 'accept';
      change(q<HTMLInputElement>(root, `input[data-risk="${cr.risk.id}"][value="${response}"]`));
      run({ type: 'setResponse', at: NOW, risk: cr.risk.id, response });
    }
    change(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    change(q<HTMLInputElement>(root, '#reserve-cost'), '4');
    run({ type: 'setReserveWeeks', at: NOW, weeks: 2 });
    run({ type: 'setReserveCost', at: NOW, cost: 4_000_000 });
    q(root, '[data-action="riskNext"]').click();
    leave('risiko');
    seen(root);

    // Legg frem: she approves with the frame warning still open (FR-13).
    q(root, '[data-action="approve"]').click();
    q(root, '[data-action="confirmApprove"]').click();
    run({ type: 'approvePlan', at: NOW });
    decisions++;
    const approval = shadow.log.find(e => e.kind === 'planApproved');
    const open = approval?.kind === 'planApproved' ? approval.openWarnings : [];
    // R9 on the frame: her estimate is far below comparable projects.
    expect(open, openStep(root)).toContain('R9:frame');

    // Gjennomføring: the clock plays, every event is decided with its first option, the path comparison is
    // closed with "Fortsett byggingen" (FR-18 to FR-22).
    q(root, '[data-action="startRun"]').click();
    run({ type: 'startRun', at: NOW });
    seen(root);
    clock.tick(2);
    let events = 0;
    for (let guard = 0; guard < 50 && pendingEvent(shadow) !== null; guard++) {
      if (!root.querySelector('.event-card')) q(root, '[data-action="skipToEvent"]').click();
      const card = deriveCard(shadow, params.S32.value.start);
      if (!card) throw new Error(`The shadow has no card where the app stopped (open step: ${openStep(root)})`);
      const option = card.rows[0].option.id;
      change(q<HTMLInputElement>(root, `input[data-input="eventOption"][value="${option}"]`));
      q(root, '[data-action="confirmChoice"]').click();
      run({
        type: 'decideEvent',
        at: NOW,
        index: card.pending.index,
        option,
        ...(option === 'hire' ? { h: params.S32.value.start } : {}),
      });
      decisions++;
      events++;
      q(root, '[data-action="continueRun"]').click();
      clock.tick(1);
    }
    expect(events, openStep(root)).toBeGreaterThan(0);
    expect(events, openStep(root)).toBe(deriveRun(shadow, 0).run.events.length);
    // The last stretch plays to the end, where stage 3 opens.
    clock.tick(TO_THE_END);
    expect(clock.running, openStep(root)).toBe(false);
    run({ type: 'finishRun', at: NOW });
    seen(root);

    expect(stages, openStep(root)).toEqual([
      `${STAGE_LABEL} / oppdrag`,
      `${STAGE_LABEL} / konsept`,
      `${STAGE_LABEL} / tidsplan`,
      `${STAGE_LABEL} / risiko`,
      `${STAGE_LABEL} / leggFrem`,
      STAGE_LABELS.run,
      STAGE_LABELS.debrief,
    ]);
    expect(shadow.stage).toBe('debrief');

    // Debrief (story 5.4): Resultat shows the shadow engine's final figures (FR-23), and the page has its
    // sections in order.
    const f = deriveRun(shadow, END);
    expect(q(root, '[data-result="cost"] .debrief-figure').textContent).toBe(formatNokAsMnok(f.visible.cost));
    expect(q(root, '[data-result="week"] .debrief-figure').textContent).toBe(formatWeek(f.visible.week));
    expect([...root.querySelectorAll<HTMLElement>('section.debrief-section')].map(el => el.dataset.section)).toEqual([
      'resultat',
      'bro',
      'viktigst',
      'plan',
    ]);
    // Plan mot faktisk (story 5.5): one row per part, the spans as planVsActual gives them.
    const plan = planVsActual(shadow.approved!, f.run, open, f.targets);
    const section = q(root, '[data-section="plan"]');
    expect(plan.parts).toHaveLength(PARTS.length);
    for (const p of plan.parts) {
      const row = q(section, `tr[data-part="${p.part}"]`);
      const cells = [...row.querySelectorAll('td')].map(td => td.textContent);
      expect(cells.slice(0, 2)).toEqual([
        PLAN_ACTUAL.span(p.plan.start, p.plan.finish),
        PLAN_ACTUAL.span(p.actual.start, p.actual.finish),
      ]);
      expect(row.hasAttribute('data-late')).toBe(p.lateWeeks > 0);
    }
    // The warning she approved past is shown again beside what happened (UJ-1 edge, FR-13).
    const shown = [...section.querySelectorAll('[data-warning]')].map(li => li.getAttribute('data-warning'));
    expect(plan.warnings.length).toBeGreaterThan(0);
    expect(shown).toEqual(plan.warnings.map(w => w.key));

    // The 3D card got every state through the fake view.
    expect(vi.mocked(view.update).mock.calls.length).toBeGreaterThan(events);

    // The decision log: one row per decision the test made (FR-29).
    q(root, '[data-action="log"]').click();
    expect(q(root, '.dialog-title').textContent).toBe(LOG_TEXT.title);
    const rows = [...root.querySelectorAll('.log-table tbody tr')].map(tr =>
      [...tr.querySelectorAll('td')].map(td => td.textContent),
    );
    expect(rows).toHaveLength(decisions);
    expect(shadow.log).toHaveLength(decisions);
    // Each row is the shadow entry as the log content renders it: kind, order, choice and warning.
    expect(rows).toEqual(logRows(shadow.log).map(r => [...r]));
  });
});
