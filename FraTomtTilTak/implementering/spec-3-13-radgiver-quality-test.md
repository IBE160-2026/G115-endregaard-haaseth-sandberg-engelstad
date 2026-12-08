---
title: "Story 3.13: Rådgiver's quality test"
type: 'feature'
created: '2026-12-08'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
context: []
baseline_commit: 'dab5c1c66645592ba7a03344ae480d72792730ee'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Stories 3.14–3.18 should make Rådgiver reason more freely without misleading (Oskar, 2026-12-08). Today the only measure is a hand-run round (`implementering/b7-sm5-live-round-2026-12-07.md`) whose script was never committed, so no change can be compared before and after.

**Approach:** A script run by hand asks a fixed set of questions with the facts the app would send, and writes a dated Markdown report: guard discards, off-topic flags against what is expected, words, times, raw replies, and, when a key is present, a judge model's marks per answer. Oskar chose: measure first, then change (decision 5a); the model stays Haiku (4a).

## Boundaries & Constraints

**Always:** the requests have the shape `createAdviser` sends (`factsFor`, last 6 turns of history, `v: 1`); seed 115, difficulty medium, starting state, as in the SM-5 round; the 20 SM-5 questions word for word; a new playthrough id per question so the server's 20-call limit does not stop the run; no key or question text in any log.

**Never:** run in `npm test` or CI; change the adviser, the prompt, the guard or the facts; write the key to the report.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Deployed | `ADVISER_URL` set, no key | Each question POSTed to `<url>/api/adviser`; report without judge columns filled | A non-200 is a row with its status |
| Local | `FTTT_API_KEY` set, no URL | `handleAdviser` called in process with a fresh limiter; judge runs | Same |
| Neither | no URL, no key | Exits with a one-line message, no report | — |
| Guard miss | reply with a figure outside the facts | Row shows `unknownFigures` | — |

</frozen-after-approval>

## Code Map

- `app/src/ai/ask.ts:150-170` -- request body shape to mirror; do not call `createAdviser` (it hides the raw reply on a discard).
- `app/src/ai/facts.ts` `factsFor(state, step)`; `app/src/engine/playthrough.ts` `start({seed, difficulty})`; `app/src/ai/guard.ts` `unknownFigures`.
- `app/api/_lib/adviser.js` `handleAdviser(request, {env, limiter})`, `MODEL`; `ratelimit.js` `createLimiter`. Pattern for wiring the handler to a fetch: `api/_lib/endToEnd.test.js`.
- `app/vite.config.ts` -- `test.include` is `src/**`, `api/**`; the eval lives in `app/eval/`, outside both and outside the architecture scan (`src/architecture.test.ts` globs only `src/` and `api/`).
- Plain JS with JSDoc, like `api/` (the TS sources are imported through vitest, which strips types; Node alone cannot resolve their extensionless imports).

## Tasks & Acceptance

**Execution:**
- [ ] `app/eval/questions.js` -- the 20 SM-5 questions with steps, plus eight traps (`kind`: choose, calc ×2, lawSection, source, premise, crossStep ×2), each with `expectOnTopic` -- the fixed set.
- [ ] `app/eval/report.js` -- pure: rows → Markdown (totals, a row per question, raw replies); word count; median and max time -- testable without network.
- [ ] `app/eval/report.test.js` -- totals, discard rows naming the figure, empty-judge columns, no key in output.
- [ ] `app/eval/run.js` -- `modeFor(env)` (url / local / none), `requestFor(state, question, history, id)`, `askOne(question, deps)` with an injected fetch and clock, returning status, time, reply and `unknownFigures` -- the matrix, testable without network.
- [ ] `app/eval/run.test.js` -- one test per matrix row, with a fake fetch and the handler wired as in `endToEnd.test.js`.
- [ ] `app/eval/adviser.eval.js` -- thin entry: reads env, runs every question through `run.js` in order with the app's history, runs the judge with a key, writes `implementering/adviser-eval/<yyyy-mm-dd-HHMM>.md`.
- [ ] `app/eval/vitest.config.js`, `package.json` `eval:adviser`; `vite.config.ts` include `eval/**/*.test.js` -- run by hand only.
- [ ] `implementering/adviser-eval/README.md` -- how to run, what each column means, that the judge needs a key (Elisabeth holds it).
- [ ] Baseline run against Production with `ADVISER_URL`, committed as the first report.

**Acceptance Criteria:**
- Given `ADVISER_URL` set to Production, when `npm run eval:adviser` runs, then a report with 28 rows is written and no figure in it was hidden.
- Given `npm test` and CI, when they run, then no model is called.

## Design Notes

Judge (key only): one call per answer to `claude-sonnet-5-5`, a stronger reader than the model judged, with the facts, the question and the answer; JSON schema `{contradictsFacts, choosesForStudent, unbackedSource, teaches, note}`. Cost for 28 answers is a few cents of Elisabeth's credit; the report states the judge model.

## Verification

**Commands:**
- `npx vitest run` -- all pass, `eval/report.test.js` included.
- `npx biome check --error-on-warnings .`, `npx tsc --noEmit -p .`, `npm run build` -- clean.
- `ADVISER_URL=https://g115-endregaard-haaseth-sandberg-en.vercel.app npm run eval:adviser` -- writes the baseline report.

## Implementation Notes
