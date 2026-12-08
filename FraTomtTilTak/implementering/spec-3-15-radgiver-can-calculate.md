---
title: 'Story 3.15: Rådgiver can calculate'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: '2c44bc7fa0da73da9e4736ae0e08baebc24c97ed'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The prompt forbids every new number, because the guard accepts only figures that are in the facts. So Rådgiver cannot say "the steel option costs 7,6 MNOK more" or "the reserve is 4 % of the budget". It can only repeat the figures.

**Approach:**
- The model gets a `calculate` tool over the facts it was sent. The server computes each result and hands it back.
- The reply carries the calculations. The client computes them again with the same code, and accepts their results as figures in the guard.
- The prompt allows calculation through the tool only.

## Boundaries & Constraints

**Always:**
- **Operations:** `sum` (2–6 facts), `difference` (a − b), `share` (a as a percent of b) and `ratio` (a ÷ b).
  - Each operand is the first figure in a fact's value, named by fact id.
  - `sum` and `difference` need the same unit, meaning the text after the figure. Their result keeps that unit and the most decimals among the operands.
  - `share` gives whole percent ("4 %"). `ratio` gives one decimal ("1,3"). Numbers are formatted nb-NO, with a comma and a no-break space as thousands separator.
  - An unknown id, a fact without a figure, mixed units or division by 0 gives an error result, not a figure.
- **One calculator, two copies:** `api/_lib/calc.js` (server) and `src/ai/calc.ts` (client), as with the contract (AD-13). A parity test runs the same cases through both.
- **Server (`api/_lib/adviser.js`):** a manual tool loop with at most 3 rounds.
  - The tool is `strict` and runs with `tool_choice: auto`, keeping the JSON reply format and `effort: low`.
  - The whole loop stays inside the 7 s budget. Each call gets the time left as its timeout. A loop that runs out, or that does not end in `end_turn`, gives 502, so the client shows the prepared answer as today.
  - The reply adds `calculations: [{op, facts, result}]` (at most 10), as the server computed them.
- **Client:**
  - `checkedFacts(facts, calculations)` in `src/ai/calc.ts` recomputes each calculation from the sent facts. Only a calculation whose `result` it gets identically becomes an extra fact for the guard.
  - `ask.ts` and the eval (`eval/run.js`) guard with `checkedFacts`.
  - A figure that no fact or accepted calculation gives still fails, as before.
- **Prompt:** "Do not calculate new numbers" becomes "calculate only with the `calculate` tool, and write its result exactly as it gave it". All other rules stay.

**Never:**
- no change of model (Haiku 5.5), the limits, or the prepared answers
- no change to what the student sees, other than the answers themselves
- no retry when the guard fails (that is 3.17)

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Difference | `difference` of "171,0 MNOK" and "163,4 MNOK" | "7,6 MNOK"; a reply with 7,6 passes the guard | N/A |
| Share | `share` of "4 uker" and "49 uker" | "8 %" | N/A |
| Mixed units | `difference` of MNOK and uker | tool error result; the model answers without it | N/A |
| Forged calculation | the reply lists result "9,9 MNOK" for that difference | not accepted, so 9,9 fails the guard | prepared answer |
| Figure without calculation | a reply with 12,5 that no fact gives | fails as before | prepared answer |
| No tool use | the model answers directly | same as today | N/A |
| Slow loop | the time budget runs out in round 2 | 502 | prepared answer (timeout) |

</frozen-after-approval>

## Code Map

- **New `api/_lib/calc.js`:**
  - `CALC_TOOL`: name `calculate`, `strict: true`. The input is `{op: enum, facts: string[]}`, with `additionalProperties: false` and both fields required.
  - `calculate(input, facts)` returns `{ok: true, result}` or `{ok: false, error}`.
  - It reads numbers the way `guard.ts` `numbersIn` does.
- **New `src/ai/calc.ts`:** the same `calculate`, plus `checkedFacts(facts, calcs)`, which returns `Fact[]` with `{id: 'calc.<n>', label: 'Utregning', value: result}`.
- **New `api/_lib/calc.test.js`:** the matrix cases, plus a parity test that imports `../../src/ai/calc.ts`. Test files may cross layers (`architecture.test.ts` checks only non-test files).
- **`api/_lib/adviser.js` `handleAdviser`:**
  - The loop sends `tools: [CALC_TOOL]` and appends `response.content` as the assistant turn.
  - It answers every `tool_use` in one user message of `tool_result` blocks (`is_error` on failure).
  - It ends on `end_turn`, and parses the text block as today.
  - Deadline: the timeout is `LIMITS.modelTimeoutMs` from the start. Each call passes `{ timeout: left }`, and stops when `left` is 0 or less.
- **`api/_lib/contract.js` `parseReply` and the reply typedef:** keep `calculations` (array ≤ 10; op in the four, facts ≤ 6 ids, result ≤ 40 characters). `src/ai/contract.ts` mirrors it, and `ask.ts` `isReply` accepts it when it is absent too.
- **`api/_lib/prompt.js`:** the calculation rule. `prompt.test.js` tests the new wording.
- **`src/ai/ask.ts:195`:** `guard([...], checkedFacts(sent, reply.calculations ?? []))`.
- **`eval/run.js:196`:** `unknownFigures` against `checkedFacts(body.facts, reply.calculations ?? [])`.
- **Tests:**
  - `adviser.test.js` uses its fake client (`makeClient`) to return `tool_use`, then `end_turn`.
  - `ask.test.ts` covers an accepted calculation and a forged one.

## Tasks & Acceptance

**Execution:**
- [x] `api/_lib/calc.js`, `src/ai/calc.ts` + `api/_lib/calc.test.js`: the four operations, the error cases, parity
- [x] `api/_lib/adviser.js` + `adviser.test.js`: the tool loop, the 3-round cap, the deadline, `calculations` in the reply
- [x] `api/_lib/contract.js`, `src/ai/contract.ts` (+ tests): `calculations` in the reply
- [x] `api/_lib/prompt.js` + test: the calculation rule
- [x] `src/ai/ask.ts` + `ask.test.ts`, `eval/run.js` + `run.test.js`: guard with `checkedFacts`
- [x] `implementering/sprint-status.yaml`: 3-15 `done` in the merging PR (B6)

**Acceptance Criteria:**
- Given a question that needs a difference between two facts, when the model answers, then the reply states the difference, and the guard passes it because the client computed the same figure.
- Given a figure in a reply that no fact or listed calculation gives, when the guard checks it, then it fails as before.

## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .` and `npx biome check src` (plus the changed `api` and `eval` files). All should be clean.

**Manual checks:**
- A live run needs a key (Elisabeth). Until then, the quality test's rows that ask for a difference are checked in the next live round.

## Implementation Notes

- Implemented and reviewed in this session without subagents (Oskar merges his own PRs on 2026-12-08). Claimed first as draft PR #126 (B5). "-3e" and "utseende i appen" were told; the message to "-cb" expired unread.
- **Rounds:** `LIMITS.toolRounds = 3` counts model calls per question: the first, plus up to two after tool results. A third `tool_use` gives 502.
- **Reply:** `parseReply` still checks only the model's JSON. The server adds `calculations` itself, from the tool calls it ran. The client reads them through `calculationsOf`, which keeps only well-formed entries, at most 10, so it trusts nothing.
- **Deadline:** each call gets `{ timeout: left }` (the SDK's request option). Running out before a call gives 504. The client treats every non-200 as `unavailable`, so the student sees the prepared answer, as the matrix row means.
- **Week numbers:** a difference of two "uke N" facts gives a count of weeks ("18 uker"). A sum of week numbers is an error, since it means nothing.
- **Eval:** `askOne` guards with `checkedFacts`, and hands the same facts to the judge, so a calculated figure is not read as a contradiction.
- Verified:
  - `npm test` gives 1544 passed and 6 todo.
  - `tsc` is clean, and `biome check` is clean on the changed files.
  - The tool loop is tested with a scripted fake client. No live call was made; that needs a key.

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | blind | One question can now cost up to 3 model calls, but the limit counts it as one call. | low: Haiku 5.5 at $0.10/$0.50 per MTok, and most questions need no tool. The per-playthrough limit still caps questions at 20. | rejected (low) |
| 2 | edge-case | Haiku 5.5 returns thinking blocks with `tool_use`; dropping them would break the next call. | false: the loop appends `response.content` unchanged as the assistant turn (`adviser.js`). | rejected |
| 3 | edge-case | The quality test's judge would see a calculated figure as one that is not in the facts. | medium: patched. `askOne` returns the checked facts, and the judge gets them (`eval/run.js`). | patched |
| 4 | edge-case | Shell quoting put NUL bytes into `eval/run.test.js` while the test was added. | low: the file was restored from git and the test added again with the Edit tool. Nothing was committed. | patched |
| 5 | verification-gap | Nothing shows that Haiku 5.5 uses the tool and copies its result exactly in a live call. | maybe-false: it needs a key. Settle it in the next live round (questions that ask for a difference). | deferred (medium if true) |
