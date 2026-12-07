---
title: 'Story 4.5: AI recommendation and AI path'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '525d61db77fb25b6980c5fc8212b4450e376b024'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Every event has options and forecasts (4.4), but the AI does not choose. Without R25 there is no "Rådgiver anbefaler" tag, no difficulty that changes how far the AI can be trusted, and no AI path to show beside the student's after a decision (FR-22).

**Approach:** Add `engine/adviser/recommend.ts`. It ranks an event's options by their full forecast (R24: lowest cost, then earliest week, then listed first) and picks the best or second-best with the event's reliability draw against the difficulty (S35). It returns the pick as an adviser record with the AI path's figures: the full and visible forecast of the AI's option from the same state.

## Boundaries & Constraints

**Always:**
- **R25.** The ranking uses the full forecast (R24) of options built at `h = 12` (`eventOptions` without `h`, revision 11). The best has the lowest cost, then the earliest week, then the earliest index in the list. The AI recommends the best when `u < S35[difficulty] / 100`, otherwise the second-best. `u` is the reliability slot of the event's index in firing order (R15 group 3, slots 9–14).
- **The record** (AD-10): `{ kind: 'recommendation', ruleId: 'R25', subject: event id, values: { option, index, rank: 'best' | 'second', cost, week, visibleCost, visibleWeek } }`. Here `cost` and `week` are the full forecast of the AI's option, and the visible pair is what the card and the path comparison show (R34). The values are data only, deeply frozen.
- **AI path (FR-22):** the forecast of the AI's option from the same state as the student's decision. The decisions before the event stay the same, and no further events are added. This is the recommendation's figures, from the same `forecastOptions` call. The final AI path (R26 run 3) is Epic 5.
- **R34 vs R24 ranking:** over many seeds, ranking by the visible forecast gives the same order and the same cost differences as ranking by the full forecast. A test asserts this, which closes rules R34 "Why the ranking does not change" and the 4.2 deferral.

**Never:**
- No UI, tag rendering, log entries or `decideEvent` (4.7). No R26 or R27 (Epic 5). No change to option building.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| (c) easy | E1 at groundworks, W 16 | overtime (168.100), rank best | N/A |
| (i) medium | seed 115, reference plan, events E5, E1, E8 | best, best, best (slots 0.7585, 0.5543, 0.6627 < 0.80) | N/A |
| (i) hard | same | second, best, second (against 0.60) | N/A |
| (g) easy | O1 after E1 delay and E5 impact | take (170.454) | N/A |
| Tie on cost | two options with equal cost | the earlier week wins; with equal week too, the first listed wins | N/A |
| AI path (d) | E5 decided by the student as impact | AI path = the alternative's forecast 171.254, week 67 (visible and full from the same state) | N/A |
| Many seeds | 300 seeds × every event | R24 and R34 give the same order and the same differences | N/A |
| Bad input | fewer than 2 options, or an index past the reliability slots | throws | RangeError |

</frozen-after-approval>

## Code Map

- `app/src/engine/options.ts` -- `eventOptions(event, ctx)` (no `h` means 12), `forecastOptions(plan, draws, decisions, index, options, visibleAt)` → `{ option, full, visible }`. Reuse both.
- `app/src/engine/draws.ts` -- `slots(draws, 'reliability')` (6 slots). `app/src/engine/playthrough.ts:16` `Difficulty`. `params.S35` `{ easy: 100, medium: 80, hard: 60 }`.
- `app/src/engine/adviser/record.ts` -- widen `Kind` with `'recommendation'`. Reuse `deepFreeze`.
- `app/src/engine/replay.ts` -- `modeAt`, `replay` (for the W and mode context in tests). `events.ts` `selectEvents`.
- `app/src/engine/worked-examples.test.ts` -- wire R25 in (c) ("overtime"), (g) ("take") and (i) (the two rank lists; map ranks to the fixture's tokens `best` and `second`). Add R25 to `built`.
- `app/src/engine/rule-coverage.test.ts` -- remove R25, and set `PENDING_CEILING` to 4.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/adviser/record.ts` -- add the `'recommendation'` kind.
- [x] `app/src/engine/adviser/recommend.ts` -- `rankOptions(forecasts)`, `recommend(plan, draws, difficulty, decisions, index, options, visibleAt)` → `{ record, forecasts }`.
- [x] `app/src/engine/adviser/recommend.test.ts` -- one test per I/O row (titles start with R25 or R34).
- [x] `app/src/engine/worked-examples.test.ts`, `rule-coverage.test.ts` -- wire and shrink.
- [x] `implementering/sprint-status.yaml` -- 4-5 → `in-progress`.

**Acceptance Criteria:**
- Given any seed, difficulty and event, when `recommend` runs twice, then the records are equal and frozen, and on easy the rank is always `best`.

## Implementation Notes

- Implemented and reviewed in this session, without subagents (Oskar working solo, 2026-12-07).
- `recommend` reads the event id from `selectEvents` for the record's subject, and returns the forecasts too, so the card (4.7) can show every option's delta without a second replay.
- `rankOptions(forecasts, view)` takes a view, so the R34 test can rank by the visible forecast with the same code.
- Worked examples: R25 in (c), (g) and (i) is computed, and R25 is in `built`. `pending` goes from 5 to 4 (R26–R28, R31).
- Verified: `npm test` 1020 passed, 25 todo (was 29). `tsc --noEmit`, `npm run build` and `biome check src/engine test` are clean.

## Spec Change Log

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | adversarial | `recommend` ranks whatever options it gets. If 4.7 passes the card's list (built with the stepper's h), hiring is ranked at the student's h, not 12. | medium: 4.7 builds both lists, and passing the wrong one would break R25 and revision 11 without any test failing. | patch: the JSDoc states that options must be built without h, and that `visibleAt` is the event's week. |
| 2 | edge-case | With a reliability slot but no event at that index (index 4 or 5), the error said "no reliability draw". | false: the event check throws "There is no event", and the test covers index 5. | rejected |
| 3 | verification-gap | Medium and hard are tested only on example (i). | false: the 300-seed test runs every difficulty, and checks the rank is best on easy, the record frozen and the views equal. | rejected |

## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass, with fewer todos than 29.
- `npx tsc --noEmit -p .`, `npm run build` and `npx biome check src/engine test` -- expected: clean.
