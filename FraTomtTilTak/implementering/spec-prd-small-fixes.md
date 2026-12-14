---
title: 'Three small fixes from the PRD check: reserve label, FR-33 log record, 502 diagnostics'
type: 'bugfix'
created: '2026-12-14'
status: 'done'
baseline_commit: 'c0dbfae5e19718bdc4a4e441d2ac1bbcb4eb5290'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The PRD check on 2026-12-13 found three gaps:
1. The Risiko fact `reserveShare` is labelled «Andel av byggetiden i reserve», so Rådgiver says the reserve is «10 % av byggetiden på 48 uker». The 10 % is R12's base share of the reference construction weeks, before the expected delay is added.
2. FR-33 says the first time the student reaches the site capacity is recorded in the decision log. Today Rådgiver shows the note, but nothing goes into the log.
3. Calculation questions 22 and 23 get a 502 after about 4 s, with both Haiku 5.5 and Sonnet 5.5. The server log shows only the status, so nobody can tell which of the four 502 paths in the tool loop it is.

**Approach:**
1. Relabel the fact so it says what the figure is.
2. Add a `capacityReached` log entry, written by a new command the first time the hire stepper reaches the capacity. It shows in the log dialog and in the CSV.
3. Make every 502 log its cause: the call number, and the API error's status and type or the non-API reason. No key, question, facts or message text is logged. Oskar chose «Bedre logging» on 2026-12-14; the fix itself waits for a run with the key.

## Boundaries & Constraints

**Always:**
- The log stays the single record (AD-8): only `reduce` writes it.
- The new entry carries `warnings: []`, as every entry does.
- The CSV and the dialog rows still come from `logRows` alone.
- Server logs never contain the key, the question, the facts or any message text, including API error messages.

**Never:**
- Change R12's figures, the suggested reserve or `reserveSharePercent`.
- Change the `/byggeplass.html` walk prototype (`ui/walk/run.ts`). It has no playthrough and no log.
- Change the status codes the client sees.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First time at capacity | Stage `run`, pending event with hiring, the stepper reaches `maxHire()` | One `capacityReached` entry with `at`, `index` and `part` | N/A |
| Capacity again | A `capacityReached` entry exists (same or a later event) | State unchanged | Reducer returns the same state |
| Command at the wrong time | No pending event, the wrong index, or stage not `run` | State unchanged | Reducer returns the same state |
| 502 on call 2 | The API throws a 400 on the second call | `[adviser] model call 2 failed (400 invalid_request_error)` | Still 502 to the client |
| 502 with no API error | Too many tool rounds, a stop reason other than `end_turn`, or a reply that does not parse | `[adviser] no usable reply on call N (<reason>)` | Still 502 to the client |

</frozen-after-approval>

## Code Map

- `app/src/ai/facts.ts:233` -- `risiko()`, the label of the `reserveShare` fact. `content/prepared.ts:271` already words it correctly ("Ukene er X av byggetiden etter referansen, …, pluss den forventede forsinkelsen"); the label should match that.
- `app/src/engine/playthrough.ts` -- `LogEntry` union (l.51), `Command` union (l.113–138), `reduce` (l.339). `decide` (l.232) shows how to guard with `pendingEvent` and `deepFreeze`.
- `app/src/engine/options.ts:18,121` -- `CapacityRecord` (R32; values `h`, `crew`, `capacity`).
- `app/src/ui/app.ts:1041-1049` -- `hireStep`. It calls `noteOnce('capacity', …)` at `maxHire()`; dispatch the new command next to it.
- `app/src/content/decisionLog.ts` -- `LOG_TEXT` and the `logRows` switch. The `default` branch assumes `eventDecided`, so the new kind needs its own `case`.
- Other log readers filter by `kind` and need no change: `ui/surfaces/execution.ts:150`, `ui/surfaces/schedule.ts:58`, `ui/app.ts:310,337,539,752`, `ui/frame.ts:70`, `engine/derive.ts`.
- `app/api/_lib/adviser.js` -- `logUpstream`, `statusFor`, the tool loop and the three non-API `fail(502)` returns.
- `app/api/_lib/adviser.test.js:148-188` -- failure tests. The no-leak assertions there must keep passing.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/ai/facts.ts` -- relabel `reserveShare` as «Grunnandel i reserveforslaget: andel av byggetiden etter referansen, før forventet forsinkelse». The value stays the same.
- [x] `app/src/engine/playthrough.ts` -- add the `capacityReached` `LogEntry` (`at`, `index`, `part`, `recommendation: null`, `warnings: []`) and the `reachCapacity` command (`at`, `index`). In `reduce`, accept it only when stage is `run`, the index is the pending event's, and no `capacityReached` entry exists.
- [x] `app/src/ui/app.ts` -- in `hireStep`, dispatch `reachCapacity` with the pending index where `noteOnce('capacity')` fires.
- [x] `app/src/content/decisionLog.ts` -- add a row: Hva «Nådde plassen på byggeplassen», Valg `<part name>`, Rådgiver anbefalte «–», Varsel «Høyst <S36> arbeidere samtidig».
- [x] `app/api/_lib/adviser.js` -- log the call number and the API error's status and `error.type` on an API error, and a reason (`tool rounds`, `stop <reason>`, `no JSON reply`) on each non-API 502.
- [x] Tests: `engine/playthrough.test.ts` for the matrix's reducer rows; `content/decisionLog.test.ts` for the row and the CSV; `ui/app.*.test.ts` for the stepper writing the entry once; `api/_lib/adviser.test.js` for both 502 log lines and no leak; `ai/facts.test.ts` if it pins the label.
- [x] `implementering/deferred-work.md` -- note under the 3.15 entry's 2026-12-13 finding that the 502 cause is now logged per call.

**Acceptance Criteria:**
- Given the Risiko step, when Rådgiver's facts are built, then `reserveShare` is still «10 %» but its label names the reference construction weeks and "before the expected delay".
- Given a playthrough that reached the capacity, when the student downloads the log, then the CSV has exactly one capacity row.
- Given any 502, when the Vercel log is read, then the line shows which call and which path, and none of the key, the question or the facts.

## Implementation Notes

- The reducer tests are in `engine/run.test.ts` (the stage 2 command tests), not `engine/playthrough.test.ts`, next to `decideEvent`'s.
- `reachCapacity` also checks in `reduce` that the pending event offers hiring (AD-8), so a stray dispatch cannot log a capacity row for an event without a stepper.
- Verified 2026-12-14: lint, tsc, 2062 Vitest tests, build and Playwright e2e on `fiks/prd-smafeil-2`.

## Spec Change Log

- 2026-12-14 (Oskar, "sette en strek"): the work was done in a worktree on `fiks/prd-smafeil` from `c0dbfae` and moved onto main at `4d9f281` as a patch on `fiks/prd-smafeil-2`; `baseline_commit` stays as it was. Main had meanwhile added `logRejected(reason)` in `adviser.js` (377c217, Elisabeth). The conflict was resolved to this spec's `noReply(call, reason)`, which logs the same three reasons plus the call number; Elisabeth's tests now expect the new lines.

## Review Triage Log

| # | Finding | Verdict | Note |
|---|---------|---------|------|
| 1 | `reachCapacity` does not check that the pending event offers hiring | patched | `reduce` refuses it; test with a seed whose first event has no hire option |
| 2 | Reducer tests are in `run.test.ts`, not `playthrough.test.ts` | rejected | Stage 2 command tests live there; noted in Implementation Notes |
| 3 | `deferred-work.md` and the changelog not staged | rejected | Staged with the change before commit |

One combined reviewer (blind and edge case) checked every `state.log` reader, the dispatch's side effects and the 502 log lines for leaks: no defects.

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm run lint && npm test && npm run build` -- expected: all green.
