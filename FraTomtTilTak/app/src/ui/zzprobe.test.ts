// @vitest-environment jsdom
// Story 6.2: the edge flows as click flows. Flow 2 (UJ-1 edge): Sara approves a plan Rådgiver warned against, and
// the warning goes from the approval dialog to the log and back in the debrief. And the no-key path (FR-17, NFR-1):
// with no key, or a port that fails or times out, Rådgiver answers from prepared answers and nothing looks broken.
// The port is `fetch` under the real createAdviser, so the client's own fallback is what runs.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  change,
  END,
  fakeClock,
  mount,
  openStep,
  playRun,
  q,
  type Shadow,
  settle,
  shadowOf,
  slide,
} from '../../test/flowHarness';
import { createAdviser } from '../ai/ask';
import { STATUS_PATH } from '../ai/contract';
import { ADVISER, NO_PREPARED_ANSWER, PREPARED_LABEL } from '../content/adviser';
import { pastWarningText } from '../content/debriefPlan';
import { logRows, warningLabel } from '../content/decisionLog';
import { STAGE_LABELS } from '../content/execution';
import { PREPARED } from '../content/prepared';
import { warningText } from '../content/present';
import { PARTS, referenceDurations, estimateWarning } from '../engine/concept';
import type { Part } from '../engine/data/params';
import { planVsActual } from '../engine/debrief/planActual';
import { warn } from '../engine/adviser/warn';
import { deriveRun } from '../engine/derive';
import { knownRisks } from '../engine/risks';
import type { AppDeps } from './app';

const SEED = 115;
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const CONCEPT = { floors: 7, system: 'steel' } as const;
/** A short client timeout (ms), so a hanging port is cut at once. */
const SHORT = 20;

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

/** What the POST to the adviser route does: answer is never reached in these flows. */
type Post = 'unused' | 'fails' | 'hangs';

/** A fake port: the status route says `live`; a POST fails, hangs until the client aborts it, or must not happen. */
function fakeFetch(live: boolean, post: Post) {
  return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    if (String(url) === STATUS_PATH) return json({ live });
    if (post === 'fails') throw new TypeError('Failed to fetch');
    if (post === 'hangs')
      return new Promise<Response>((_, reject) =>
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))),
      );
    throw new Error(`No POST expected without a key: ${String(url)}`);
  });
}

function depsWith(f: ReturnType<typeof fakeFetch>, clock = fakeClock(), timeoutMs?: number): AppDeps {
  return {
    now: () => NOW,
    seed: () => SEED,
    clock,
    adviser: () =>
      createAdviser({ fetch: f as unknown as typeof fetch, prepared: PREPARED, playthroughId: 't', timeoutMs }),
    save: vi.fn(),
  };
}

/** The adviser window's messages, last one last. */
const messages = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>('[data-region="adviser-messages"] > li'),
];
const last = (root: HTMLElement) => messages(root).at(-1)!;
const textOf = (li: HTMLElement) => li.querySelector('.adviser-message-text')?.textContent ?? '';
/** Words that would make the no-key path look broken. */
const BROKEN = /error|feilet|feilmelding|noe gikk galt|undefined|NaN|\[object/i;

function askFree(root: HTMLElement, question: string) {
  const field = q<HTMLInputElement>(root, '#adviser-question');
  field.focus();
  field.value = question;
  q(root, '[data-action="ask"]').click();
}

/** Stage 1 to the approval dialog (`at` runs on each step before it is left) with `estimates`: 7 floors, steel, every risk accepted, a 4-week / 3 MNOK reserve. */
async function planned(root: HTMLElement, shadow: Shadow, estimates: Record<Part, number>, at: () => void) {
  q(root, '[data-action="start"]').click();
  // The status route answers first, as it does before a student reads the meeting.
  await settle();
  at();
  q(root, '[data-action="meetingSkip"]').click();
  shadow.leave('oppdrag');
  slide(root, CONCEPT.floors);
  shadow.run({ type: 'setFloors', at: NOW, floors: CONCEPT.floors });
  change(q<HTMLInputElement>(root, `input[data-input="system"][value="${CONCEPT.system}"]`));
  shadow.run({ type: 'setSystem', at: NOW, system: CONCEPT.system });
  at();
  q(root, '[data-action="conceptNext"]').click();
  shadow.leave('konsept');
  for (const part of PARTS) {
    change(q<HTMLInputElement>(root, `#duration-${part}`), String(estimates[part]));
    shadow.run({ type: 'setDuration', at: NOW, part, weeks: estimates[part] });
  }
  at();
  q(root, '[data-action="scheduleNext"]').click();
  shadow.leave('tidsplan');
  for (const cr of knownRisks(CONCEPT)) {
    change(q<HTMLInputElement>(root, `input[data-risk="${cr.risk.id}"][value="accept"]`));
    shadow.run({ type: 'setResponse', at: NOW, risk: cr.risk.id, response: 'accept' });
  }
  change(q<HTMLInputElement>(root, '#reserve-weeks'), '4');
  change(q<HTMLInputElement>(root, '#reserve-cost'), '3');
  shadow.run({ type: 'setReserveWeeks', at: NOW, weeks: 4 });
  shadow.run({ type: 'setReserveCost', at: NOW, cost: 3_000_000 });
  at();
  q(root, '[data-action="riskNext"]').click();
  shadow.leave('risiko');
  at();
  q(root, '[data-action="approve"]').click();
}

/** The reference durations, rounded: an estimate Rådgiver does not warn about. */
const reference = referenceDurations(CONCEPT);
const onReference = Object.fromEntries(PARTS.map(p => [p, Math.round(reference[p])])) as Record<Part, number>;

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('story 6.2 Flow 2: a plan approved against a warning', () => {
  it('the dialog lists the warning, the log holds it, and the debrief shows it beside what happened', async () => {
    // Sara keeps the frame about 30 % below the reference; the other parts are on it.
    const estimates = { ...onReference, frame: Math.round(reference.frame * 0.7) };
    expect(estimateWarning(estimates.frame, reference.frame)).toBe(true);
    for (const p of PARTS) if (p !== 'frame') expect(estimateWarning(estimates[p], reference[p]), p).toBe(false);
    const clock = fakeClock();
    const root = mount(depsWith(fakeFetch(false, 'unused'), clock), SEED);
    const shadow = shadowOf(SEED, NOW);
    await planned(root, shadow, estimates, () => undefined);

    // The approval dialog lists every open warning as warn() gives it, the frame's among them.
    const open = warn(shadow.state);
    expect(
      open.map(w => `${w.ruleId}:${w.subject}`),
      openStep(root),
    ).toContain('R9:frame');
    const listed = [...root.querySelectorAll('.dialog-warnings li')].map(li => li.textContent);
    expect(listed).toEqual(open.map(warningText));
    q(root, '[data-action="confirmApprove"]').click();
    shadow.approve();

    playRun(root, clock, shadow, NOW);
    expect(q(root, '.project-stage').textContent).toBe(STAGE_LABELS.debrief);

    // The log: the approval row's Varsel names the frame warning, and every row is the shadow's.
    q(root, '[data-action="log"]').click();
    const rows = [...root.querySelectorAll('.log-table tbody tr')].map(tr =>
      [...tr.querySelectorAll('td')].map(td => td.textContent),
    );
    expect(rows).toEqual(logRows(shadow.state.log).map(r => [...r]));
    const approvedAt = shadow.state.log.findIndex(e => e.kind === 'planApproved');
    expect(rows[approvedAt][4]).toContain(warningLabel('R9:frame'));
    q(root, '[data-action="closeLog"]').click();

    // The debrief: Plan mot faktisk shows the warning again beside what happened.
    const approval = shadow.state.log[approvedAt];
    const f = deriveRun(shadow.state, END);
    const plan = planVsActual(
      shadow.state.approved!,
      f.run,
      approval.kind === 'planApproved' ? approval.openWarnings : [],
      f.targets,
    );
    const frame = plan.warnings.find(w => w.key === 'R9:frame');
    expect(frame?.kind).toBe('estimate');
    const shown = q(root, '[data-section="plan"] [data-warning="R9:frame"]');
    expect(shown.textContent).toBe(pastWarningText(frame!));
    await settle();
  });
});

describe('story 6.2 no key: prepared answers everywhere, and nothing looks broken', () => {
  it('with status live: false, a chip and free text at every stage get prepared answers, and only the status is fetched', async () => {
    const f = fakeFetch(false, 'unused');
    const clock = fakeClock();
    const root = mount(depsWith(f, clock), SEED);
    const shadow = shadowOf(SEED, NOW);
    const checked: string[] = [];

    /** One chip and one free-text question at the open stage, each answered from prepared answers. */
    const check = () => {
      const where = openStep(root);
      const caption = q(root, '[data-region="adviser-status"]');
      expect(caption.hidden, where).toBe(false);
      expect(caption.textContent, where).toBe(ADVISER.status);
      const chip = q(root, '[data-region="adviser-chips"] [data-action="chip"]');
      chip.click();
      expect(last(root).dataset.kind, where).toBe('svar');
      expect(textOf(last(root)), where).not.toBe('');
      // The chip's own question as free text: the nearest prepared answer, captioned "Forberedt svar".
      askFree(root, chip.textContent ?? '');
      expect(last(root).dataset.prepared, where).toBe('true');
      expect(last(root).querySelector('.adviser-message-label')?.textContent, where).toBe(PREPARED_LABEL);
      expect(textOf(last(root)), where).not.toBe(NO_PREPARED_ANSWER);
      expect(q(root, '[data-region="adviser"]').textContent, where).not.toMatch(BROKEN);
      checked.push(where);
    };

    await planned(root, shadow, onReference, check);
    q(root, '[data-action="confirmApprove"]').click();
    shadow.approve();
    playRun(root, clock, shadow, NOW, check);
    check();

    expect(checked.map(c => c.split(' / ').at(-1))).toEqual([
      'oppdrag',
      'konsept',
      'tidsplan',
      'risiko',
      'leggFrem',
      STAGE_LABELS.run,
      STAGE_LABELS.debrief,
    ]);
    const urls = f.mock.calls.map(([url]) => String(url));
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every(u => u === STATUS_PATH)).toBe(true);
  });
});

describe('story 6.2 a port that fails or times out', () => {
  /** Konsept open, one free-text question asked; resolves once "Rådgiver skriver …" is gone. */
  async function replyOn(post: Post, live: boolean): Promise<HTMLElement> {
    const ff = fakeFetch(live, post); const root = mount(depsWith(ff, fakeClock(), SHORT), SEED);
    q(root, '[data-action="start"]').click();
    await settle();
    q(root, '[data-action="meetingSkip"]').click();
    const chip = q(root, '[data-region="adviser-chips"] [data-action="chip"]');
    askFree(root, chip.textContent ?? '');
    const typing = q(root, '[data-region="adviser-typing"]');
    // The client's timeout is real time (`SHORT`); the hanging port is aborted by it.
    for (let i = 0; i < 40 && !typing.hidden; i++) await new Promise(r => setTimeout(r, SHORT));
    expect(typing.hidden, `${post}: still typing`).toBe(true);
    expect(q(root, '[data-region="adviser"]').textContent, post).not.toMatch(BROKEN);
    console.log('CALLS', post, live, ff.mock.calls.map(c=>String(c[0])).join(','));
    return last(root);
  }

  it('a failing POST gives the same prepared reply as no key', async () => {
    const offline = await replyOn('unused', false);
    const failed = await replyOn('fails', true);
    expect(failed.dataset.prepared).toBe('true');
    expect(failed.outerHTML).toBe(offline.outerHTML);
  });

  it('a POST that never answers is cut by the client timeout and gives the same prepared reply', async () => {
    const offline = await replyOn('unused', false);
    const timedOut = await replyOn('hangs', true);
    expect(timedOut.dataset.prepared).toBe('true');
    expect(timedOut.outerHTML).toBe(offline.outerHTML);
  });
});
