---
title: 'Story 5.2: AI trust and learning goals'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: 'c7c0683cb82c9c432be6ce58dc881bc4650883e4'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-5-context.md'
  - '{project-root}/FraTomtTilTak/implementering/spec-5-1-budget-bridge-calculation.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The debrief must say how the AI did (FR-28, R27) and which learning goals the student missed (FR-27, R28, PRD §4.10). The engine has the stage 1 suggestions (3.1), the AI's recommendation per event (4.5) and the replay, but no trust count and no goal check.

**Approach:** Two pure engine functions in `engine/debrief/`. `trust` counts recommendations (stage 1 duration suggestions and stage 2 event recommendations), followed, right, and right but not followed. `goals` returns the four learning goals, each missed or not, with the decision(s) that missed it. Both take the student's stage 2 choices as options (id and, for hiring, `h`), because "followed" compares the student's option with the AI's. No UI (story 5.6).

## Boundaries & Constraints

**Always:**
- **R27 as written:**
  - Stage 2: the AI's recommendation is `recommend` in the **student's** playthrough (the student's earlier choices). It is followed when the student chose the same option; any hire follows a hire recommendation, whatever `h`. It is right when replaying the student's playthrough with only that one decision swapped for the AI's option (hire at `h = 12`) gives a final cost **equal to or lower than** the student's final cost.
  - Stage 1: one suggestion per main part (R12/R6 reference). Followed when the estimate equals the suggestion; right when `|actual − suggestion| ≤ 0.20 × suggestion` (S25), compared exactly.
  - Returned: recommendations, followed, right, right but not followed, plus one record per recommendation (stage, subject, followed, right).
- **R28 as written**, each goal with `missed` and its evidence (event or risk ids):
  - Time costs money: at some event the student took the option with the latest completion while a faster option had extra cost `< S14 × weeks saved`. Opportunities never miss it (R33).
  - Resources have limits: hired where overtime saved at least as many weeks for a lower extra cost (with the student's `h`), or chose heavy overtime (kept it after the cap warning).
  - Risk is managed: in stage 1 a known risk was accepted while reduce or avoid had a **strictly** lower expected total (R11, exact), or the cost or time reserve ran out (R13 on the final result). Ties do not count; whether the risk occurred does not matter.
  - AI advice is worth weighing: (followed and not right) + (not followed and right) `≥` half of all recommendations (stage 1 and 2).
- **Inputs:** approved plan, draws, difficulty, the student's choices `{ option, h? }` in event order; resolved to effects with `eventOptions` in the student's state. The R26 bridge from 5.1 is unchanged.
- Pure, deterministic, deeply frozen; ids and integers only. Test titles start with the rule id. R27 and R28 leave `pending` (ceiling 3 → 1) and their worked-example answers in (c), (d) and (f) become computed.

**Never:**
- No UI or text (5.6); no decision impact (R30, 5.3); no change to `recommend`, `replay`, `bridge` or the rules.
- No stage 2 command or log kind (4.7).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Example (d) trust | student E1 delay, E5 impact, E8 later | stage 2: 3, 0 followed, 3 right; stage 1: 6, 1 followed, 4 right; totals 9, 1, 7, 6 | N/A |
| Example (d) goals | same | time, risk and AI advice missed; resources not | N/A |
| E5 tie | (d), E5 accept vs reduce both 1.280 | E5 does not count for the risk goal; E2 (0.175 vs 0.135) does | N/A |
| Example (c) | taking the delay at the overrun | time missed (0.546 < 0.600) | N/A |
| Example (f) | hire 4 or 8 at the overrun | resources missed; hire 12 or 16 not | N/A |
| Hire with another h | AI recommends hire, student hires 8 | followed | N/A |
| Follows everything | student = AI options, estimates = suggestions | followed = recommendations; AI-advice goal missed only if followed ones are not right ≥ half | N/A |
| Wrong count / unknown option | choices length ≠ events, or an option not offered | — | throws (programmer error) |

</frozen-after-approval>

## Code Map

- `engine/adviser/recommend.ts:35` `recommend(plan, draws, difficulty, decisions, index, options, visibleAt)` and `walk` in `recommend.test.ts:37-52` -- the student's-state loop: replay the student's choices so far, `modeAt`, `eventOptions`, then `recommend` (options without `h`).
- `engine/options.ts:225` `eventOptions(event, {concept, choices, W, mode, h?})`; `Option {id, effect, h?}`; option ids incl. heavy overtime and hire; `forecastOptions` :250 for extra cost and completion per option.
- `engine/replay.ts:67` `replay`, `modeAt` :111, `reserveUse` :158 (ran out); `engine/events.ts:84` `selectEvents` (`actual` durations for stage 1 "right").
- `engine/adviser/aiPath.ts`, `engine/debrief/bridge.ts` (5.1) -- same inputs and patterns; keep `bridge` as is.
- `engine/risks.ts` `knownRisks`, `responseOutcomes` (`expectedExact`), `engine/concept.ts` `referenceDurations`; `engine/adviser/suggest.ts` for the stage 1 suggestions.
- `engine/data/params.ts` S14 (0.300 per week), S25 (20 %).
- `engine/worked-examples.test.ts` -- R27/R28 answers: (c) :495, (d) :583-600, (f) :652; fixtures `planC`, `tableCD`, `studentD`; example (f) fixtures nearby.
- `engine/rule-coverage.test.ts` -- remove `R27`, `R28`; ceiling 1.

## Tasks & Acceptance

**Execution:**
- [x] `engine/debrief/trust.ts` + test -- R27.
- [x] `engine/debrief/goals.ts` + test -- R28.
- [x] `engine/worked-examples.test.ts`, `rule-coverage.test.ts` -- answers computed, off pending.

**Acceptance Criteria:**
- Given example (d), when `trust` and `goals` run, then they give the figures in the I/O matrix.
- Given `npm test`, `npm run build`, `npm run lint`, then all pass.

## Implementation Notes

- Built on `feat/5-2-ai-trust-and-goals`, branched from `feat/5-1-budget-bridge` (PR #76, not merged); the PR targets that branch.
- New: `engine/debrief/trust.ts` (`trust(plan, draws, difficulty, choices) → {recommendations, followed, right, rightNotFollowed, records}`; also exports `StudentChoice {option, h?}` and `studentSteps`, which resolves the choices to options in the student's state and is shared with goals) and `engine/debrief/goals.ts` (`goals(plan, draws, difficulty, choices) → Goal[]` in the order time, resources, risk, ai; each `{id, missed, evidence}`, risk also `ranOut`). Wrong count or an option the event does not offer throws `RangeError`.
- Readings: "extra cost" is the difference in the options' effect costs, and weeks saved is the difference in R24 final weeks from the student's state. For the time goal, the student's list of options is used (hiring at their `h`, or at the default when they did not hire). The AI-advice evidence is the subjects of the records (parts and event ids).
- The test where any hire follows a hire recommendation uses precast, 2 floors, with a frame estimate of 1 (W = 3): there hiring 12 saves a week for 0.293 and the AI recommends it. On the example plans the AI never recommends hiring.
- Verified 2026-12-07: `npm test` 1050 passed, 17 todo (60 files); `npm run build` and `npm run lint` clean; R31 is the only pending rule.

- After review: the R27 "right" swap re-resolves every later choice by option (and `h`) in the swapped state (`studentSteps(..., swap)`); overtime and heavy overtime count as the same choice. **Reading added (a proposal for the group):** if the swapped state no longer offers a later choice at all (e.g. overtime on a part the AI hired), the event's first option (the delay or the impact) is used; R27 does not say. Logged in `deferred-work.md`.
- `h` applies only to `hire`; `studentSteps` output is frozen.
- The risk goal's `avoid` branch is unreachable on today's data (avoid costs 0.5 × I, accept p × I, and no known risk has p > 50 %); untested.
- Sprint status: 5.2 → `review`.
- Verified 2026-12-07: `npm test` 1056 passed, 17 todo (60 files); `npm run build` and `npm run lint` clean.

## Spec Change Log

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | blind, edge | The R27 swap reuses the student's pre-resolved later effects, so a state-dependent later effect (heavy overtime premium) is mis-costed | medium | patch | True: `options.ts` builds heavy overtime as the heavy premium less the overtime premium already paid. Later choices are re-resolved by option in the swapped state; tested. |
| 2 | edge | `h` is applied to options other than hire | low | patch | True; `h` only for `hire`. `studentSteps` output is now frozen too. |
| 3 | verification-gap | Risk goal missed only through a reserve that ran out is untested | low | patch | Mutation `missed: risk.length > 0` passed all tests. Test added. |
| 4 | verification-gap, blind | AI-advice "≥ half" boundary untested; the test recomputed the formula | low | patch | Mutation `>=` → `>` passed. Hand-computed exactly-half case added. |
| 5 | verification-gap | Stage 1 "≤ 20 %" boundary untested | low | patch | Mutation `<=` → `<` passed. Exactly-20 % case added. |
| 6 | verification-gap | Time goal's "latest completion" guard untested | low | patch | Deleting the guard passed. Case added where the data allow it. |
| 7 | verification-gap, blind | O2 exclusion untested | low | patch | Removing the O2 check passed. O2 case added. |
| 8 | verification-gap | Risk goal's `avoid` branch untested | low | patch | Dropping it passed; tested if some concept has avoid strictly cheaper, otherwise noted as unreachable on current data. |
| 9 | blind | Resource check compares hire with whichever overtime option is listed first | low | reject | An event offers either overtime or heavy overtime for a part, not both (R20). |
| 10 | blind | Opportunity ids hard-coded | low | reject | O1 and O2 are the fixed set in R33; a new one changes the rules and the tests. |
| 11 | blind | `ranOut` does not say whether cost or time ran out | low | reject | Story 5.6 can read `reserveUse` for the wording; the goal only needs missed or not. |
| 12 | blind | A missing stage 1 response defaults to accept | false | reject | An approved plan has a response for every known risk (`derive().canApprove`). |
| 13 | blind | Unchecked index cast on the AI's record | low | reject | `recommend` always returns an index into the options it was given (story 4.5). |
| 14 | blind | Spec `in-review` vs sprint `in-progress` | false | reject | Sprint status syncs at presentation. |
| 15 | blind | Repeated replays (`studentSteps`, forecasts) | low | reject | 3–5 events; pure and fast. |
| 16 | blind | Example (d) fixtures copied in three test files | low | reject | Test-only; worth a shared `test/` module when 5.3 needs them again. |
| 17 | blind | `evidence` is `string[]`, mixing part, event and risk ids | low | reject | Each goal's evidence has one kind except AI advice, whose subjects match the trust records (stage known there). |
| 18 | blind | Tie for the latest completion counts as "latest" | low | reject | Reading noted: R28 names "the option with the latest completion"; a tie for latest is still the latest. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass; 1 rule pending.
