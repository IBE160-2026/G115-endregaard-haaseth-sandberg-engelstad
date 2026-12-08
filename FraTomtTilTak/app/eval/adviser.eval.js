// Rådgiver's quality test (story 3.13), the entry point: `npm run eval:adviser`, run by hand only, never in
// `npm test` or CI. It asks every question in order with the history the app would keep, runs the judge
// when a key is set, and writes a dated report to implementering/adviser-eval/. The console shows only the
// question number, status and time: no key, no question text, no reply.

import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { test } from 'vitest';
import { apiKey, MODEL } from '../api/_lib/adviser.js';
import { QUESTIONS } from './questions.js';
import { metaFor, reportMarkdown } from './report.js';
import {
  askOne,
  DIFFICULTY,
  fetchFor,
  JUDGE_MODEL,
  judgeParams,
  modeFor,
  NO_MODE_MESSAGE,
  nextHistory,
  parseJudge,
  playthroughFor,
  SEED,
  shownText,
} from './run.js';

const OUT_DIR = fileURLToPath(new URL('../../implementering/adviser-eval/', import.meta.url));

const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
/** `yyyy-mm-dd-HHMM` in local time. */
const stamp = (/** @type {Date} */ d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;

function commit() {
  try {
    const head = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
    const dirty = execSync('git status --porcelain', { encoding: 'utf8' }).trim() !== '';
    return dirty ? `${head}-dirty` : head;
  } catch {
    return 'unknown';
  }
}

test('Rådgiver quality test', async () => {
  const env = process.env;
  const mode = modeFor(env);
  const f = fetchFor(mode, env);
  if (!f) {
    console.log(NO_MODE_MESSAGE);
    return;
  }
  const key = apiKey(env);
  const judge = key ? new Anthropic({ apiKey: key, maxRetries: 2, timeout: 60_000 }) : null;
  const date = new Date();
  const runId = `eval-${date.getTime().toString(36)}`;
  // Stage 1's questions on the starting state; stage 2's (story 3.14) on the run, at its first event's week.
  const plan = playthroughFor('oppdrag');
  const run = playthroughFor('bygging');

  /** @type {import('./report.js').Row[]} */
  const rows = [];
  /** @type {import('./run.js').Turn[]} */
  let history = [];
  for (const q of QUESTIONS) {
    const { state, week } = q.step === 'bygging' ? run : plan;
    const asked = await askOne(q, {
      fetch: f,
      now: () => performance.now(),
      state,
      week,
      history,
      playthroughId: `${runId}-${q.n}`,
    });
    history = nextHistory(history, q.question, shownText(q, asked));
    let judgement = null;
    let judgeFailed = false;
    if (judge && asked.reply) {
      try {
        judgement = parseJudge(await judge.messages.create(judgeParams(asked.facts, q.question, asked.reply)));
        judgeFailed = judgement === null;
      } catch (err) {
        judgeFailed = true;
        const status = err instanceof Anthropic.APIError ? (err.status ?? 'network') : 'unknown';
        console.warn(`judge failed on ${q.n} (${status})`);
      }
    }
    rows.push({ ...q, ...asked, judge: judgement, judgeFailed });
    console.log(`${q.n}/${QUESTIONS.length} ${asked.status} ${(asked.ms / 1000).toFixed(1)} s`);
  }

  const meta = metaFor(env, {
    mode,
    date,
    commit: commit(),
    adviserModel: MODEL,
    judgeModel: judge ? JUDGE_MODEL : null,
    seed: SEED,
    difficulty: DIFFICULTY,
    runWeek: run.week,
  });
  mkdirSync(OUT_DIR, { recursive: true });
  const file = `${OUT_DIR}${stamp(date)}.md`;
  writeFileSync(file, reportMarkdown(meta, rows), 'utf8');
  console.log(`Report: ${file}`);
});
