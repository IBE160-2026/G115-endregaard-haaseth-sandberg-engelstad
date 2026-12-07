---
title: 'Story 5.3: Decision impact'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: 'ae1bfebfa037373cb863637bf9559cf87dcdecea'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-5-context.md'
  - '{project-root}/FraTomtTilTak/implementering/spec-5-2-ai-trust-and-learning-goals.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The debrief must show which of the student's decisions weighed most (FR-38, R30, S43), but the engine only has the R30 closeness check (3.1). The ranking in example (k) is still `it.todo`.

**Approach:** A pure `engine/debrief/impact.ts`: for every decision (floors, system, each risk response, the reserve, each stage 2 event, each estimate) one row with its cost and week impact as R30 defines it, ranked, with the "small" label. Every non-estimate row is a `replay` with one decision swapped (AD-9). Same inputs as story 5.2's `trust`/`goals`. No UI (story 5.4).

## Boundaries & Constraints

**Always:**
- **Decisions measured against the result** (R30): floors, system, each known risk's response, the reserve and each stage 2 event. Impact = the final cost and week with that one decision replaced, minus the student's (so in (k) E5 accept → reduce is −0.960 and E2 accept → reduce +0.100), the decision being replaced by the reference plan's choice (stage 1: 7 floors, steel, R12 responses, R12 reserve) or the AI's recommendation in the student's playthrough (stage 2, hire at `h = 12`), everything else unchanged. A decision equal to its comparison has impact 0. Unused reserve is not spent (R13), so the reserve row follows the replay.
- **Event set changes** (AD-9, story AC): when a stage 1 swap changes which events occur, the student's stage 2 choices are kept (by option, re-resolved in the swapped state as in story 5.2) for events that still occur, and the AI's recommendation handles new ones.
- **Estimates measured against the plan:** `S14 × (actual − estimate)` and `actual − estimate` weeks for parts 2–6; the permit 0 NOK and `actual − estimate` weeks. The estimate rows sum exactly to bridge cause 2 (`bridge` from 5.1).
- **Ranking:** by absolute cost impact, largest first; ties go to the earlier part (R6 order; decisions without a part first), then to the earlier decision (floors, system, estimates, responses, reserve, events in order). **Small** when `|cost| < S43` **and** `|weeks| < 3`. The top three are marked.
- Each row: kind (`floors`, `system`, `response`, `reserve`, `event`, `estimate`), subject id, the student's and the compared option, cost (NOK), weeks, small, rank. Pure, deterministic, deeply frozen; ids and integers only.
- Example (k)'s ranking answers become computed; R30 joins `built` for the ranking answers (its 5.1/3.1 closeness and run 3 notes stay as they are).

**Never:**
- No UI or wording (*"Planen skjulte …"* is story 5.4's text); no change to `bridge`, `trust`, `goals`, `replay` or `recommend`.
- No change to the rules or examples; no new parameter.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Example (k) | the playthrough of (d), final 174.354 / week 69 | rank 1 ground estimate +1.800/+6, 2 interior +1.500/+5, 3 E5 response −0.960/−2, then frame +0.600/+2, envelope +0.600/+2, E8 −0.400/+2, handover +0.300/+1, E5 event −0.100/−2, E2 response +0.100/0, E1 −0.054/−2 | N/A |
| (k) zeros | permit estimate, E4, E3, floors, system, reserve | impact 0 | N/A |
| (k) labels | same | rows 1–3 not small, rows 4–10 small | N/A |
| (k) tie | frame and envelope both 0.600 | frame first (earlier part) | N/A |
| Cause 2 | estimate rows of (k) | sum 4.800 and 16 weeks = bridge cause 2 | N/A |
| Event set changes | a floors swap that removes or adds an event | kept choices for surviving events; AI handles new ones; no throw | N/A |
| Small vs weeks | cost < 0.900 but weeks ≥ 3 | not small | N/A |

</frozen-after-approval>

## Code Map

- `engine/debrief/trust.ts` (5.2) -- `StudentChoice {option, h?}`, `studentSteps(plan, draws, choices, swap?)` (re-resolves later choices by option, overtime = heavy overtime, first option when a choice is no longer offered); reuse for stage 2 swaps and for keeping choices after a stage 1 swap.
- `engine/debrief/bridge.ts` (5.1) -- `bridge(...)` cause 2 for the sum check; `engine/adviser/aiPath.ts` pattern for AI choices on new events.
- `engine/adviser/recommend.ts` `recommend` (AI option in the student's state); `engine/options.ts` `eventOptions`; `engine/replay.ts` `replay`, `modeAt`, `reserveUse`; `engine/events.ts` `selectEvents` (event set per plan: match surviving events by id and part).
- Stage 1 swaps: `engine/targets.ts` `suggestedPlan`, `fixed.referenceConcept` (7 floors, steel), `engine/risks.ts` `suggestedResponses`, `suggestedReserve`, `exposure`; `engine/concept.ts` `baseCost`, `planCost`, `planWeek` -- rebuild the plan with one field swapped, keeping the student's estimates.
- `engine/data/params.ts` S14, S43.
- `engine/worked-examples.test.ts` -- example (k) R30 rows :936-980 (ranked impacts, small rows 4–10, estimate sum); the `R30 example (k)` describe near :1176 (closeness only today).

## Tasks & Acceptance

**Execution:**
- [x] `engine/debrief/impact.ts` + test -- R30 rows, ranking, labels; I/O rows.
- [x] `engine/worked-examples.test.ts` -- (k) ranking answers computed.

**Acceptance Criteria:**
- Given example (k), when `impact` runs, then ranks, values and labels match the I/O matrix and the estimate rows equal bridge cause 2.
- Given `npm test`, `npm run build`, `npm run lint`, then all pass.

## Implementation Notes

- Built on `feat/5-3-decision-impact`, branched from `feat/5-2-ai-trust-and-goals` (PR #77, not merged; it shares `worked-examples.test.ts`, sprint status and `deferred-work.md` with 5.1 and 5.2); the PR targets that branch.
- New: `engine/debrief/impact.ts` (`impact(plan, draws, difficulty, choices) → ImpactRow[]`, ranked; each row `{kind, subject, part, student, compared, cost, weeks, small, rank, top}`). Subjects: `floors`, `system`, `reserve`, the part (estimate), the risk id (response) or the event id. `student`/`compared` are floors, weeks, ids, or the reserve `{weeks, cost}`. Wrong choice count throws `RangeError` (via `studentSteps`).
- Readings (proposals for the group; R30 does not say):
  - A response row's part is the risk's part (`Risk.part`), so in a tie it sorts with that part; floors, system and reserve have no part.
  - The stage 1 comparison for responses and reserve is R12 for the student's concept (`suggestedPlan(plan.concept)`); for 7 floors steel this is the reference plan. Floors and system come from `fixed.referenceConcept`.
  - A floors or system swap keeps the student's estimates and reserve and carries the responses; a known risk of the swapped concept with no (offered) student response gets its R12 suggestion.
  - After a stage 1 swap, an event "survives" when the same id fires at the same part; otherwise the AI decides it (so an overrun that moves part is new). Kept choices are re-resolved by option as in `studentSteps` (overtime ≈ heavy overtime; first option if no longer offered).
  - A stage 1 decision equal to its comparison is 0 without a replay; stage 2 rows always replay (a hire at another `h` than 12 can differ from the AI's hire).
- After review: `trust.ts` exports `resolveChoice` and `OVERTIME`, shared by `studentSteps` and `impact`'s kept choices (a refactor with no change in behaviour; the trust and goals tests are unchanged). Event rows carry `index`. The reserve in a row is a copy, so the caller's plan is never frozen. `isSmall` and `carryChoices` are exported for tests. New tests pin literal values for a kept hire at h = 8, overtime turning into heavy overtime, the first-option fallback, the CLT → steel row, and the S43 boundaries.
- Verified 2026-12-07: `npm test` 1067 passed, 13 todo (61 files); `npm run build` and `npm run lint` clean. Example (k) matches all ten rows, the zeros, labels, tie and cause 2.

- Deviation from "Never": `debrief/trust.ts` was refactored (no behaviour change) to export `resolveChoice` and `OVERTIME`, so `studentSteps` and `impact` share one way to re-resolve a kept choice (review #2). The 5.2 tests pass unchanged.
- R30 lists the reserve as a decision, but its row is always 0: `replay` never spends unused reserve (R13). Raised for the group in the PR and `deferred-work.md`.
- Sprint status: 5.3 → `review`.
- Verified 2026-12-07: `npm test` 1073 passed, 13 todo (61 files); `npm run build` and `npm run lint` clean.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | blind, edge | `impact` freezes the caller's `plan.reserve` (rows hold the caller's object) | medium | patch | True: `deepFreeze` freezes in place; the test even asserted it. Copied. |
| 2 | blind | Re-resolution of kept choices is a copy of `studentSteps` | low | patch | True; one shared resolver exported from `trust.ts`. |
| 3 | verification-gap, blind | System swap's cost/weeks and the R12-suggestion branch of `carryChoices` untested | medium | patch | Mutating the branch passed all tests. Row pinned with literal values. |
| 4 | verification-gap, blind, edge | Kept choices after a stage 1 swap (hire `h`, overtime → heavy overtime, first-option fallback) untested; floors test rebuilt the expected value with the code's own loop | medium | patch | Mutations passed. Cases added with literal values. |
| 5 | blind | "Small" boundaries (exactly 3 weeks, exactly 0.900) untested | low | patch | Boundary rows added. |
| 6 | blind | Event rows lack the event index for story 5.4 | low | patch | `index` added. |
| 7 | blind | Cause-2 test reads `causes[1]` | low | patch | Lookup by id. |
| 8 | edge | The reserve row is always 0: `replay` never reads the reserve | low | reject | True and intended by R30/R13 (example (k): "the reserve is also 0, because unused reserve is not spent"). Raised in the PR as a note for the group: R30 lists a decision that can never weigh. |
| 9 | edge, blind | Floors/system swaps also carry responses and keep the student's estimates | low | reject | Recorded readings (Implementation Notes, proposals for the group); the swapped concept needs a response for every known risk. |
| 10 | edge | An E1 that survives with a different size keeps the student's choice | low | reject | Same event and part; the student's decision is the option, as in story 5.2. |
| 11 | edge | The reserve row's student/compared are `{weeks, cost}` objects, not scalars | low | reject | Objects of integers; story 5.4 words the reserve row on its own. |
| 12 | blind | Only `easy` difficulty tested | low | reject | Difficulty only enters through `recommend`, tested in stories 4.5 and 5.1. |
| 13 | blind | Spec/sprint status, stale Code Map names, `part`/`top` not in the frozen fields | low | reject | Status syncs at presentation; the extra fields and readings are in the Implementation Notes and flagged in the PR. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass.
