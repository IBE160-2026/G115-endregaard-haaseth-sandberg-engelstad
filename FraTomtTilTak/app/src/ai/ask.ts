// The one entry point for free-text questions (FR-17, AD-11, AD-12, AD-14).
// It returns a model reply that passed the figure check, or the nearest prepared answer.
// It never throws and never shows an error. It talks only to /api/adviser on the same
// site, never to Claude directly, and it holds no key.
import { type FallbackReason, NO_PREPARED_ANSWER, PREPARED_CAPTION, fallbackLine } from '../content/adviser';
import {
  ADVISER_PATH,
  CLIENT_LIMITS,
  STATUS_PATH,
  type AdviserReply,
  type AdviserRequest,
  type Fact,
  type Turn,
} from './contract';
import { calculationsOf, checkedFacts } from './calc';
import { guard } from './guard';
import { nearestPrepared, type PreparedAnswer } from './prepared';

export type { FallbackReason };

export type Answer =
  | { source: 'model'; text: string; basis: string; onTopic: boolean }
  | {
      source: 'prepared';
      text: string;
      caption: string;
      reason: FallbackReason;
      why: string;
      preparedId: string | null;
    };

export interface Question {
  step: string;
  question: string;
  /** The step's own facts: the prepared answer is rendered and checked with them. */
  facts: Fact[];
  /**
   * Story 3.14: the facts the model gets and its reply is checked with, the whole plan (`contextFactsFor`).
   * Without them the model gets `facts`.
   */
  contextFacts?: Fact[];
  history?: Turn[];
}

export interface AdviserDeps {
  fetch: typeof fetch;
  prepared: readonly PreparedAnswer[];
  playthroughId: string;
  timeoutMs?: number;
  maxCalls?: number;
}

export interface AdviserSession {
  /**
   * Whether the server answers with the model. The status route is asked once per session, on the first call
   * to `status` or `ask`; later calls share that answer (AD-14).
   */
  status(): Promise<boolean>;
  ask(q: Question): Promise<Answer>;
  /** True once this playthrough has used its calls to the model; after that every answer is prepared. */
  atLimit(): boolean;
  /** Counts for this playthrough. `discards` is the figure-check count (FR-17); no question text is kept. */
  stats(): { calls: number; discards: number };
}

/** fetch with an abort after `ms`. Rejects on timeout or network failure. */
async function fetchWithin(f: typeof fetch, url: string, init: RequestInit, ms: number): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await f(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Reads `{ live: true }`. Anything else, including Vite's HTML fallback, means not live. */
async function readLive(f: typeof fetch, ms: number): Promise<boolean> {
  try {
    const res = await fetchWithin(f, STATUS_PATH, { method: 'GET' }, ms);
    if (!res.ok) return false;
    const body: unknown = await res.json();
    return typeof body === 'object' && body !== null && (body as { live?: unknown }).live === true;
  } catch {
    return false;
  }
}

function isReply(x: unknown): x is AdviserReply {
  if (typeof x !== 'object' || x === null) return false;
  const r = x as Record<string, unknown>;
  return (
    typeof r.answer === 'string' && r.answer.length > 0 && typeof r.basis === 'string' && typeof r.onTopic === 'boolean'
  );
}

/** A prepared answer, as `createAdviser` and the window's free text (story 3.6) show it. */
export type PreparedReply = Extract<Answer, { source: 'prepared' }>;

/**
 * `p` rendered with the facts, or null when it needs a fact this step does not have or its text or basis
 * holds a figure outside the facts (AD-12).
 */
function tryRender(p: PreparedAnswer | null, facts: Fact[]): string | null {
  if (!p) return null;
  let text: string;
  try {
    text = p.render(facts);
  } catch {
    return null;
  }
  // The basis is checked too; a hand-built answer without one (api/_lib/endToEnd.test.js) is checked on its text.
  return guard(p.basis ? [text, p.basis] : [text], facts) ? text : null;
}

/**
 * The prepared answer to a question, with no network (FR-17, AD-12): the nearest answer rendered with the
 * step's facts; if it cannot be rendered or fails the figure check, the nearest among the step's own
 * answers; failing that, the fixed line. Pure, and never throws. `createAdviser` falls back to it, and the
 * window answers free text with it while there is no server.
 */
export function preparedAnswer(q: Question, answers: readonly PreparedAnswer[], reason: FallbackReason): PreparedReply {
  // The nearest answer may belong to another step and need facts this step lacks.
  let p = nearestPrepared(q.question, q.step, answers);
  let text = tryRender(p, q.facts);
  if (text === null) {
    p = nearestPrepared(
      q.question,
      q.step,
      answers.filter(a => a.step === q.step),
    );
    text = tryRender(p, q.facts);
  }
  if (text === null) p = null;
  return {
    source: 'prepared',
    text: text ?? NO_PREPARED_ANSWER,
    caption: PREPARED_CAPTION,
    reason,
    why: fallbackLine[reason],
    preparedId: p?.id ?? null,
  };
}

/** One adviser per playthrough. It asks the status route once: at Start (`status`), or else on the first question. */
export function createAdviser(deps: AdviserDeps): AdviserSession {
  const timeoutMs = deps.timeoutMs ?? CLIENT_LIMITS.timeoutMs;
  const maxCalls = deps.maxCalls ?? CLIENT_LIMITS.callsPerPlaythrough;
  let live: Promise<boolean> | null = null;
  let calls = 0;
  let discards = 0;

  const prepared = (q: Question, reason: FallbackReason): Answer => preparedAnswer(q, deps.prepared, reason);

  function status(): Promise<boolean> {
    live ??= readLive(deps.fetch, timeoutMs);
    return live;
  }

  async function ask(q: Question): Promise<Answer> {
    if (!(await status())) return prepared(q, 'offline');
    if (calls >= maxCalls) return prepared(q, 'limit');
    calls++;

    // The guard checks the reply against exactly the facts sent; a fallback uses the step's own.
    const sent = q.contextFacts ?? q.facts;
    const body: AdviserRequest = {
      v: 1,
      playthroughId: deps.playthroughId,
      step: q.step,
      question: q.question.slice(0, CLIENT_LIMITS.questionChars),
      history: (q.history ?? []).slice(-CLIENT_LIMITS.historyItems),
      facts: sent,
    };

    let res: Response;
    try {
      res = await fetchWithin(
        deps.fetch,
        ADVISER_PATH,
        { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
        timeoutMs,
      );
    } catch (err) {
      return prepared(q, err instanceof DOMException && err.name === 'AbortError' ? 'timeout' : 'unavailable');
    }
    if (res.status !== 200) return prepared(q, 'unavailable');

    let reply: unknown;
    try {
      reply = await res.json();
    } catch {
      return prepared(q, 'unavailable');
    }
    if (!isReply(reply)) return prepared(q, 'unavailable');

    // Story 3.15: a calculation the client computes the same from the sent facts counts as a figure.
    if (!guard([reply.answer, reply.basis], checkedFacts(sent, calculationsOf(reply)))) {
      discards++;
      return prepared(q, 'guard');
    }
    return { source: 'model', text: reply.answer, basis: reply.basis, onTopic: reply.onTopic };
  }

  return { status, ask, atLimit: () => calls >= maxCalls, stats: () => ({ calls, discards }) };
}
