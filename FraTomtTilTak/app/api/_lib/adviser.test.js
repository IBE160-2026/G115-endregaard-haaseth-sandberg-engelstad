// Server function tests (FR-17, AD-19). No key, no network: the model call is a fake.
import Anthropic from '@anthropic-ai/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MODEL, createClient, echoable, handleAdviser, handleStatus } from './adviser.js';
import { LIMITS } from './contract.js';
import { createLimiter } from './ratelimit.js';

const FAKE_KEY = 'sk-test-not-a-real-key-123';
const env = { FTTT_API_KEY: FAKE_KEY };

const validBody = (over = {}) => ({
  v: 1,
  playthroughId: 'p-1',
  step: 'estimate',
  question: 'Hvorfor tar rammen så lang tid?',
  history: [],
  facts: [{ id: 'frameWeeks', label: 'Råbygg, sammenlignbare prosjekter', value: '18 uker' }],
  ...over,
});

const post = (body, headers = {}) =>
  new Request('https://example.test/api/adviser', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.0.1', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const modelResponse = (reply, stop_reason = 'end_turn') => ({
  stop_reason,
  content: [{ type: 'text', text: JSON.stringify(reply) }],
});

function fakeClient(result) {
  const create = vi.fn(async () => {
    if (result instanceof Error) throw result;
    return result;
  });
  return { create, makeClient: () => ({ beta: { messages: { create } } }) };
}

const okReply = {
  answer: 'Sammenlignbare prosjekter brukte 18 uker på råbygget.',
  basis: 'Råbygg, sammenlignbare prosjekter',
  onTopic: true,
};

afterEach(() => vi.restoreAllMocks());

describe('without a key', () => {
  it('status says live: false', async () => {
    const res = handleStatus({ env: {} });
    expect(await res.json()).toEqual({ live: false });
  });

  it('an empty key counts as missing', async () => {
    expect(await handleStatus({ env: { FTTT_API_KEY: '  ' } }).json()).toEqual({ live: false });
  });

  it('POST answers 503 and never builds a client', async () => {
    const makeClient = vi.fn();
    const res = await handleAdviser(post(validBody()), { env: {}, makeClient });
    expect(res.status).toBe(503);
    expect(makeClient).not.toHaveBeenCalled();
  });
});

describe('with a key and a fake client', () => {
  it('status says live: true and does not reveal the key', async () => {
    const text = await handleStatus({ env }).text();
    expect(JSON.parse(text)).toEqual({ live: true });
    expect(text).not.toContain(FAKE_KEY);
  });

  it('returns { answer, basis, onTopic } with 200, using claude-sonnet-5-5 with the default fallback', async () => {
    const fake = fakeClient(modelResponse(okReply));
    const res = await handleAdviser(post(validBody()), { env, makeClient: fake.makeClient, limiter: createLimiter() });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(okReply);
    const params = fake.create.mock.calls[0][0];
    expect(params.model).toBe('claude-sonnet-5-5');
    expect(MODEL).toBe('claude-sonnet-5-5');
    expect(params.betas).toEqual(['server-side-fallback-2026-07-01']);
    expect(params.fallbacks).toBe('default');
    expect(params.output_config.effort).toBe('medium');
    expect(params.max_tokens).toBeGreaterThanOrEqual(8000);
    expect(params.output_config.format.type).toBe('json_schema');
    expect(params.messages[0].content).toContain('18 uker');
  });

  it('the real client is built with a 30 s timeout and no retries', () => {
    const client = createClient(FAKE_KEY);
    expect(client.timeout).toBe(30_000);
    expect(client.maxRetries).toBe(0);
  });

  it('passes a reply with a wrong figure through unchanged: the client guard discards it', async () => {
    const wrong = { ...okReply, answer: 'Sammenlignbare prosjekter brukte 12 uker.' };
    const fake = fakeClient(modelResponse(wrong));
    const res = await handleAdviser(post(validBody()), { env, makeClient: fake.makeClient, limiter: createLimiter() });
    expect(await res.json()).toEqual(wrong);
  });
});

describe('bad requests', () => {
  const run = req =>
    handleAdviser(req, { env, makeClient: fakeClient(modelResponse(okReply)).makeClient, limiter: createLimiter() });

  it('rejects a body over 32 KB with 413', async () => {
    const big = validBody({ history: [{ role: 'user', text: 'x'.repeat(LIMITS.bodyBytes) }] });
    expect((await run(post(big))).status).toBe(413);
  });

  it.each([
    ['not JSON', '{nope'],
    ['wrong version', validBody({ v: 2 })],
    ['empty question', validBody({ question: '  ' })],
    ['question over 500 characters', validBody({ question: 'x'.repeat(501) })],
    [
      'more than 6 history items',
      validBody({ history: Array.from({ length: 7 }, () => ({ role: 'user', text: 'hei' })) }),
    ],
    ['a fact without a value', validBody({ facts: [{ id: 'a', label: 'b' }] })],
  ])('rejects %s with 400', async (_name, body) => {
    expect((await run(post(body))).status).toBe(400);
  });
});

describe('limits', () => {
  it('answers 429 after 20 calls in one playthrough', async () => {
    const fake = fakeClient(modelResponse(okReply));
    const deps = { env, makeClient: fake.makeClient, limiter: createLimiter() };
    for (let i = 0; i < LIMITS.callsPerPlaythrough; i++) {
      expect((await handleAdviser(post(validBody()), deps)).status).toBe(200);
    }
    expect((await handleAdviser(post(validBody()), deps)).status).toBe(429);
    expect(fake.create).toHaveBeenCalledTimes(LIMITS.callsPerPlaythrough);
  });

  it('limits calls per IP across playthroughs', async () => {
    const limiter = createLimiter({ perIpPerHour: 2 });
    const deps = { env, makeClient: fakeClient(modelResponse(okReply)).makeClient, limiter };
    expect((await handleAdviser(post(validBody({ playthroughId: 'a' })), deps)).status).toBe(200);
    expect((await handleAdviser(post(validBody({ playthroughId: 'b' })), deps)).status).toBe(200);
    expect((await handleAdviser(post(validBody({ playthroughId: 'c' })), deps)).status).toBe(429);
  });
});

describe('model failures become a status, never a crash', () => {
  const headers = new Headers();
  it.each([
    ['429 from Claude', new Anthropic.RateLimitError(429, {}, 'rate limited', headers), 429],
    ['credits used up (402)', new Anthropic.PaymentRequiredError(402, {}, 'credit balance too low', headers), 502],
    ['bad key (401)', new Anthropic.AuthenticationError(401, {}, 'invalid x-api-key', headers), 502],
    ['overloaded (529)', new Anthropic.InternalServerError(529, {}, 'overloaded', headers), 502],
    ['timeout', new Anthropic.APIConnectionTimeoutError(), 504],
    ['network', new Anthropic.APIConnectionError({ message: 'down' }), 502],
    ['anything else', new Error('boom'), 502],
  ])('%s', async (_name, err, status) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await handleAdviser(post(validBody()), {
      env,
      makeClient: fakeClient(err).makeClient,
      limiter: createLimiter(),
    });
    expect(res.status).toBe(status);
    // Only the status code is logged: never the key, the question or the facts.
    for (const call of warn.mock.calls) {
      const line = call.join(' ');
      expect(line).not.toContain(FAKE_KEY);
      expect(line).not.toContain('rammen');
      expect(line).not.toContain('18 uker');
    }
  });

  it.each([
    ['a refusal', modelResponse(okReply, 'refusal'), 'stop refusal'],
    ['a cut-off reply', modelResponse(okReply, 'max_tokens'), 'stop max_tokens'],
    ['text that is not JSON', { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Hei!' }] }, 'no JSON reply'],
    ['JSON of the wrong shape', modelResponse({ answer: 'Hei' }), 'no JSON reply'],
  ])('%s gives 502 and logs only the reason', async (_name, response, reason) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await handleAdviser(post(validBody()), {
      env,
      makeClient: fakeClient(response).makeClient,
      limiter: createLimiter(),
    });
    expect(res.status).toBe(502);
    expect(warn.mock.calls).toEqual([[`[adviser] no usable reply on call 1 (${reason})`]]);
  });
});

describe('POST /api/adviser: the calculate tool (story 3.15)', () => {
  const facts = [
    { id: 'targetCost', label: 'Kostnadsmål', value: '171,0 MNOK' },
    { id: 'forecastCost', label: 'Prognose kostnad', value: '163,4 MNOK' },
  ];
  const body = () => validBody({ facts });
  const toolUse = (input, id = 'tu1') => ({
    stop_reason: 'tool_use',
    content: [{ type: 'tool_use', id, name: 'calculate', input }],
  });
  const answer = { answer: 'Prognosen er 7,6 MNOK under målet.', basis: 'Kostnadsmål, prognose', onTopic: true };
  /** A client that answers each call with the next response in turn. */
  function scripted(...responses) {
    const create = vi.fn(async () => responses.shift());
    return { create, makeClient: () => ({ beta: { messages: { create } } }) };
  }

  it('runs the calculation, sends the result back, and lists it in the reply', async () => {
    const fake = scripted(toolUse({ op: 'difference', facts: ['targetCost', 'forecastCost'] }), modelResponse(answer));
    const res = await handleAdviser(post(body()), { env, makeClient: fake.makeClient, limiter: createLimiter() });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ...answer,
      calculations: [{ op: 'difference', facts: ['targetCost', 'forecastCost'], result: '7,6 MNOK' }],
    });
    const [first, options] = fake.create.mock.calls[0];
    expect(first.tools[0].name).toBe('calculate');
    expect(first.tool_choice).toEqual({ type: 'auto' });
    expect(options.timeout).toBeLessThanOrEqual(LIMITS.modelTimeoutMs);
    const second = fake.create.mock.calls[1][0].messages;
    expect(second.at(-1)).toEqual({
      role: 'user',
      content: [{ type: 'tool_result', tool_use_id: 'tu1', content: '7,6 MNOK' }],
    });
  });

  it('a calculation that fails goes back as an error and is not listed', async () => {
    const fake = scripted(toolUse({ op: 'difference', facts: ['targetCost', 'nope'] }), modelResponse(okReply));
    const res = await handleAdviser(post(body()), { env, makeClient: fake.makeClient, limiter: createLimiter() });
    expect(await res.json()).toEqual(okReply);
    const result = fake.create.mock.calls[1][0].messages.at(-1).content[0];
    expect(result.is_error).toBe(true);
  });

  it('a model that keeps calling the tool past the rounds gives 502 (the prepared answer)', async () => {
    const call = () => toolUse({ op: 'sum', facts: ['targetCost', 'forecastCost'] });
    const fake = scripted(call(), call(), call(), call());
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await handleAdviser(post(body()), { env, makeClient: fake.makeClient, limiter: createLimiter() });
    expect(res.status).toBe(502);
    expect(fake.create).toHaveBeenCalledTimes(LIMITS.toolRounds);
    expect(warn.mock.calls).toEqual([[`[adviser] no usable reply on call ${LIMITS.toolRounds} (tool rounds)`]]);
  });

  it('the rounds share the 30 s budget: out of time before the next call gives 504', async () => {
    let t = 0;
    const now = () => t;
    const create = vi.fn(async () => {
      t += LIMITS.modelTimeoutMs; // the first call uses the whole budget
      return toolUse({ op: 'sum', facts: ['targetCost', 'forecastCost'] });
    });
    const res = await handleAdviser(post(body()), {
      env,
      now,
      makeClient: () => ({ beta: { messages: { create } } }),
      limiter: createLimiter(),
    });
    expect(res.status).toBe(504);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('after a fallback, only the fallback model’s tool call runs, and the declined turn is not echoed', async () => {
    const declined = { type: 'tool_use', id: 'old', name: 'calculate', input: { op: 'sum', facts: ['targetCost'] } };
    const afterFallback = {
      stop_reason: 'tool_use',
      content: [
        { type: 'thinking', thinking: '', signature: 's' },
        declined,
        { type: 'fallback', from: { model: 'claude-sonnet-5-5' }, to: { model: 'claude-opus-4-8' } },
        {
          type: 'tool_use',
          id: 'tu2',
          name: 'calculate',
          input: { op: 'difference', facts: ['targetCost', 'forecastCost'] },
        },
      ],
    };
    const fake = scripted(afterFallback, modelResponse(answer));
    const res = await handleAdviser(post(body()), { env, makeClient: fake.makeClient, limiter: createLimiter() });
    expect(res.status).toBe(200);
    const sent = fake.create.mock.calls[1][0].messages;
    expect(sent.at(-2).content.map(b => b.type)).toEqual(['fallback', 'tool_use']);
    expect(sent.at(-1).content).toEqual([{ type: 'tool_result', tool_use_id: 'tu2', content: '7,6 MNOK' }]);
  });
});

describe('every 502 logs its cause, never the key, the question, the facts or message text', () => {
  const headers = new Headers();
  const facts = [
    { id: 'targetCost', label: 'Kostnadsmål', value: '171,0 MNOK' },
    { id: 'forecastCost', label: 'Prognose kostnad', value: '163,4 MNOK' },
  ];
  const toolUse = () => ({
    stop_reason: 'tool_use',
    content: [
      { type: 'tool_use', id: 'tu1', name: 'calculate', input: { op: 'sum', facts: ['targetCost', 'forecastCost'] } },
    ],
  });
  /** Each call answers with the next item in turn; an Error is thrown. */
  function scripted(...items) {
    const create = vi.fn(async () => {
      const next = items.shift();
      if (next instanceof Error) throw next;
      return next;
    });
    return { create, makeClient: () => ({ beta: { messages: { create } } }) };
  }
  async function run(fake) {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await handleAdviser(post(validBody({ facts })), {
      env,
      makeClient: fake.makeClient,
      limiter: createLimiter(),
    });
    const lines = warn.mock.calls.map(call => call.join(' '));
    for (const line of lines) {
      expect(line).not.toContain(FAKE_KEY);
      expect(line).not.toContain('rammen');
      expect(line).not.toContain('MNOK');
      expect(line).not.toContain('Kostnadsmål');
      expect(line).not.toContain('secret detail');
    }
    return { status: res.status, lines };
  }

  it('an API error on call 2 logs the call, the status and the error type, not its message', async () => {
    const err = new Anthropic.BadRequestError(
      400,
      { type: 'error', error: { type: 'invalid_request_error', message: 'secret detail: Hvorfor tar rammen' } },
      'secret detail',
      headers,
    );
    const { status, lines } = await run(scripted(toolUse(), err));
    expect(status).toBe(502);
    expect(lines).toEqual(['[adviser] model call 2 failed (400 invalid_request_error)']);
  });

  it('an API error with no type, a network error and a non-API error each name the call', async () => {
    const noType = await run(scripted(new Anthropic.InternalServerError(529, undefined, 'secret detail', headers)));
    expect(noType.lines).toEqual(['[adviser] model call 1 failed (529)']);
    vi.restoreAllMocks();
    const network = await run(scripted(new Anthropic.APIConnectionError({ message: 'secret detail' })));
    expect(network.lines).toEqual(['[adviser] model call 1 failed (network)']);
    vi.restoreAllMocks();
    const other = await run(scripted(new Error('secret detail')));
    expect(other.lines).toEqual(['[adviser] model call 1 failed (unknown)']);
  });

  it.each([
    ['too many tool rounds', () => [toolUse(), toolUse(), toolUse()], 'call 3 (tool rounds)'],
    ['a refusal', () => [modelResponse(okReply, 'refusal')], 'call 1 (stop refusal)'],
    [
      'a cut-off reply after a tool round',
      () => [toolUse(), modelResponse(okReply, 'max_tokens')],
      'call 2 (stop max_tokens)',
    ],
    ['an odd stop reason', () => [{ stop_reason: 'Secret Detail!', content: [] }], 'call 1 (stop other)'],
    [
      'text that is not JSON',
      () => [{ stop_reason: 'end_turn', content: [{ type: 'text', text: 'secret detail' }] }],
      'call 1 (no JSON reply)',
    ],
    ['JSON of the wrong shape', () => [modelResponse({ answer: 'secret detail' })], 'call 1 (no JSON reply)'],
  ])('%s logs the call and the reason', async (_name, items, tail) => {
    const { status, lines } = await run(scripted(...items()));
    expect(status).toBe(502);
    expect(lines).toEqual([`[adviser] no usable reply on ${tail}`]);
  });
});

describe('echoable', () => {
  it('returns the content unchanged when no fallback happened', () => {
    const content = [{ type: 'thinking' }, { type: 'tool_use', id: 'a' }];
    expect(echoable(content)).toBe(content);
  });

  it('drops thinking and tool calls before the last fallback block, and keeps text and everything after it', () => {
    const content = [
      { type: 'thinking' },
      { type: 'text', text: 'før' },
      { type: 'tool_use', id: 'a' },
      { type: 'fallback' },
      { type: 'redacted_thinking' },
      { type: 'fallback' },
      { type: 'thinking' },
      { type: 'tool_use', id: 'b' },
    ];
    expect(echoable(content).map(b => b.type)).toEqual(['text', 'fallback', 'fallback', 'thinking', 'tool_use']);
  });
});

describe('POST /api/adviser: a refusal', () => {
  it('a refusal the whole fallback chain declined gives 502 (the prepared answer)', async () => {
    const fake = fakeClient({ stop_reason: 'refusal', content: [] });
    const res = await handleAdviser(post(validBody()), { env, makeClient: fake.makeClient, limiter: createLimiter() });
    expect(res.status).toBe(502);
  });
});
