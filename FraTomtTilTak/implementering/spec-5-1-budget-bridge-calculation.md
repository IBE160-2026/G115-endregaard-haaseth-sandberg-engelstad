---
title: 'Story 5.1: Budget bridge calculation'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '4c4e166f35db6f3dfee65572373bcaf171b9fb50'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The debrief must split the difference from the target cost into causes (FR-24, R26), but the engine has no bridge and no AI path (R26 run 3): story 4.5 builds the AI's recommendation per event and leaves "the final AI path (R26 run 3)" to Epic 5.

**Approach:** Two pure engine functions. `aiPath` replays the approved plan with every event handled as the AI recommends in that run (run 3). `bridge` returns the runs (plan, run 2, run 3, the student's run 4), the four R26 causes in whole NOK, which sum exactly to final cost minus target cost, and the reserve as a separate R13 line, not a cause. No UI (story 5.4).

## Decision (Hedda, 2026-12-07, after implementation; a proposal until the group confirms)

Run 3 follows R26 as written: every event as the AI recommends **in the AI's own run**. In that run E1 is already on overtime, so at E5 overtime is heavy overtime (R20, story 4.4), which the AI ranks above the alternative. Run 3 in example (d) is therefore 173.690 (week 67), not the document's 173.800, and (g) 172.790 (week 68), not 172.900; causes 3 and 4 move by 0.110 MNOK, causes 1, 2 and the total are unchanged. The tables in examples (d) and (g) rank E5 from the student's state and predate heavy overtime on risk events. They are a group point (proposal: correct the examples in a document PR the group confirms); until then the document's run 3 and cause 3/4 answers stay `it.todo` with the reason.

## Boundaries & Constraints

**Always:**
- **R26 as written** (simulation rules §3, R26, R13, R24): cause 1 the plan = `costExclReserve − target`; cause 2 the schedule estimate = `run2 − costExclReserve`, run 2 = actual durations, no events; cause 3 events = `run3 − run2`, run 3 = run 2 + every event handled as `recommend` ranks it in that run (its difficulty and reliability draws apply); cause 4 the student's decisions = `final − run3`, run 4 = the student's playthrough. Every run is a `replay` with the R24 forecast (no `visibleAt`).
- **Exact sum:** causes are differences of whole-NOK run costs; their sum equals `final − target` with no extra rounding.
- **Reserve line:** `reserveUse(plan, final)` (R13: cost used, weeks used, ran out), returned beside the causes, never added to them.
- **Inputs:** the approved plan, the draws, the difficulty, the student's stage 2 decisions as effects in event order, and the targets (default `targets()`). Stage 2 decisions are not in the playthrough log yet (story 4.7), so they are a parameter.
- **AI path** reuses `selectEvents`, `eventOptions`/`modeAt`, `recommend` and `replay` exactly as story 4.5's tests walk them (`adviser/recommend.test.ts` `walk`), picking the recommended option instead of the first. Hiring is ranked at h = 12, as in 4.5.
- Pure, deterministic, deeply frozen output; ids and integers only (AD-9/AD-10). Rule ids start test titles.
- `worked-examples.test.ts`: the R26 answers in examples (d) and (g) become computed; R26 leaves `pending` in `rule-coverage.test.ts` (ceiling 4 → 3).

**Never:**
- No UI, text or content (story 5.4); no trust, goals or decision impact (5.2, 5.3).
- No change to `replay`, `recommend`, the rules, parameters or planning documents.
- No new stage 2 command or log kind (4.7).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Example (d) | plan c, draws `tableCD()`, student E1 delay, E5 impact, E8 later | runs 163.354/49, 168.154/65, run 3 per the Decision (173.690/67), 174.354/69; causes −7.646, +4.800, then events + decisions = +6.200; sum +3.354 | N/A |
| Example (d) reserve | same | cost used 3.000 of 3.000, weeks used 4 of 4, ran out | N/A |
| Example (g) | as (d), opportunity draws 0.20/0.20, student also takes O1 | run 3 per the Decision (172.790/68), final 173.454/70; causes −7.646, +4.800, then events + decisions = +5.300; sum +2.454 | N/A |
| Many seeds | 300 seeds × concepts × choices × difficulties, student = any valid option per event | causes sum exactly to final − target; run 3 = `aiPath` | N/A |
| Student follows the AI | decisions = the AI's | cause 4 = 0 | N/A |
| Wrong decision count | decisions shorter or longer than the events | — | throws (programmer error) |

</frozen-after-approval>

## Code Map

- `engine/replay.ts:67` `replay(plan, draws, policy, {visibleAt?}) → Run {parts, events, cost, week}`; `Policy = (event, index) => Effect | null` (null = no effect, so run 2 = `replay(plan, draws, () => null)`); `ReplayPlan` :33; `modeAt` :111; `reserveUse(plan, {cost, week})` :158 (R13 line).
- `engine/events.ts:84` `selectEvents(plan, draws) → {actual, events}`; `GameEvent` :15.
- `engine/options.ts:225` `eventOptions(event, {concept, choices, W, mode, h?})`; `Option {id, effect, h?}`.
- `engine/adviser/recommend.ts:35` `recommend(plan, draws, difficulty, decisions, index, options, visibleAt) → {record, forecasts}`; `record.values.index` is the chosen option. Options without `h`.
- `engine/adviser/recommend.test.ts:37-52` `walk()` -- the loop to turn into `aiPath` (push the recommended option's effect, not `options[0]`); :103-116 the seed-loop pattern for the many-seeds test.
- New `engine/adviser/aiPath.ts` (also used by path comparison 4.8 and the debrief AI path 5.6) and `engine/debrief/bridge.ts` (spine: `engine/debrief` holds bridge, trust, goals, impact).
- `engine/worked-examples.test.ts` -- (after the Decision: R26 stays out of `built`, only the document-matching answers are computed) (d) :513-521 and (g) :648-654 hold the R26 values without `actual`; fixtures `planC` :135, `replayPlanC` :160, `tableCD(opportunity?)` :152, `decide` :167, `studentD` :175; event order (d) E1, E5, E8, (g) E1, E5, O1, E8. Add `actual`, put `'R26'` in `built` (:960-987), add `it('R26 examples (d), (g): …', () => checkRule('R26'))` as at :1013-1027.
- `engine/rule-coverage.test.ts:12-21` -- remove `'R26'`, ceiling 3.
- `test/draws.ts:19` `drawTable` -- reliability 0.5, easy: the AI picks the best option.

## Tasks & Acceptance

**Execution:**
- [x] `engine/adviser/aiPath.ts` + test -- run 3 for a plan, draws and difficulty.
- [x] `engine/debrief/bridge.ts` + test -- runs, causes, reserve line; I/O rows.
- [x] `engine/worked-examples.test.ts`, `engine/rule-coverage.test.ts` -- R26 computed, off pending.

**Acceptance Criteria:**
- Given any plan, draws, difficulty and valid decisions, when `bridge` runs, then the four causes sum exactly to final cost minus target cost and the reserve is not one of them.
- Given `npm test`, `npm run build`, `npm run lint`, then all pass.

## Implementation Notes

- Built on `feat/5-1-budget-bridge`, branched from `chore/logg-hedda-2026-12-07` (= `main` `9429e68` + one log commit, carried into this PR by Hedda's choice).
- New: `engine/adviser/aiPath.ts` (`aiPath(plan, draws, difficulty) → {run, effects, records}`, hiring ranked at h = 12) and `engine/debrief/bridge.ts` (`bridge(plan, draws, difficulty, decisions, target = targets()) → {runs: {plan, estimate, ai, final}, causes, reserve, target}`; `RangeError` on a wrong decision count).
- Run 3 per the Decision: E5 heavy overtime in the AI's run; pinned by "R26 per the story 5.1 Decision" tests (173.690/67, 172.790/68, causes −7.646, +4.800, +5.536, +0.664). The document's 173.800/172.900 and causes 3/4 stay open (`it.todo` / rows without `actual`), R26 out of `built`, R26 off `pending` (ceiling 3), as for R30.
- 300-seed tests build each seed's plan from its concept and offered responses (`planFor`).
- Not done: nothing manual (engine only).
- Verified 2026-12-07: `npm test` 1033 passed, 23 todo (58 files); `npm run build` and `npm run lint` clean.

## Spec Change Log

- 2026-12-07, after implementation. **Trigger:** run 3 built as R26 says ("in that run") gives 173.690 in example (d) and 172.790 in (g), against the document's 173.800 and 172.900 (heavy overtime at E5, R20). **Amended (frozen block, by Hedda):** the Decision section and the (d)/(g) I/O rows follow R26 as written; the document's run 3 and cause 3/4 figures are a group point. **Avoids:** code that contradicts the rule text to match an outdated table. **KEEP:** `aiPath`, `bridge` and all tests as built.

## Review Triage Log

| # | Layer | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|---|
| 1 | verification-gap, blind | The decided run 3 (173.690/172.790, heavy overtime at E5) and causes 3/4 are not asserted | medium | patch | True: `runs.ai` is only compared with `aiPath` itself and causes 3+4 as a sum. Pinned in a test named after the Decision. |
| 2 | blind, edge | Causes 1, 2 and the sum match the document but the bridge rows stay uncomputed | low | patch | True; the rows are split so those values are computed, run 3 and causes 3/4 stay open. |
| 3 | edge | The 300-seed tests reuse `planC`'s `costExclReserve` and `upfront: 0` for other concepts and choices | medium | patch | True: rankings and cause 1/2 ran on inconsistent plans. Each seed now builds a consistent plan. |
| 4 | blind, edge | `last_updated` in sprint status went backwards (17:30 → 13:24) | low | patch | True; restored. |
| 5 | blind | `epic-5-context.md` states run 3 = 173.800 as fact | low | patch | True; the open point is added beside it. |
| 6 | blind | The deferred entry says `it.todo` in `worked-examples.test.ts` and has no owner or target | low | patch | True; wording fixed, owner and target added. |
| 7 | blind | The Decision is one member's choice but is labelled a decision | low | patch | True (group rule: unapproved decisions are proposals); heading says proposal. |
| 8 | blind | The spec's Code Map still says to put R26 in `built` | low | patch | Code Map note added; the frozen block's Decision explains why R26 stays out. |
| 9 | edge | `bridge` accepts holes, `null` or invented effects as decisions | low | reject | Decisions come from the engine's own options (story 4.7 will validate commands); guards for undemonstrated input. |
| 10 | edge | A non-integer target breaks whole-NOK causes | low | reject | The default `targets()` is whole NOK; callers pass engine values. |
| 11 | blind | R26 leaves `pending` while partly built | low | reject | Same pattern as R30 (story 3.1); the open part is tracked in `deferred-work.md`. |
| 12 | blind | `aiPath` is computed more than once and replays per event | low | reject | Pure and fast at 3–5 events; 4.8 and 5.6 can pass a precomputed path when they need it. |
| 13 | blind | The 300-seed `aiPath` test mirrors the loop it tests | low | reject | The pinned (d)/(g) values (#1) now catch shared logic errors on the worked examples. |

## Verification

**Commands:**
- `cd FraTomtTilTak/app && npm test && npm run build && npm run lint` -- expected: all pass; R26 covered, 3 pending.
