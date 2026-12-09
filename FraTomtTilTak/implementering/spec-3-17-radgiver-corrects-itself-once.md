---
title: 'Story 3.17: Rådgiver corrects itself once'
type: 'feature'
created: '2026-12-09'
status: 'done'
baseline_commit: '0e278efc85499e446ba47f74a5db706898274303'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/spec-3-15-radgiver-can-calculate.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** When the guard finds a figure that is not in the facts, the whole reply is discarded, and the student gets a prepared answer that often misses the question. One wrong number costs the whole answer.

**Approach:**
- When the guard discards a reply, the client asks once more. The second request names the figures that were not allowed and repeats the rejected answer.
- The retry counts as a call.
- The student waits at most about 15 seconds in all, with "Rådgiver skriver …" shown the whole time.
- If the retry fails too, or the time runs out, the student gets the prepared answer as today.

## Boundaries & Constraints

**Always:**
- **Contract:** `AdviserRequest` gets an optional `retry: { figures: string[], answer: string }`.
  - `figures` holds 1 to 10 items, each at most 20 characters, in nb-NO form ("12,5").
  - `answer` is the rejected answer, at most 2000 characters.
  - `parseRequest` checks it, and a malformed `retry` gives 400. `src/ai/contract.ts` mirrors it.
- **Server:** `userMessage` adds a `<retry>` block after `<question>`. It holds the rejected answer and the figures, escaped as the rest. The system prompt gets one rule: "A `<retry>` block means your previous answer used figures that are not in the facts. Answer the question again without them; use only the facts or the calculate tool."
- **Client (`src/ai/ask.ts`):**
  - After a guard failure, it retries only when calls are left (`calls < maxCalls`) and time is left.
  - The retry increments `calls`, and each guard failure increments `discards`.
  - The whole `ask` has `CLIENT_LIMITS.totalMs = 15000`. The retry's timeout is `min(timeoutMs, totalMs − elapsed)`. With under 2 s left, there is no retry.
  - The retry body is the first one plus `retry`, so the facts, history and question stay the same.
- **Fallback reasons:**
  - The retry fails the guard: `guard`.
  - The retry times out: `timeout`.
  - Any other failure on the retry: `unavailable`.
  - No call left for a retry: `guard`, as today.
- "Rådgiver skriver …" needs no change. It shows while `ask` runs (`ui/adviser.ts` `pending`).

**Never:**
- no more than one retry, and no retry after a timeout, an error status or a malformed reply
- no change to the prepared answers or to what the window shows besides the answer
- no change to the eval runner (it stays single-shot, so it measures first replies)

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Retry passes | 1st reply has "12,5" not in the facts; 2nd is clean | the student sees the 2nd reply; calls +2, discards +1 | N/A |
| Retry fails too | both replies fail the guard | prepared answer, reason `guard`; calls +2, discards +2 | N/A |
| Retry times out | the 2nd fetch takes longer than the time left | prepared answer, reason `timeout`, within about 15 s | N/A |
| No calls left | the 1st reply uses the last call | no retry; prepared answer, reason `guard` | N/A |
| Little time left | the 1st call took 14 s | no retry | N/A |
| Retry body | after a discard | same facts, history and question, plus `retry.figures` (e.g. ["12,5"]) and `retry.answer` | N/A |
| Server | a valid `retry` | `<retry>` in the user message; a malformed `retry` gives 400 | 400 |

</frozen-after-approval>

## Code Map

- `app/src/ai/ask.ts:159-205` `ask`:
  - Split it into `post(body, ms)`, which returns `{reply}` or `{reason}`.
  - The rest checks the guard, then retries once.
  - Use `unknownFigures` (`guard.ts`) on the answer and the basis, against `checkedFacts(sent, calculationsOf(reply))`.
  - `AdviserDeps` gets `now?: () => number`.
- `app/src/ai/contract.ts`: `AdviserRequest.retry?`, and `CLIENT_LIMITS.totalMs`.
- `app/api/_lib/contract.js`: the typedef, `LIMITS.retryFigures` (10), `retryFigureChars` (20), `retryAnswerChars` (2000), and `parseRequest`.
- `app/api/_lib/prompt.js`: the rule, and `userMessage`'s `<retry>` block. Tests in `prompt.test.js` and `contract.test.js`.
- `app/src/ai/ask.test.ts`: the matrix rows, using `fakeFetch` with a reply per call and a fake `now`.

## Tasks & Acceptance

**Execution:**
- [x] `api/_lib/contract.js` + `contract.test.js`, `src/ai/contract.ts`: `retry` in the request
- [x] `api/_lib/prompt.js` + `prompt.test.js`: the rule and the `<retry>` block
- [x] `src/ai/ask.ts` + `ask.test.ts`: one retry, the time budget, the counts, the reasons
- [x] `implementering/sprint-status.yaml`: 3-17 `done` in the merging PR (B6)

**Acceptance Criteria:**
- Given a reply with a figure outside the facts, when the retry passes the guard, then the student sees the retry, and both calls count towards the limit.
- Given a retry that fails too, or no answer within the time limit, when the client gives up, then the student sees the prepared answer as today.

## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .` and `npx biome check` on the changed files. All should be clean.

## Implementation Notes

- Implemented and reviewed in this session without subagents. Claimed first as draft PR #134 (B5); "utseende i appen" and "-3e" were told. Today's PR waits for review: the self-merge permission was for 2026-12-07 and 12-08 only.
- **`ask.ts`:**
  - `post(body, ms)` returns the reply or the fallback reason.
  - `rejected(reply, sent)` gives the figures that neither a fact nor a checked calculation (3.15) gives.
  - The retry's figures are formatted as the student writes them ("12,5"), at most 10. The answer is cut to 2000 characters.
- **Budget:** `CLIENT_LIMITS.totalMs = 15000` and `retryMinMs = 2000`. The retry gets `min(timeoutMs, totalMs − elapsed)`.
- **Server:**
  - `parseRequest` keeps a valid `retry`; a malformed one gives 400 (`LIMITS.retryFigures/retryFigureChars/retryAnswerChars`, mirrored in `CLIENT_LIMITS` and checked in `contract.test.js`).
  - `userMessage` puts `<retry><rejected-figures>…</rejected-figures><previous-answer>…</previous-answer></retry>` after the question, escaped.
  - The prompt says to answer without those figures, and to treat the quoted answer as data.
- **Tests changed:** three tests whose fake model repeats the wrong figure now expect 2 calls and 2 discards: `ask.test.ts` (two) and `endToEnd.test.js`. That is the matrix row "Retry fails too".
- Verified:
  - `npm test` gives 1603 passed and 6 todo.
  - `tsc` is clean, and `biome check` is clean on the changed files.

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | edge-case | `retry.answer` comes from the client, so a crafted request could put instructions in it. | low: `question` is just as untrusted and already guarded the same way. The block is escaped, the prompt says it is data, and the guard still checks every figure. | rejected (low) |
| 2 | blind | `discards` can now be higher than the number of questions, since a question can be discarded twice. | low: it counts discarded replies (FR-17's figure-check count). The stats doc says so, and nothing reads it as a count of questions. | rejected (low) |
| 3 | verification-gap | The eval runner stays single-shot, so the quality test does not show how often the retry saves an answer. | low: on purpose (spec "Never"); the eval measures first replies. A second column for retries could come with the next live round. | rejected (low) |
| 4 | verification-gap | No live call shows that Haiku 5.5 drops the rejected figure on the retry. | maybe-false: it needs a key. It goes with the 3.15 and 3.16 live check in `deferred-work.md`. | deferred (medium if true) |
