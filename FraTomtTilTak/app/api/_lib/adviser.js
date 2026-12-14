// The adviser server function (FR-17, AD-13, AD-14). It is the only code that reads
// FTTT_API_KEY or imports the Anthropic SDK. It never logs the key, the question or
// the facts. Every failure is a status code; the client then shows a prepared answer.

import Anthropic from '@anthropic-ai/sdk';
import { CALC_TOOL, calculate } from './calc.js';
import { LIMITS, parseReply, parseRequest } from './contract.js';
import { REPLY_SCHEMA, SYSTEM_PROMPT, userMessage } from './prompt.js';
import { clientIp, createLimiter } from './ratelimit.js';

/** Oskar 2026-12-13: Sonnet 5.5, after Haiku 5.5 failed both calculation questions in the 3.14 after-run. */
export const MODEL = 'claude-sonnet-5-5';

/**
 * Server-side fallback on a refusal: the API re-runs a declined request on the model Anthropic picks for the
 * refusal's category, inside the same call. A refusal the whole chain declines still ends in 502.
 */
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

/** The key, read on the server only. Empty strings count as missing. */
export function apiKey(env = process.env) {
  const key = env.FTTT_API_KEY;
  return typeof key === 'string' && key.trim() ? key.trim() : null;
}

/** A real SDK client with the fixed budget per call (LIMITS.modelTimeoutMs, 30 s) and no retries. */
export function createClient(/** @type {string} */ key) {
  return new Anthropic({ apiKey: key, timeout: LIMITS.modelTimeoutMs, maxRetries: 0 });
}

const json = (/** @type {unknown} */ body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const fail = (/** @type {number} */ status) => json({ error: status }, status);

/** A code word from the API (an error type or a stop reason), kept only if it looks like one. Never message text. */
const codeWord = (/** @type {unknown} */ word) =>
  typeof word === 'string' && /^[a-z_]{1,40}$/.test(word) ? word : 'other';

/**
 * Which call failed, with the status and the API error type: no key, no question, no facts, no message text
 * (the API error message is left out too).
 */
function logUpstream(/** @type {number} */ call, /** @type {unknown} */ err) {
  let cause = 'unknown';
  if (err instanceof Anthropic.APIError) {
    cause = err.status === undefined ? 'network' : `${err.status}`;
    if (err.type != null) cause += ` ${codeWord(err.type)}`;
  }
  console.warn(`[adviser] model call ${call} failed (${cause})`);
}

/** A 502 with no API error: which call, and why its reply could not be used (a fixed reason, no text). */
function noReply(/** @type {number} */ call, /** @type {string} */ reason) {
  console.warn(`[adviser] no usable reply on call ${call} (${reason})`);
  return fail(502);
}

/** Maps an SDK error to the status the client sees. All of them mean "use the prepared answer". */
function statusFor(/** @type {unknown} */ err) {
  if (err instanceof Anthropic.APIConnectionTimeoutError) return 504;
  if (err instanceof Anthropic.RateLimitError) return 429;
  // 402 (credits used up), 401 (bad key), 400, 5xx, network: the model is not available.
  return 502;
}

/**
 * @typedef {{
 *   env?: Record<string, string | undefined>,
 *   makeClient?: (key: string) => { beta: { messages: { create: (params: any, options?: any) => Promise<any> } } },
 *   now?: () => number,
 *   limiter?: ReturnType<typeof createLimiter>,
 * }} Deps
 */

/** GET /api/adviser/status */
export function handleStatus(/** @type {Deps} */ deps = {}) {
  return json({ live: apiKey(deps.env) !== null });
}

const defaultLimiter = createLimiter();

/**
 * The assistant turn to send back in the tool loop. After a fallback, the declined model's thinking and tool
 * calls before the last `fallback` block are left out, as the API asks; the rest is sent back unchanged.
 * @param {any[]} content
 */
export function echoable(content) {
  const boundary = content.findLastIndex(b => b?.type === 'fallback');
  if (boundary < 0) return content;
  const dropped = new Set(['thinking', 'redacted_thinking', 'tool_use', 'server_tool_use']);
  return content.filter((b, i) => i >= boundary || !dropped.has(b?.type));
}

/**
 * POST /api/adviser
 * @param {Request} request
 * @param {Deps} [deps]
 */
export async function handleAdviser(request, deps = {}) {
  const key = apiKey(deps.env);
  if (!key) return fail(503);

  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > LIMITS.bodyBytes) return fail(413);
  let text;
  try {
    text = await request.text();
  } catch {
    return fail(400);
  }
  if (new TextEncoder().encode(text).length > LIMITS.bodyBytes) return fail(413);

  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400);
  }
  const req = parseRequest(body);
  if (!req) return fail(400);

  const limiter = deps.limiter ?? defaultLimiter;
  if (!limiter.take(req.playthroughId, clientIp(request))) return fail(429);

  const client = (deps.makeClient ?? createClient)(key);
  const now = deps.now ?? Date.now;
  // Story 3.15: the whole tool loop shares the one budget; each call gets the time that is left.
  const deadline = now() + LIMITS.modelTimeoutMs;
  /** @type {any[]} */
  const messages = [{ role: 'user', content: userMessage(req) }];
  /** @type {import('./contract.js').Calculation[]} */
  const calculations = [];
  let response;
  let call = 0;
  for (let round = 0; ; round++) {
    const left = deadline - now();
    if (left <= 0) return fail(504);
    call = round + 1;
    try {
      response = await client.beta.messages.create(
        {
          model: MODEL,
          betas: [FALLBACK_BETA],
          fallbacks: 'default',
          // Thinking counts toward max_tokens, so leave room for it as well as the short JSON reply.
          max_tokens: 8000,
          system: SYSTEM_PROMPT,
          tools: [CALC_TOOL],
          tool_choice: { type: 'auto' },
          messages,
          // Medium effort for the calculation tool's multistep use; short answers within the 30 s budget.
          output_config: { effort: 'medium', format: { type: 'json_schema', schema: REPLY_SCHEMA } },
        },
        { timeout: left },
      );
    } catch (err) {
      logUpstream(call, err);
      return fail(statusFor(err));
    }
    if (response?.stop_reason !== 'tool_use') break;
    // Story 3.15: run every calculation the model asked for, answer them all in one turn, and ask again.
    if (round + 1 >= LIMITS.toolRounds) return noReply(call, 'tool rounds');
    const content = echoable(response.content ?? []);
    messages.push({ role: 'assistant', content });
    const results = content
      .filter(b => b?.type === 'tool_use')
      .map(b => {
        const out =
          b.name === CALC_TOOL.name ? calculate(b.input ?? {}, req.facts) : { ok: false, error: 'Unknown tool' };
        if (out.ok && calculations.length < LIMITS.calculations)
          calculations.push({ op: b.input.op, facts: [...b.input.facts], result: out.result });
        return out.ok
          ? { type: 'tool_result', tool_use_id: b.id, content: out.result }
          : { type: 'tool_result', tool_use_id: b.id, content: out.error, is_error: true };
      });
    messages.push({ role: 'user', content: results });
  }

  // A refusal or a cut-off reply has no usable JSON.
  if (response?.stop_reason !== 'end_turn') return noReply(call, `stop ${codeWord(response?.stop_reason ?? 'none')}`);
  const textBlock = (response.content ?? []).find(b => b?.type === 'text');
  let reply = null;
  try {
    reply = parseReply(JSON.parse(textBlock?.text ?? ''));
  } catch {
    reply = null;
  }
  if (!reply) return noReply(call, 'no JSON reply');
  return json(calculations.length ? { ...reply, calculations } : reply);
}
