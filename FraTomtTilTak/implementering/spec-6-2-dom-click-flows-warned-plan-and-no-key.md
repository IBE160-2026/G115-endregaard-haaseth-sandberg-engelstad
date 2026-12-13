---
title: 'Story 6.2: DOM click flows, warned plan and no key'
type: 'chore'
created: '2026-12-08'
status: 'done'
baseline_commit: 'c61f4c18a4e29313af465982f9381d287c56bb9c'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 6.1 tests Sara's main journey. Two other paths can still break without a test failing:
- the warning trail, from the approval dialog through the log to the debrief (UJ-1 edge, Flow 2)
- the no-key path, where Rådgiver must answer from prepared answers with no error (FR-17, NFR-1)

**Approach:** One new click-flow test file, built the same way as 6.1: jsdom, `mountApp`, a fixed seed, and a shadow playthrough as the source of truth. The helpers 6.1 uses move to a shared test harness, so the two files do not copy each other.

Oskar 2026-12-08: "neste oppgave som ikke påvirker andre?", then "ja kjør 6.2". Only test files change.

## Boundaries & Constraints

**Always:**
- Use the real `createAdviser` over a fake `fetch`. The port is `fetch`, so the client's own fallback is what gets tested.
- Free-text answers carry the per-message label "Forberedt svar". A chip has no per-message label: it is a prepared answer by design (story 3.5). Without the model, the header caption "Forberedte svar" marks it. The test checks the design as it is.
- "Each stage" means:
  - every stage 1 step: Oppdrag, Konsept, Tidsplan, Risiko, Legg frem
  - stage 2
  - stage 3
- Expected texts come from content functions applied to the shadow: `warningText`, `warningLabel`, `pastWarningText`, `logRows`.

**Never:**
- No change to `src/` outside test files. That covers app, surfaces, content, ai, engine and api.
- No assertions on what Rådgiver says. 3.14 and 3.16 are changing that.
- No real network and no real waits beyond the short client timeout given to `createAdviser`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Warned plan | Frame estimate about 30 % below the reference, approved | The dialog lists the `warn()` lines, R9 frame among them. The log's approval row has that warning in Varsel. In the debrief, *Plan mot faktisk* shows `pastWarningText` for `R9:frame` beside what happened. | N/A |
| No key | Status route `{ live: false }`. A chip and a free-text question at each stage. | Each gets an answer. The chip's answer shows with the header "Forberedte svar" visible. The free-text answer has `data-prepared` and the label "Forberedt svar". `fetch` is called for the status route only. | No error text in the adviser window |
| Port fails | Live, POST rejects | The same reply as with no key, for the same question and step | No error text |
| Port times out | Live, POST never answers, client timeout short | The same reply as with no key | "Rådgiver skriver …" hides afterwards |

</frozen-after-approval>

## Code Map

- `app/src/ui/app.flow.test.ts` (6.1) -- copy its flow pattern: the shadow `run`, `leave`, `decisions`, the `q`/`openStep` that names the stage, and `fakeClock`. Move the generic helpers into `app/test/flowHarness.ts` and import them back. `test/appHarness.ts` is the existing shared harness, so keep the same style.
- `app/src/ui/adviser.ts:67-130` -- the free-text path: `ask`, `preparedReply`, and `askModel`, whose fallback is `preparedReply`. Line 150 is the `chip` handler: `svar` without `prepared`.
- `app/src/ui/adviserWindow.ts:120-150` -- `adviserMessageHtml`: `data-kind`, `data-prepared="true"`, `PREPARED_LABEL`. `ADVISER_STATUS` and `ADVISER_TYPING` are the regions. Chips are `[data-action="chip"][data-answer]`.
- `app/src/ai/ask.ts` -- `createAdviser({ fetch, prepared: PREPARED, playthroughId, timeoutMs })`. `app/src/ui/app.adviser.test.ts:895-930` has `fakeFetch`/`json`, a pattern to copy.
- `app/src/ui/surfaces/present.ts:100` -- `approvalDialogHtml`: `.dialog-warnings li` = `warn(state).map(warningText)`.
- `app/src/content/decisionLog.ts` -- `logRows`, `warningLabel`. `content/debriefPlan.ts:32` -- `pastWarningText`. `surfaces/debriefPlan.ts:81-89` -- `[data-section="plan"] [data-warning]`.
- `app/src/engine/adviser/warn.ts` -- `warn(state)` and the R9 key `R9:frame`.

## Tasks & Acceptance

**Execution:**
- [x] `app/test/flowHarness.ts` -- new: `q` (throws with the open step), `openStep`, `change`, `fakeClock`, `settle`, and the stage 1 click helpers both flows use. Why: shared by 6.1 and 6.2.
- [x] `app/src/ui/app.flow.test.ts` -- import the harness instead of the local copies. No change to what it checks.
- [x] `app/src/ui/app.edgeFlows.test.ts` -- new, jsdom. Three `it`s:
  1. the warned-plan flow to the debrief
  2. no key across every stage
  3. port fails and port times out, each compared with the no-key reply

**Acceptance Criteria:**
- Given both flow files, when `npm test` runs, then both pass, 6.1's checks are unchanged, and the new file runs in under 10 s.
- Given `askModel`'s `catch` changed to show an error text, when the tests run, then the port-fails case fails. Check this by hand once, then revert.

### Review Findings

Code review 2026-12-10 (blind, edge-case, verification-gap and acceptance layers) of `app.edgeFlows.test.ts` as it is on main. `test/flowHarness.ts` was reviewed with story 6.1.

- [x] [Review][Patch] The header says "the client's own fallback is what runs", but `askModel` drops the client's prepared answer and renders its own with `preparedReply`; the tests prove the UI's fallback and that the client settles (abort), not which answer the client chose [app/src/ui/app.edgeFlows.test.ts:5]
- [x] [Review][Defer] The fallback reason never reaches the student: `createAdviser` sets `why` from `fallbackLine` (timeout / unavailable), but `askModel` discards it, so `fallbackLine` is unused in the UI [app/src/ui/adviser.ts:131] — deferred: pre-existing (story 3.9); decide whether the line should show, or remove it
- [x] [Review][Defer] With a hanging port every new question waits the full client timeout (8 s) behind "Rådgiver skriver …"; the client does not remember that the port failed [app/src/ai/ask.ts:167] — deferred: pre-existing client design, not part of this test story

**Rejected:**
- false — "Beside what happened" is not checked: `pastWarningText` includes the actual outcome ("Faktisk: …"), and the test checks that text exactly.
- false — `rows[approvedAt]` can point at the wrong row: `rows` is asserted equal to `logRows(log)` one line before (as in the earlier triage, row 11).
- false — The timeout may not come from the client's abort: the hanging fake settles only on `abort`, so the typing indicator hides only after it.
- false — Other port failures (5xx, wrong shape, HTML fallback, failing status route) are untested: `ai/ask.test.ts` covers each; the matrix asks for "POST rejects" and "times out" only.
- low — A steer would pass as the free-text reply: the question is the chip's own text, which always finds its own answer; asserting the kind would test what Rådgiver says (Never).
- low — `settle()` may not be enough for the status reply: maybe-false; the live/offline split is asserted through the typing indicator and passes, and a flake would only be low.
- low — `onReference` might warn in the no-key flow, no control test without a warning, Flow 2 does not check the warning in Tidsplan: the no-key flow asserts nothing about warnings, and the matrix starts at the dialog.
- low — `BROKEN` is not word-bound and misses some words; `last()` uses `!`; no `document.body` cleanup; the polling loop uses real time; port tests do not assert the Konsept step: style or negligible.
- reject (spec edit) — AC 2 names `askModel`'s `catch`, and the Tasks say three `it`s: already in the earlier triage (rows 19, 20).

## Implementation Notes

- Implemented directly in the worktree (a subagent starts in the shared repo folder, where other sessions switch branches).
- `test/flowHarness.ts`: `q`/`openStep`, `change`, `slide`, `settle`, `fakeClock`, `mount`, `shadowOf` (state, tally, `leave`, `approve`) and `playRun` (stage 2 to the end, with a `started` hook). `app.flow.test.ts` imports it; its checks are unchanged and it still passes.
- `app.edgeFlows.test.ts`, four tests:
  - Flow 2: the estimates are on the reference except the frame, at 70 %. Only R9 frame warns, and the test asserts that.
  - No key: a `check` runs at every stage 1 step (through `planned`'s hook), in stage 2 (through `playRun`'s hook) and in stage 3. It asserts the header caption, a chip answer, a free-text answer with `data-prepared` and the label, no broken words, and only `STATUS_PATH` fetched.
  - Port fails / times out: the last reply's `outerHTML` equals the no-key reply for the same question on Konsept. The client timeout is 20 ms.
- Hand check: `askModel` showing "Noe gikk galt" for a prepared answer fails both port tests. `adviser.ts` restored.
- `npm run lint`, `npm test` (85 files, 1463 passed) and `npm run build` green. Both flow files run in about 4.5 s together.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Evidence | Route |
|---|---|---|---|---|---|
| 1 | blind, edge, gap | Fail/timeout tests never check a POST was sent | medium | the gap layer showed a gate that never sends still passed (outerHTML equals offline) | patch: URLs are `[status, adviser]` live and `[status]` offline, typing shows while live; that gate now fails both |
| 2 | gap (other) | Reviewer's probe `zzprobe.test.ts` swept into the pushed commit | high | `git show --stat` listed it | patch: removed before merge |
| 3 | blind | `BROKEN` with `i` matches "nan" in "finansiering" | medium | `/NaN/i` | patch: split into `BROKEN` (i) and `LEAKED` (case-sensitive, word-bound) |
| 4 | blind | The `unused` guard cannot fail a test | low | createAdviser catches it | patch: comment fixed; the URL checks (#1, #6) are the guard |
| 5 | blind | No test for a failing status route | low | not in the ACs (no key = `live: false`; the port fails when a question is asked) | reject |
| 6 | blind | Status URL count weak | low | `length > 0` | patch: exactly one status call |
| 7 | blind | Typing loop could end before the reply | false | `askModel` shows typing synchronously before its first await | reject (now asserted, #1) |
| 8 | blind | outerHTML brittle; offline reply not checked as prepared | low | identical rendering is the AC | patch: offline `data-prepared` asserted; outerHTML kept |
| 9 | blind | Dialog and open event card not checked for no key | low | ACs say each stage | reject |
| 10 | blind | Varsel read by column index 4 | low | magic index | patch: `LOG_TEXT.columns.indexOf('Varsel')` |
| 11 | blind | `rows[approvedAt]` index alignment | false | `rows` is asserted equal to `logRows(log)` the line before | reject |
| 12 | blind | `playRun` message assumes direction | low | `!==` | patch: both numbers |
| 13 | blind | Trailing `await settle()` | low | did nothing | patch: removed |
| 14 | blind, edge | Stage 1 helper `planned` not in the harness | low | 6.1's stage 1 interleaves its own checks (8 floors, question, E2); the shared parts are `slide`/`change` | reject |
| 15 | blind | `shadowOf` difficulty fixed, cast | low | both flows use medium | reject |
| 16 | blind | Import order | false | biome passes | reject |
| 17 | edge | Hanging fake never settles if already aborted | low | direct fix | patch |
| 18 | edge | `findIndex` -1 gives a TypeError | low | direct fix | patch: assert ≥ 0 |
| 19 | edge | AC's hand check names `askModel`'s catch, which a failing port never reaches | low | createAdviser catches; the hand check changed the prepared branch instead and #1's gate check was added | reject (fix edits this spec) |
| 20 | edge | Spec says three its, file has four | false | fails and times-out are one AC row split in two | reject |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npx vitest run src/ui/app.flow.test.ts src/ui/app.edgeFlows.test.ts` -- expected: passes
- `cd FraTomtTilTak/app && npm run lint && npm test && npm run build` -- expected: all green
