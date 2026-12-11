// @vitest-environment jsdom
// Story 6.1: Sara's playthrough (UJ-1, EXPERIENCE Flow 1) as one click flow, from the start screen to the debrief.
// The expected figures come from a shadow playthrough: the test feeds the same commands to the engine itself, so
// nothing is read back from the app's store. The debrief is checked whole: Resultat and the sections of story 5.4,
// Plan mot faktisk (5.5), and the risks, the AI path, trust and the conclusion (5.6).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { change, END, fakeClock, mount, openStep, playRun, q, settle, shadowOf, slide } from '../../test/flowHarness';
import type { AdviserSession, Answer } from '../ai/ask';
import { blockedReason } from '../content/concept';
import { GOAL_TEXT } from '../content/debriefClose';
import { PLAN_ACTUAL } from '../content/debriefPlan';
import { LOG_TEXT, logRows } from '../content/decisionLog';
import { STAGE_LABELS } from '../content/execution';
import { formatNokAsMnok, formatWeek } from '../content/format';
import { STAGE_LABEL } from '../content/frame';
import { GOAL_ORDER } from '../content/goals';
import { warningText } from '../content/present';
import { RESPONSE_NAME } from '../content/risk';
import { warn } from '../engine/adviser/warn';
import { PARTS, zoningBreaches } from '../engine/concept';
import type { Part, Response } from '../engine/data/params';
import { planVsActual } from '../engine/debrief/planActual';
import { deriveDebrief, deriveRun } from '../engine/derive';
import { knownRisks } from '../engine/risks';
import type { AppDeps } from './app';
import type { View3d } from './scene/sceneState';
import { MAX_FLOORS_WITHIN } from './surfaces/concept';

const SEED = 115;
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
/** Sara's estimates: the frame well below comparable projects (Flow 1 step 4, kept low as in step 6). */
const SARA: Record<Part, number> = { permit: 12, ground: 10, frame: 4, envelope: 8, interior: 8, handover: 4 };
const QUESTION = 'Hvorfor tar råbygget så lang tid?';
const MODEL_ANSWER = 'Råbygget tar tid fordi hver etasje må støpes eller monteres før neste kan starte.';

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
    const shadow = shadowOf(SEED, NOW);
    const stages: string[] = [];
    const seen = (root: HTMLElement) => {
      const now = openStep(root);
      if (stages.at(-1) !== now) stages.push(now);
    };
    const root = mount(deps, SEED);

    // Start and the site-office meeting (FR-1, FR-2). The meeting shows the four learning goals the conclusion
    // judges, by the debrief's names (R1 follow-up F11).
    q(root, '[data-action="start"]').click();
    await settle();
    seen(root);
    const goalNames = (scope: string) =>
      [...root.querySelectorAll(`${scope} .goals-name`)].map(el => el.textContent?.replace(/\.$/, ''));
    const allGoals = GOAL_ORDER.map(id => GOAL_TEXT[id].name);
    expect(goalNames('.meeting-goals')).toEqual(allGoals);
    q(root, '[data-action="meetingSkip"]').click();
    shadow.leave('oppdrag');
    seen(root);
    // Skipped, the goals are still one press away in the top bar.
    q(root, '[data-action="goals"]').click();
    expect(goalNames('.dialog-goals')).toEqual(allGoals);
    q(root, '[data-action="closeGoals"]').click();
    expect(root.querySelector('.dialog-goals')).toBeNull();

    // Konsept: 8 floors is blocked with its reason, and a click on Neste changes nothing (FR-3 to FR-6).
    slide(root, 8);
    shadow.run({ type: 'setFloors', at: NOW, floors: 8 });
    const next = q(root, '[data-action="conceptNext"]');
    expect(next.getAttribute('aria-disabled')).toBe('true');
    const [breach] = zoningBreaches(shadow.state.draft.concept);
    expect(q(root, `#${next.getAttribute('aria-describedby')}`).textContent).toBe(
      blockedReason(breach, MAX_FLOORS_WITHIN),
    );
    next.click();
    expect(openStep(root)).toBe(`${STAGE_LABEL} / konsept`);
    slide(root, 7);
    shadow.run({ type: 'setFloors', at: NOW, floors: 7 });
    change(q<HTMLInputElement>(root, 'input[data-input="system"][value="steel"]'));
    shadow.run({ type: 'setSystem', at: NOW, system: 'steel' });
    expect(next.hasAttribute('aria-disabled')).toBe(false);
    q(root, '[data-action="conceptNext"]').click();
    shadow.leave('konsept');
    seen(root);

    // Tidsplan: her own estimates, and one free-text question to Rådgiver through the fake port (FR-8, FR-17).
    for (const part of PARTS) {
      change(q<HTMLInputElement>(root, `#duration-${part}`), String(SARA[part]));
      shadow.run({ type: 'setDuration', at: NOW, part, weeks: SARA[part] });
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
    shadow.leave('tidsplan');
    seen(root);

    // Risiko og reserve: the wind risk reduced, the rest accepted, a 2-week / 4 MNOK reserve (FR-10 to FR-12).
    for (const cr of knownRisks({ floors: 7, system: 'steel' })) {
      // E2 is wind stopping the crane.
      const response: Response = cr.risk.id === 'E2' ? 'reduce' : 'accept';
      change(q<HTMLInputElement>(root, `input[data-risk="${cr.risk.id}"][value="${response}"]`));
      shadow.run({ type: 'setResponse', at: NOW, risk: cr.risk.id, response });
    }
    change(q<HTMLInputElement>(root, '#reserve-weeks'), '2');
    change(q<HTMLInputElement>(root, '#reserve-cost'), '4');
    shadow.run({ type: 'setReserveWeeks', at: NOW, weeks: 2 });
    shadow.run({ type: 'setReserveCost', at: NOW, cost: 4_000_000 });
    q(root, '[data-action="riskNext"]').click();
    shadow.leave('risiko');
    seen(root);

    // Legg frem: she approves with the frame warning still open (FR-13).
    q(root, '[data-action="approve"]').click();
    // The dialog lists every open warning before she confirms.
    const listed = [...root.querySelectorAll('.dialog-warnings li')].map(li => li.textContent);
    expect(listed, openStep(root)).toEqual(warn(shadow.state).map(warningText));
    q(root, '[data-action="confirmApprove"]').click();
    shadow.approve();
    const approval = shadow.state.log.find(e => e.kind === 'planApproved');
    const open = approval?.kind === 'planApproved' ? approval.openWarnings : [];
    // R9 on the frame: her estimate is far below comparable projects.
    expect(open, openStep(root)).toContain('R9:frame');

    // Gjennomføring: the clock plays, every event is decided with its first option, the path comparison is
    // closed with "Fortsett byggingen", and the run plays to stage 3 (FR-18 to FR-22).
    const events = playRun(root, clock, shadow, NOW, () => seen(root));
    expect(events, openStep(root)).toBeGreaterThan(0);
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
    expect(shadow.state.stage).toBe('debrief');

    // Debrief (story 5.4): Resultat shows the shadow engine's final figures (FR-23), and the page has its
    // sections in order.
    const f = deriveRun(shadow.state, END);
    expect(q(root, '[data-result="cost"] .debrief-figure').textContent).toBe(formatNokAsMnok(f.visible.cost));
    expect(q(root, '[data-result="week"] .debrief-figure').textContent).toBe(formatWeek(f.visible.week));
    expect([...root.querySelectorAll<HTMLElement>('section.debrief-section')].map(el => el.dataset.section)).toEqual([
      'resultat',
      'bro',
      'viktigst',
      'plan',
      'risikoer',
      'ai',
      'tillit',
      'konklusjon',
    ]);
    // Sections 5–8 (story 5.6) show what the shadow engine computes: the risks, the AI path, the trust count
    // and one "Neste gang" per missed goal.
    const d = deriveDebrief(shadow.state);
    const riskRows = [...root.querySelectorAll<HTMLElement>('tr[data-risk]')];
    expect(riskRows.map(tr => tr.dataset.risk)).toEqual(d.risks.map(r => r.id));
    // Each row's response cell is the response she chose in stage 1 (her E2 is reduce).
    expect(riskRows.map(tr => tr.querySelectorAll('td')[0].textContent)).toEqual(
      d.risks.map(r => RESPONSE_NAME[r.response]),
    );
    expect(d.risks.find(r => r.id === 'E2')?.response).toBe('reduce');
    expect(root.querySelectorAll('tr[data-event]')).toHaveLength(d.events.length);
    expect(q(root, '[data-path="ai"] [data-cell="week"]').textContent).toContain(formatWeek(d.ai.week));
    expect(q(root, '[data-path="ai"] [data-cell="cost"]').textContent).toContain(formatNokAsMnok(d.ai.cost));
    for (const id of ['recommendations', 'followed', 'right', 'rightNotFollowed'] as const) {
      expect(q(root, `[data-trust="${id}"] dd`).textContent).toBe(String(d.trust[id]));
    }
    expect([...root.querySelectorAll<HTMLElement>('.debrief-next li')].map(li => li.dataset.goal)).toEqual(
      d.goals.filter(g => g.missed).map(g => g.id),
    );
    // Stage 1's warning count is gone from the top bar; the warnings come back in Plan mot faktisk below.
    expect(q(root, '[data-region="warnings"]').textContent).toBe('');
    // Plan mot faktisk (story 5.5): one row per part, the spans as planVsActual gives them.
    const plan = planVsActual(shadow.state.approved!, f.run, open, f.targets);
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

    // The 3D card was updated through the fake view, more often than once per event.
    expect(vi.mocked(view.update).mock.calls.length).toBeGreaterThan(events);

    // The decision log: one row per decision the test made (FR-29).
    q(root, '[data-action="log"]').click();
    expect(q(root, '.dialog-title').textContent).toBe(LOG_TEXT.title);
    const rows = [...root.querySelectorAll('.log-table tbody tr')].map(tr =>
      [...tr.querySelectorAll('td')].map(td => td.textContent),
    );
    expect(rows).toHaveLength(shadow.decisions);
    expect(shadow.state.log).toHaveLength(shadow.decisions);
    // Each row is the shadow entry as the log content renders it: kind, order, choice and warning.
    expect(rows).toEqual(logRows(shadow.state.log).map(r => [...r]));
  });
});
