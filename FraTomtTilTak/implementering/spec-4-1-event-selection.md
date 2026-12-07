---
title: 'Story 4.1: Event selection'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: 'a7758863c0af0bb32786451bbbede717bc70c7e8'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Stage 2 cannot start: nothing turns an approved plan and the seed's draws into actual durations and the 3–4 events that will hit the student. R16–R19 and R33 exist only as rules and `it.todo` answers.

**Approach:** Add a pure `selectEvents(plan, draws)` in `engine/events.ts`. It returns the actual duration of every part and the ordered event list (E1, the occurring known risks, E8, and at most one opportunity), computed only from the plan's concept, estimates and stage 1 responses, and from the fixed draw table. Turn the matching worked-example todos into tests.

## Boundaries & Constraints

**Always:**
- Pure and deterministic. The only inputs are the plan (`concept`, `durations` as the student's estimates, `choices`) and `Draws`. The result is deeply frozen, and nothing in it depends on a stage 2 decision.
- Reads slots by group through `slots(draws, …)`. It never draws, and an avoided risk keeps its slot.
- R16: the permit is the reference permit (12). Parts 2–6 are `roundDiv(reference × (100 + S24[floor(u × S24.length)]), 100)`.
- R17: a risk occurs if `u < p` and it is not avoided. At most two occur, and if more qualify, the lowest u is kept. If none qualifies, the non-avoided risk with the lowest `u ÷ p` occurs. If all four are avoided, none occurs.
- R18: the gaps cover parts 2–6. E1 hits the largest positive gap (a tie goes to the earlier part), and its size is the gap in weeks. With no positive gap, the eligible risk with the next-lowest `u ÷ p` occurs instead, if there is one.
- E8 always occurs, at `interior`.
- R33: `n` counts E1 and the risks after R17–R19, plus E8. With n = 4 there is no opportunity. With n = 3, one occurs when slot 15 < S38. With n < 3, one always occurs. `floor(slot16 × 2)` gives O1 (ground) or O2 (envelope).
- R19 order: by part (R6 order). Within a part the order is E1, then risks, then E8, then the opportunity.
- **Decision (Oskar, 2026-12-07):** two risks at the same part come in R10 table order (E4 before E5, E2 before the system risk). This happens in about 1 in 8 playthroughs, it does not change the final result, and it matches the order `knownRisks` and the R15 draws already use. R19 in `simulation-rules.md` gets one sentence saying so.
- Rule constants that are not 0, 1 or 100 go in `data/params.ts` (AD-5).

**Never:**
- No option, cost, idle-week or forecast logic (stories 4.2–4.4). No playthrough command, UI or `derive` change.
- No change to the draw table or its slots. The only change to the rules document is the R19 sentence above.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Example (c) | plan C, deviations +20/+10/0/+30/−10 % | actual 12, 16, 9, 10, 13, 5; E1 at ground, size 6 | N/A |
| Example (d) | plan C, only E5 u < p, slot 15 ≥ 0.30 | E1 ground, E5 ground, E8 interior, no opportunity | N/A |
| Example (g) | as (d), slots 15 and 16 = 0.20 | O1 at ground, after E1 and E5 | N/A |
| Example (i) | `drawAll(115)`, reference estimates | actual 13, 10, 13, 10, 6; events E5 (ground), E1 (envelope), E8; no opportunity | N/A |
| (i) with E5 avoided | as above, E5 `avoid` | E2 occurs instead; every other slot's use is unchanged | N/A |
| No positive gap | estimates ≥ actual | the next eligible risk takes E1's place | N/A |
| Three qualify | three risks with u < p | the two with the lowest u | N/A |
| All avoided, no gap | every risk avoided, estimates ≥ actual | E8 plus one opportunity (n = 1) | N/A |
| Bad input | draws of the wrong length | throws (programmer error) | RangeError |

</frozen-after-approval>

## Code Map

- `app/src/engine/draws.ts` -- `SLOTS`, `Draws`, `slots()`, `DRAW_COUNT`. Reuse it; do not change it.
- `app/src/engine/risks.ts:22` `knownRisks(concept)` -- the four risks with their concept p, in R10 order. Reuse it.
- `app/src/engine/concept.ts:111` `referenceDurations`, `PARTS` (R6 order).
- `app/src/engine/units.ts:20` `roundDiv` (rounds half up, integers only).
- `app/src/engine/targets.ts:10` `Plan` -- `concept`, `durations` (the estimates in a student's plan) and `choices`. Take `Pick<Plan, 'concept' | 'durations' | 'choices'>`.
- `app/src/engine/data/params.ts` -- `S24`, `S38`, the `risks` table, and `responses` as the pattern for non-S rule constants. Add an `events` constants entry: `maxExternal: 2`, `maxEvents: 4`, `chanceAt: 3`, `changeRequestPart: 'interior'`, and the opportunities `[{ id: 'O1', part: 'ground' }, { id: 'O2', part: 'envelope' }]`. Add a test for it in `params.test.ts`.
- `app/src/engine/adviser/record.ts` `deepFreeze` -- reuse it for the result.
- `app/src/engine/worked-examples.test.ts` -- fixtures (c):320–324, (g):444, (i):512–522. Add `actual` to them, add a `(d)` answer for R19 (its rules already list R19), add the rule ids to `built`, and add one `it` per rule that calls `checkRule`. (c), (d) and (g) give deviations, not draws, so add a helper that builds a `Draws` table from deviations, risk u's and slots 15–16.
- `app/src/engine/rule-coverage.test.ts:12` -- remove R16, R17, R18, R19 and R33 from `pending`, and lower `PENDING_CEILING` to 13.
- The architecture test already allows `engine/events.ts` (engine → engine). It is not a parked file.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/data/params.ts` (+ `params.test.ts`) -- add the event rule constants -- AD-5.
- [x] `app/src/engine/events.ts` -- `actualDurations(concept, draws)` (R16) and `selectEvents(plan, draws)`, returning `{ actual, events }`. Each `GameEvent` is `{ id, part }`, plus `size` (weeks) for E1.
- [x] `app/src/engine/events.test.ts` -- one test per I/O row, with titles starting with the rule id, plus a many-seeds test showing that two runs give identical and frozen results.
- [x] `app/src/engine/worked-examples.test.ts` -- wire the (c), (d), (g) and (i) answers as described in the Code Map.
- [x] `app/src/engine/rule-coverage.test.ts` -- shrink `pending`.
- [x] `planlegging/prds/prd-fra-tomt-til-tak-2026-10-31/simulation-rules.md` -- R19: add "Two external risks at the same part come in R10's table order." -- the decision above.
- [x] `implementering/sprint-status.yaml` -- 4-1 → `in-progress`, and epic-4 → `in-progress`.

**Acceptance Criteria:**
- Given any seed from 0 to 999 and any plan from a set of concepts and responses, when `selectEvents` runs twice, then the results are equal and deeply frozen, there are 2–4 events (2 only when no other risk can occur and there is no overrun), at most one is an opportunity, and E8 occurs exactly once.
- Given the full suite, when `npm test` runs, then the rule-coverage gate passes with the smaller `pending`.

## Implementation Notes

- Implemented in this session without subagents (Oskar working solo, 2026-12-07). The review below was also run inline, one lens at a time (adversarial, edge cases, verification gaps).
- `app/test/draws.ts` (`drawTable`) builds a draw table from what an example states. Examples (c), (d) and (g) give the seed's results, not its numbers. Each deviation's u is the middle of its S24 interval.
- `eventRules` in `params.ts` holds `maxExternal`, `maxEvents`, `changeRequestPart` and the opportunities. The n = 3 threshold is `maxEvents − 1`. `params.test.ts` checks them against the rule text.
- A risk with p = 0 is treated as unable to occur (also as the R17 fallback). No concept has one today.
- The R19 sentence and revision 9 were added to `simulation-rules.md`, with `updated: 2026-12-07`.
- Verified: `npm test` 965 passed, 50 todo (was 58). `tsc --noEmit`, `npm run build` and `biome check src/engine test` are clean.

## Spec Change Log

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | verification-gap | No test covered the R18 replacement making a third external risk (n = 4, so no opportunity), which the Design Notes claim. | medium: a regression there would change the event count unseen. | patch: test "R18 with two risks occurring and no gap …" added. |
| 2 | adversarial | `events.ts` imports `deepFreeze` from `adviser/record`, so core engine code depends on an adviser file. | low: `record.ts` imports nothing, so there is no cycle. Moving it touches 3.x files. | rejected (low, the fix is more than a direct correction). |
| 3 | edge-case | `next()` can return undefined when it is pushed after the R17 fallback. | false: the fallback push runs only when `eligible.length > 0` and nothing is occurring, so `next()` has a candidate. The R18 push checks for undefined. | rejected |
| 4 | edge-case | Floating point in `u < p / 100` could misjudge a draw at the boundary (for example u = 0.40, p = 40). | false: `40 / 100` and the literal 0.4 are the same double, so 0.4 < 0.4 is false, as the strict rule requires. The test "exactly 0.30 gives none" pins the same edge for S38. | rejected |
| 5 | verification-gap | The AC's "2 only when no other risk can occur and there is no overrun" is not asserted by the many-seed test (it checks only 2–4). | low: the two-event case itself is pinned by the n < 3 test. | rejected (low) |
| 6 | adversarial | "next-lowest u ÷ p" in R18 could mean next after the R17 fallback risk, not the lowest among the risks not occurring. | false: both readings pick the same risk, since the fallback took the lowest ratio and the replacement takes the lowest of the rest. | rejected |

## Design Notes

R18's replacement risk is an extra external risk. If two risks qualified and there is no gap, three external risks occur (n = 4 with E8). The rules say "one more external risk takes its place", and FR-19's limit of 3–4 events still holds.

`u ÷ p` is compared as `u × 100 ÷ p` in floating point. Only ordering matters, and a tie (practically impossible) falls back to R10 order.

## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass, and the (c), (d), (g), (i) answers for R16–R19 and R33 no longer show as todo.
- `npm run build` -- expected: success.
- `npx biome check src/engine` -- expected: clean (Biome may be blocked locally; CI runs it).
