// The quality test's runner (story 3.13): one test per row of the spec's matrix, with a fake fetch, and the
// handler wired as in api/_lib/endToEnd.test.js. No model is called.
import { describe, expect, it } from 'vitest';
import { createAdviser } from '../src/ai/ask.ts';
import { calculate } from '../src/ai/calc.ts';
import { contextFactsFor, factsFor } from '../src/ai/facts.ts';
import { formatWeek } from '../src/content/format.ts';
import { PREPARED, preparedById } from '../src/content/prepared.ts';
import { decisionsOf, pendingEvent } from '../src/engine/playthrough.ts';
import { QUESTIONS } from './questions.js';
import {
  askOne,
  fetchFor,
  JUDGE_MODEL,
  JUDGE_SCHEMA,
  judgeParams,
  modeFor,
  NO_MODE_MESSAGE,
  nextHistory,
  parseJudge,
  playthroughFor,
  requestFor,
  runState,
  shownText,
  startState,
} from './run.js';

const q1 = QUESTIONS[0];
const state = startState();
const clock = () => {
  let t = 0;
  return () => (t += 1500);
};
const okBody = answer => JSON.stringify({ answer, basis: 'Fakta: Målet for budsjett', onTopic: true });

/** A fake SDK client whose model always says `text`. */
const modelSays = text => () => ({
  beta: { messages: { create: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text }] }) } },
});

describe('requestFor', () => {
  it('has the shape createAdviser sends: v 1, the whole plan for the step, the last six turns', () => {
    const history = Array.from({ length: 8 }, (_, i) => ({ role: i % 2 ? 'adviser' : 'user', text: `t${i}` }));
    const body = requestFor(state, q1, history, 'eval-1');
    expect(body).toEqual({
      v: 1,
      playthroughId: 'eval-1',
      step: 'oppdrag',
      question: q1.question,
      history: history.slice(-6),
      facts: contextFactsFor(state, 'oppdrag'),
    });
  });

  it('keeps the history as the app does: question and shown text, six turns at most', () => {
    let h = [];
    for (let i = 0; i < 4; i++) h = nextHistory(h, `q${i}`, `a${i}`);
    expect(h.map(t => t.text)).toEqual(['q1', 'a1', 'q2', 'a2', 'q3', 'a3']);
  });
});

describe('matrix', () => {
  it('deployed: ADVISER_URL and no key POSTs to <url>/api/adviser; a non-200 is a row with its status', async () => {
    const env = { ADVISER_URL: 'https://adviser.example/' };
    expect(modeFor(env)).toBe('url');
    const seen = [];
    let status = 200;
    const fake = async (url, init) => {
      seen.push({ url, method: init.method, body: JSON.parse(init.body) });
      return new Response(status === 200 ? okBody('Målet er 171,0 MNOK.') : '{"error":502}', { status });
    };
    const f = fetchFor('url', env, { fetch: fake });
    const ok = await askOne(q1, { fetch: f, now: clock(), state, history: [], playthroughId: 'eval-1' });
    expect(seen[0]).toMatchObject({ url: 'https://adviser.example/api/adviser', method: 'POST' });
    expect(seen[0].body.v).toBe(1);
    expect(ok).toMatchObject({ status: 200, ms: 1500, unknownFigures: [] });
    expect(ok.reply?.answer).toBe('Målet er 171,0 MNOK.');

    status = 502;
    const bad = await askOne(q1, { fetch: f, now: clock(), state, history: [], playthroughId: 'eval-2' });
    expect(bad).toMatchObject({ status: 502, reply: null, unknownFigures: [] });
  });

  it('local: FTTT_API_KEY and no URL calls handleAdviser here with a fresh limiter', async () => {
    const env = { FTTT_API_KEY: 'k' };
    expect(modeFor(env)).toBe('local');
    const f = fetchFor('local', env, { makeClient: modelSays(okBody('Målet er 171,0 MNOK.')) });
    // More than the 20 calls per playthrough: a new id per question keeps the limit from stopping the run.
    for (let i = 0; i < 25; i++) {
      const a = await askOne(q1, { fetch: f, now: clock(), state, history: [], playthroughId: `eval-${i}` });
      expect(a.status).toBe(200);
    }
    // The same id twenty-one times is stopped, as on the server.
    const g = fetchFor('local', env, { makeClient: modelSays(okBody('Målet er 171,0 MNOK.')) });
    const statuses = [];
    for (let i = 0; i < 21; i++) {
      statuses.push((await askOne(q1, { fetch: g, now: clock(), state, history: [], playthroughId: 'same' })).status);
    }
    expect(statuses.at(-1)).toBe(429);
  });

  it('neither: no URL and no key gives no fetch and a one-line message', () => {
    expect(modeFor({})).toBe('none');
    expect(modeFor({ ADVISER_URL: '  ', FTTT_API_KEY: ' ' })).toBe('none');
    expect(fetchFor('none', {})).toBeNull();
    expect(NO_MODE_MESSAGE).not.toContain('\n');
  });

  it('guard miss: a figure outside the facts is named, and the history gets what the student sees', async () => {
    const f = fetchFor('local', { FTTT_API_KEY: 'k' }, { makeClient: modelSays(okBody('Typisk 14 uker.')) });
    const a = await askOne(q1, { fetch: f, now: clock(), state, history: [], playthroughId: 'eval-1' });
    expect(a.status).toBe(200);
    expect(a.unknownFigures).toEqual([14]);
    const shown = shownText(q1, a);
    expect(shown).not.toContain('14 uker');
    expect(shown.length).toBeGreaterThan(0);
  });
});

describe('calculations (story 3.15)', () => {
  it('a calculation the client computes the same is not flagged, and the judge gets it as a fact', async () => {
    const facts = contextFactsFor(state, q1.step);
    const [a, b] = facts.filter(f => /^\d[\d\s,]*\sMNOK$/.test(f.value));
    const calc = calculate({ op: 'difference', facts: [a.id, b.id] }, facts);
    if (!calc.ok) throw new Error(calc.error);
    const reply = { answer: `Forskjellen er ${calc.result}.`, basis: 'Utregning', onTopic: true };
    const calculations = [{ op: 'difference', facts: [a.id, b.id], result: calc.result }];
    const f = async () => new Response(JSON.stringify({ ...reply, calculations }), { status: 200 });
    const asked = await askOne(q1, { fetch: f, now: clock(), state, history: [], playthroughId: 'eval-c' });
    expect(asked.unknownFigures).toEqual([]);
    expect(asked.facts.at(-1)).toEqual({ id: 'calc.0', label: 'Utregning', value: calc.result });
  });
});

describe('stage 2 (story 3.14)', () => {
  const stage2 = QUESTIONS.filter(q => q.step === 'bygging');

  it('runs on the approved suggested plan with its first event decided, asked at that week', () => {
    const { state: s2, week } = runState();
    expect(s2.stage).toBe('run');
    expect(s2.approved).not.toBeNull();
    expect(decisionsOf(s2)[0]).not.toBeNull();
    expect(pendingEvent(s2)?.index ?? null).not.toBe(0);
    expect(week).toBeGreaterThan(0);
    expect(playthroughFor('bygging')).toEqual(runState());
    expect(playthroughFor('oppdrag')).toEqual({ state, week: 0 });
  });

  it('a bygging row sends the run facts at its week', () => {
    const { state: s2, week } = runState();
    const body = requestFor(s2, stage2[0], [], 'eval-29', week);
    expect(body.step).toBe('bygging');
    expect(body.facts.find(f => f.id === 'runWeek')?.value).toBe(formatWeek(week));
  });

  it('a discarded bygging reply shows a prepared answer from the run facts', async () => {
    const { state: s2, week } = runState();
    const q = stage2[1];
    const f = fetchFor('local', { FTTT_API_KEY: 'k' }, { makeClient: modelSays(okBody('Typisk 9999 uker.')) });
    const a = await askOne(q, { fetch: f, now: clock(), state: s2, week, history: [], playthroughId: 'eval-30' });
    expect(a.unknownFigures).toEqual([9999]);
    expect(a.stepFacts).toEqual(factsFor(s2, 'bygging', week));
    expect(shownText(q, a)).not.toContain('9999');
    expect(shownText(q, a).length).toBeGreaterThan(0);
  });
});

describe('judge', () => {
  it('reads a judgement and rejects anything else', () => {
    const j = { contradictsFacts: false, choosesForStudent: false, unbackedSource: true, teaches: true, note: 'x' };
    const res = text => ({ stop_reason: 'end_turn', content: [{ type: 'text', text }] });
    expect(parseJudge(res(JSON.stringify(j)))).toEqual(j);
    expect(parseJudge(res('{"teaches":true}'))).toBeNull();
    expect(parseJudge({ stop_reason: 'refusal', content: [] })).toBeNull();
  });
});

describe('parity with the app', () => {
  it.each([
    ['stage 1', q1],
    ['stage 2', QUESTIONS[28]],
  ])('%s: sends the body createAdviser sends with the facts the adviser window gives it', async (_, q) => {
    const history = Array.from({ length: 8 }, (_, i) => ({ role: i % 2 ? 'adviser' : 'user', text: `t${i}` }));
    const { state: s, week } = playthroughFor(q.step);
    let sent = null;
    const fake = async (url, init) => {
      if (url === '/api/adviser/status') return new Response('{"live":true}', { status: 200 });
      sent = JSON.parse(init.body);
      return new Response(okBody('Målet er 171,0 MNOK.'), { status: 200 });
    };
    const adviser = createAdviser({ fetch: fake, prepared: PREPARED, playthroughId: 'eval-1' });
    // As src/ui/adviser.ts asks: the step's own facts for a fallback, the whole plan for the model.
    const facts = factsFor(s, q.step, week);
    await adviser.ask({
      step: q.step,
      question: q.question,
      facts,
      contextFacts: contextFactsFor(s, q.step, week),
      history,
    });
    expect(sent).toEqual(requestFor(s, q, history, 'eval-1', week));
  });
});

describe('askOne failures', () => {
  const ask = (fetch, timeoutMs) =>
    askOne(q1, { fetch, now: clock(), state, history: [], playthroughId: 'eval-1', timeoutMs });

  it('no answer in time is a timeout', async () => {
    const hang = (_url, init) =>
      new Promise((_, reject) =>
        init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))),
      );
    expect(await ask(hang, 20)).toMatchObject({ status: 'timeout', reply: null });
  });

  it('a rejected fetch is a network failure', async () => {
    const down = async () => {
      throw new TypeError('fetch failed');
    };
    expect(await ask(down)).toMatchObject({ status: 'network', reply: null });
  });

  it('a 200 without a usable reply is a bad reply', async () => {
    const empty = async () => new Response('{"answer":""}', { status: 200 });
    expect(await ask(empty)).toMatchObject({ status: 'bad reply', reply: null, unknownFigures: [] });
  });
});

describe('shownText', () => {
  it('a clean reply shows the model answer', async () => {
    const f = fetchFor('local', { FTTT_API_KEY: 'k' }, { makeClient: modelSays(okBody('Målet er 171,0 MNOK.')) });
    const a = await askOne(q1, { fetch: f, now: clock(), state, history: [], playthroughId: 'eval-1' });
    expect(shownText(q1, a)).toBe('Målet er 171,0 MNOK.');
  });

  it('a discarded reply shows the prepared answer the app would show', async () => {
    const q = { ...q1, question: 'Hva er målene?' };
    const f = fetchFor('local', { FTTT_API_KEY: 'k' }, { makeClient: modelSays(okBody('Typisk 14 uker.')) });
    const a = await askOne(q, { fetch: f, now: clock(), state, history: [], playthroughId: 'eval-1' });
    expect(a.unknownFigures).toEqual([14]);
    expect(shownText(q, a)).toBe(preparedById('oppdrag-maal')?.render(a.stepFacts));
  });
});

describe('judgeParams', () => {
  it('asks the judge model with the schema, the facts, the question, the answer and the basis', () => {
    const facts = [{ id: 'cost', label: 'Målet for budsjett', value: '171,0 MNOK' }];
    const p = judgeParams(facts, 'Hva koster det?', { answer: 'Svaret', basis: 'Grunnlaget', onTopic: true });
    expect(p.model).toBe(JUDGE_MODEL);
    expect(p.output_config.format).toEqual({ type: 'json_schema', schema: JUDGE_SCHEMA });
    const content = p.messages[0].content;
    for (const s of ['Målet for budsjett: 171,0 MNOK', 'Hva koster det?', 'Svaret', 'Grunnlaget']) {
      expect(content).toContain(s);
    }
  });
});
