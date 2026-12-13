// Client tests with a fake fetch (AD-19). No key, no network.
import { describe, expect, it, vi } from 'vitest';
import { createAdviser, preparedAnswer, type Question } from './ask';
import { CLIENT_LIMITS, type Fact } from './contract';
import { NO_PREPARED_ANSWER, PREPARED_CAPTION } from '../content/adviser';
import { start } from '../engine/playthrough';
import { factsFor } from './facts';
import { nearestPrepared, PREPARED, type PreparedAnswer } from './prepared';

const facts: Fact[] = [{ id: 'frameWeeks', label: 'Råbygg, sammenlignbare prosjekter', value: '18 uker' }];
const prepared: PreparedAnswer[] = [
  {
    id: 'reserve',
    step: 'risiko',
    question: 'Hvor stor reserve trenger jeg?',
    render: () => 'Om reserve.',
    basis: 'Grunnlag: reserveregelen.',
  },
  {
    id: 'frame',
    step: 'tidsplan',
    question: 'Hvor lang tid tar råbygget?',
    render: f => `Råbygget tok ${f[0].value}.`,
    basis: 'Grunnlag: referansene.',
  },
  {
    id: 'crew',
    step: 'tidsplan',
    question: 'Hjelper det med flere arbeidere?',
    keywords: ['mannskap'],
    render: () => 'Om mannskap.',
    basis: 'Grunnlag: mannskapet.',
  },
];
const q: Question = { step: 'tidsplan', question: 'Hvorfor tar råbygget så lang tid?', facts };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** A fake fetch: status route says `live`, the adviser route answers with `reply`. */
function fakeFetch(live: boolean, reply: () => Promise<Response> | Response) {
  return vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    if (String(url) === '/api/adviser/status') return json({ live });
    if (init?.signal?.aborted) throw new DOMException('aborted', 'AbortError');
    return reply();
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

const goodReply = {
  answer: 'Sammenlignbare prosjekter brukte 18 uker.',
  basis: 'Råbygg, sammenlignbare prosjekter',
  onTopic: true,
};

describe('createAdviser', () => {
  it('shows a model reply that passes the figure check', async () => {
    const f = fakeFetch(true, () => json(goodReply));
    const a = await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(q);
    expect(a).toEqual({ source: 'model', text: goodReply.answer, basis: goodReply.basis, onTopic: true });
  });

  it('only calls relative /api paths, never Claude directly', async () => {
    const f = fakeFetch(true, () => json(goodReply));
    await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(q);
    const urls = f.mock.calls.map(c => String(c[0]));
    expect(urls).toEqual(['/api/adviser/status', '/api/adviser']);
  });

  it('discards a reply with a deliberately wrong figure, counts it and shows the nearest prepared answer', async () => {
    const f = fakeFetch(true, () => json({ ...goodReply, answer: 'Sammenlignbare prosjekter brukte 11 uker.' }));
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p' });
    const a = await adviser.ask(q);
    expect(a).toMatchObject({
      source: 'prepared',
      reason: 'guard',
      caption: 'Forberedt svar',
      preparedId: 'frame',
      text: 'Råbygget tok 18 uker.',
    });
    // Story 3.17: the retry repeats the wrong figure, so both calls count and both replies are discarded.
    expect(adviser.stats()).toEqual({ calls: 2, discards: 2 });
  });

  describe('story 3.14: context facts', () => {
    const other: Fact = { id: 'interiorHigh', label: 'Lengste anslag, innredning', value: '12 uker' };
    const withContext: Question = { ...q, contextFacts: [...facts, other] };

    it('sends the context facts and checks the reply against them', async () => {
      const f = fakeFetch(true, () => json({ ...goodReply, answer: 'Innredningen kan ta 12 uker, råbygget 18 uker.' }));
      const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p' });
      expect(await adviser.ask(withContext)).toMatchObject({ source: 'model' });
      const post = f.mock.calls.find(c => String(c[0]) === '/api/adviser');
      const init = post?.[1] as RequestInit | undefined;
      expect(JSON.parse(String(init?.body)).facts).toEqual(withContext.contextFacts);
      // The same reply with only the step's facts is discarded: 12 is not among them.
      expect(await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(q)).toMatchObject({
        source: 'prepared',
        reason: 'guard',
      });
    });

    it('a figure in none of the context facts is discarded, and the fallback is the same as without them', async () => {
      const f = fakeFetch(true, () => json({ ...goodReply, answer: 'Typisk 9999 uker.' }));
      const a = await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(withContext);
      const b = await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(q);
      expect(a).toMatchObject({ source: 'prepared', reason: 'guard', text: 'Råbygget tok 18 uker.' });
      expect(a).toEqual(b);
    });

    it('a fallback without the model is rendered from the step facts', async () => {
      const f = fakeFetch(true, () => json({ error: 502 }, 502));
      const a = await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(withContext);
      expect(a).toEqual(preparedAnswer(q, prepared, 'unavailable'));
    });
  });

  describe('story 3.15: calculations', () => {
    const two: Fact[] = [...facts, { id: 'estimate', label: 'Ditt anslag', value: '12 uker' }];
    const ask2: Question = { ...q, facts: two };
    const diff = { op: 'difference', facts: ['frameWeeks', 'estimate'], result: '6 uker' };

    it('a reply with a difference the client computes the same is shown', async () => {
      const reply = { ...goodReply, answer: 'Råbygget tar 6 uker mer enn du anslo.', calculations: [diff] };
      const a = await createAdviser({ fetch: fakeFetch(true, () => json(reply)), prepared, playthroughId: 'p' }).ask(
        ask2,
      );
      expect(a).toMatchObject({ source: 'model', text: reply.answer });
    });

    it('a forged calculation does not let its figure through', async () => {
      const reply = { ...goodReply, answer: 'Råbygget tar 9 uker mer.', calculations: [{ ...diff, result: '9 uker' }] };
      const a = await createAdviser({ fetch: fakeFetch(true, () => json(reply)), prepared, playthroughId: 'p' }).ask(
        ask2,
      );
      expect(a).toMatchObject({ source: 'prepared', reason: 'guard' });
    });
  });

  it('discards a reply whose basis has a wrong figure', async () => {
    const f = fakeFetch(true, () => json({ ...goodReply, basis: 'Bygger på 5 prosjekter.' }));
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p' });
    expect((await adviser.ask(q)).source).toBe('prepared');
    expect(adviser.stats().discards).toBe(2); // the first reply and the retry (story 3.17)
  });

  it('with live: false, answers from prepared answers and asks the status route only once', async () => {
    const f = fakeFetch(false, () => json(goodReply));
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p' });
    expect(await adviser.ask(q)).toMatchObject({ source: 'prepared', reason: 'offline' });
    await adviser.ask(q);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('status() asks the status route once, before any question, and questions reuse it', async () => {
    const f = fakeFetch(true, () => json(goodReply));
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p' });
    expect(await adviser.status()).toBe(true);
    expect(await adviser.status()).toBe(true);
    expect(f.mock.calls.map(c => String(c[0]))).toEqual(['/api/adviser/status']);
    await adviser.ask(q);
    expect(f.mock.calls.map(c => String(c[0]))).toEqual(['/api/adviser/status', '/api/adviser']);
  });

  it('with live: false from status(), a question makes no further call', async () => {
    const f = fakeFetch(false, () => json(goodReply));
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p' });
    expect(await adviser.status()).toBe(false);
    expect(await adviser.ask(q)).toMatchObject({ source: 'prepared', reason: 'offline' });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("another step's answer that needs missing facts falls back to this step's nearest answer, never throws", async () => {
    const f = fakeFetch(false, () => json(goodReply));
    const state = start({ seed: 115, difficulty: 'medium' });
    const tidsplan: Question = {
      step: 'tidsplan',
      question: 'Hvor stor reserve?',
      facts: factsFor(state, 'tidsplan'),
    };
    // The question alone matches Risiko og reserve's answer, which needs facts Tidsplan does not have.
    expect(nearestPrepared(tidsplan.question, 'tidsplan', PREPARED)?.step).toBe('risiko');
    const a = await createAdviser({ fetch: f, prepared: PREPARED, playthroughId: 'p' }).ask(tidsplan);
    expect(a).toMatchObject({ source: 'prepared', reason: 'offline' });
    const id = a.source === 'prepared' ? a.preparedId : null;
    expect(PREPARED.find(p => p.id === id)?.step).toBe('tidsplan');
    expect(a.text).not.toBe(NO_PREPARED_ANSWER);
  });

  it('when no answer can be rendered, gives the fixed line', async () => {
    const f = fakeFetch(false, () => json(goodReply));
    const a = await createAdviser({ fetch: f, prepared: PREPARED, playthroughId: 'p' }).ask({
      step: 'tidsplan',
      question: 'Hvor stor reserve?',
      facts: [],
    });
    expect(a).toMatchObject({ source: 'prepared', text: NO_PREPARED_ANSWER, preparedId: null });
  });

  it("treats Vite's HTML fallback on the status route as not live", async () => {
    const f = vi.fn(
      async () =>
        new Response('<!doctype html><html></html>', { status: 200, headers: { 'content-type': 'text/html' } }),
    );
    const a = await createAdviser({ fetch: f as unknown as typeof fetch, prepared, playthroughId: 'p' }).ask(q);
    expect(a).toMatchObject({ source: 'prepared', reason: 'offline' });
  });

  it('treats a failing status route as not live', async () => {
    const f = vi.fn(async () => {
      throw new TypeError('network');
    });
    const a = await createAdviser({ fetch: f as unknown as typeof fetch, prepared, playthroughId: 'p' }).ask(q);
    expect(a).toMatchObject({ source: 'prepared', reason: 'offline' });
  });

  it.each([429, 502, 503, 504, 400])('falls back on status %i, with a one-line reason and no error', async status => {
    const f = fakeFetch(true, () => json({ error: status }, status));
    const a = await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(q);
    expect(a).toMatchObject({ source: 'prepared', reason: 'unavailable', caption: 'Forberedt svar' });
    if (a.source === 'prepared') expect(a.why).not.toMatch(/feil|error/i);
  });

  it('falls back on a network error', async () => {
    const f = fakeFetch(true, () => {
      throw new TypeError('network');
    });
    expect(await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(q)).toMatchObject({
      reason: 'unavailable',
    });
  });

  it('falls back on a reply of the wrong shape', async () => {
    const f = fakeFetch(true, () => json({ text: 'hei' }));
    expect(await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(q)).toMatchObject({
      reason: 'unavailable',
    });
  });

  it('falls back when the server does not answer in time', async () => {
    const f = vi.fn((url: string, init?: RequestInit) => {
      if (url === '/api/adviser/status') return Promise.resolve(json({ live: true }));
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      });
    });
    const a = await createAdviser({
      fetch: f as unknown as typeof fetch,
      prepared,
      playthroughId: 'p',
      timeoutMs: 20,
    }).ask(q);
    expect(a).toMatchObject({ source: 'prepared', reason: 'timeout' });
  });

  it('stops calling after the limit per playthrough', async () => {
    const f = fakeFetch(true, () => json(goodReply));
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p', maxCalls: 2 });
    await adviser.ask(q);
    await adviser.ask(q);
    expect(await adviser.ask(q)).toMatchObject({ source: 'prepared', reason: 'limit' });
    // One status call plus two adviser calls.
    expect(f).toHaveBeenCalledTimes(3);
    expect(adviser.stats().calls).toBe(2);
  });

  it('atLimit turns true once the calls are used, and stays false before', async () => {
    const f = fakeFetch(true, () => json(goodReply));
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p', maxCalls: 1 });
    expect(adviser.atLimit()).toBe(false);
    await adviser.ask(q);
    expect(adviser.atLimit()).toBe(true);
  });

  it('sends at most 500 characters and 6 history items', async () => {
    const f = fakeFetch(true, () => json(goodReply));
    const history = Array.from({ length: 9 }, (_, i) => ({ role: 'user' as const, text: `t${i}` }));
    await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask({ ...q, question: 'x'.repeat(900), history });
    const sent = JSON.parse(String(f.mock.calls[1][1]?.body));
    expect(sent.question).toHaveLength(500);
    expect(sent.history).toHaveLength(6);
    expect(sent.history[0].text).toBe('t3');
  });

  it('still answers when no prepared answers exist yet', async () => {
    const f = fakeFetch(false, () => json(goodReply));
    const a = await createAdviser({ fetch: f, prepared: [], playthroughId: 'p' }).ask(q);
    expect(a).toMatchObject({ source: 'prepared', preparedId: null });
    expect(a.text.length).toBeGreaterThan(0);
  });
});

describe('preparedAnswer (story 3.6)', () => {
  it('is the offline answer createAdviser gives, with no network', async () => {
    const f = fakeFetch(false, () => json(goodReply));
    const fromAdviser = await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(q);
    const direct = preparedAnswer(q, prepared, 'offline');
    expect(direct).toEqual(fromAdviser);
    expect(direct).toMatchObject({ source: 'prepared', caption: PREPARED_CAPTION, preparedId: 'frame' });
  });

  it("skips an answer whose rendered text fails the figure check, for the step's own nearest answer", () => {
    const leaky: PreparedAnswer = {
      id: 'leak',
      step: 'risiko',
      question: 'Hvor lang tid tar råbygget?',
      render: () => 'Råbygget tar 99 uker.',
      basis: 'Grunnlag: en test.',
    };
    const a = preparedAnswer(q, [leaky, prepared[2]], 'offline');
    expect(a.preparedId).toBe('crew');
    expect(a.text).toBe('Om mannskap.');
  });

  it('createAdviser offline also skips a figure-leaking answer (the check is not only in preparedAnswer)', async () => {
    const leaky: PreparedAnswer = {
      id: 'leak',
      step: 'risiko',
      question: 'Hvor lang tid tar råbygget?',
      render: () => 'Råbygget tar 99 uker.',
      basis: 'Grunnlag: en test.',
    };
    const f = fakeFetch(false, () => json(goodReply));
    const a = await createAdviser({ fetch: f, prepared: [leaky, prepared[2]], playthroughId: 'p' }).ask(q);
    expect(a).toMatchObject({ source: 'prepared', reason: 'offline', preparedId: 'crew', text: 'Om mannskap.' });
  });

  it('gives the fixed line when nothing passes, and never throws', () => {
    const throwing: PreparedAnswer = {
      ...prepared[1],
      render: () => {
        throw new Error('no fact');
      },
    };
    expect(preparedAnswer(q, [throwing], 'offline')).toMatchObject({ text: NO_PREPARED_ANSWER, preparedId: null });
    expect(preparedAnswer(q, [], 'offline')).toMatchObject({ text: NO_PREPARED_ANSWER, preparedId: null });
  });

  it.each(['oppdrag', 'konsept', 'tidsplan', 'risiko', 'leggFrem'] as const)(
    "%s: every chip question asked as free text passes the guard with the step's facts",
    step => {
      const facts = factsFor(start({ seed: 115, difficulty: 'medium' }), step);
      for (const p of PREPARED) {
        const a = preparedAnswer({ step, question: p.question, facts }, PREPARED, 'offline');
        expect(a.text).not.toBe(NO_PREPARED_ANSWER);
      }
    },
  );
});

describe('story 3.17: Rådgiver corrects itself once', () => {
  const bad = { ...goodReply, answer: 'Råbygget tar 12,5 uker.' };
  /** The adviser route answers with each reply in turn. */
  const replies = (...rs: (() => Response | Promise<Response>)[]) => fakeFetch(true, () => rs.shift()!());
  const bodies = (f: ReturnType<typeof fakeFetch>) =>
    f.mock.calls.filter(([url]) => String(url) === '/api/adviser').map(([, init]) => JSON.parse(String(init?.body)));

  it('a retry that passes the guard is shown; both calls count, one discard', async () => {
    const f = replies(
      () => json(bad),
      () => json(goodReply),
    );
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p' });
    expect(await adviser.ask(q)).toEqual({
      source: 'model',
      text: goodReply.answer,
      basis: goodReply.basis,
      onTopic: true,
    });
    expect(adviser.stats()).toEqual({ calls: 2, discards: 1 });
  });

  it('the retry sends the same question with the rejected figures and the answer', async () => {
    const f = replies(
      () => json(bad),
      () => json(goodReply),
    );
    await createAdviser({ fetch: f, prepared, playthroughId: 'p' }).ask(q);
    const [first, second] = bodies(f);
    expect(first).not.toHaveProperty('retry');
    expect(second).toEqual({ ...first, retry: { figures: ['12,5'], answer: bad.answer } });
  });

  it('a retry that fails too gives the prepared answer (guard), two calls and two discards', async () => {
    const adviser = createAdviser({
      fetch: replies(
        () => json(bad),
        () => json(bad),
      ),
      prepared,
      playthroughId: 'p',
    });
    expect(await adviser.ask(q)).toMatchObject({ source: 'prepared', reason: 'guard' });
    expect(adviser.stats()).toEqual({ calls: 2, discards: 2 });
  });

  it('a retry that times out gives the prepared answer (timeout)', async () => {
    const slow = () =>
      new Promise<Response>((_, reject) => setTimeout(() => reject(new DOMException('aborted', 'AbortError')), 5));
    const adviser = createAdviser({ fetch: replies(() => json(bad), slow), prepared, playthroughId: 'p' });
    expect(await adviser.ask(q)).toMatchObject({ source: 'prepared', reason: 'timeout' });
  });

  it('no call left: no retry, the prepared answer (guard)', async () => {
    const f = replies(() => json(bad));
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p', maxCalls: 1 });
    expect(await adviser.ask(q)).toMatchObject({ source: 'prepared', reason: 'guard' });
    expect(bodies(f)).toHaveLength(1);
    expect(adviser.stats()).toEqual({ calls: 1, discards: 1 });
  });

  it('little time left after the first call: no retry', async () => {
    let t = 0;
    const f = replies(() => {
      // The first call left less than the retry needs of the whole question's time.
      t = CLIENT_LIMITS.totalMs - CLIENT_LIMITS.retryMinMs + 1;
      return json(bad);
    });
    const adviser = createAdviser({ fetch: f, prepared, playthroughId: 'p', now: () => t });
    expect(await adviser.ask(q)).toMatchObject({ source: 'prepared', reason: 'guard' });
    expect(bodies(f)).toHaveLength(1);
  });

  it('a retry that the server rejects gives the prepared answer (unavailable)', async () => {
    const adviser = createAdviser({
      fetch: replies(
        () => json(bad),
        () => json({ error: 502 }, 502),
      ),
      prepared,
      playthroughId: 'p',
    });
    expect(await adviser.ask(q)).toMatchObject({ source: 'prepared', reason: 'unavailable' });
  });
});
