---
title: 'Story 4.2: Replay and forecasts'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: 'b721c43e5e61bd7b3ba361b8ee92f607b6f50c5c'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Events can be selected (4.1), but nothing computes what a playthrough costs and when it finishes once decisions are made. The full forecast (R24), the visible forecast (R34), the reserve in stage 2 (R13) and playback (`timelineAt`) all need one calculation, or they will drift apart.

**Approach:** Add `engine/replay.ts`: one pure fold over the six parts. `replay(plan, draws, policy, { visibleAt? })` applies each decided event's effect at its part's start and returns a `Run`: the start and finish of every part, the cost, the week, and each event with its effect. The full forecast is `replay` without `visibleAt`, and the visible forecast is `replay` with `visibleAt: week`. Add `timelineAt(run, week)` for playback and `reserveUse(plan, result)` for R13.

## Boundaries & Constraints

**Always:**
- **Effect.** An event's effect is plain data, `{ cost, idle, work? }`, in whole NOK and whole weeks. `idle` adds idle weeks to the event's part (R19). `work` replaces the part's work weeks: overtime and hiring compress only work weeks, and when several effects at one part set `work`, the last one counts. A policy returns an effect for a decided event and `null` for an undecided one. An undecided event has no effect, but the overrun is still in the actual duration (R18, R34).
- **The fold.** The permit starts at week 0. Each part starts when the previous one finishes, and its duration is its work weeks plus its idle weeks. Cost is `baseCost(concept, construction weeks incl. idle) + plan.upfront + Σ effect costs`, so upfront response costs are part of every run's cost (epics 4.2 assumption, rules R34 "Start and end"). The week is the handover's finish.
- **Visible view (R34).** With `visibleAt: w`, a part whose start in this same fold is ≤ w counts at its actual duration. Any later part counts at the student's estimate (`plan.durations`). The permit has always started.
- **R13 (revision 10).** Used = `min(reserve, max(0, result − plan without reserve))`, for cost (against `plan.costExclReserve`) and for weeks (against the sum of the estimates). The reserve ran out when either overrun is larger than its reserve. `reserveUse` takes any `{ cost, week }`: the visible forecast for the card, and the final result for R28 and the debrief.
- **`timelineAt(run, week)`.** It clamps the cursor to the start week of the first undecided event, and to the run's last week. For each part it gives the whole weeks done and the duration, and it gives the index of the event it is waiting for, or null.
- The figures follow the rules document where `epics.md` still shows pre-revision-3 figures (retro A3). Examples (c), (d) and (h) in the rules are the oracle.

**Never:**
- No option building (R20–R23, R33 options: stories 4.3 and 4.4) and no AI ranking (4.5). Tests and fixtures pass effects built from the example's own figures, or from `params` for impacts the rules state directly (E5's 4 weeks and 2.000, E8 later 3.000).
- No playthrough command, `derive`, UI or rules-document change.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| (c) take the delay | plan C, draws (c), E1 decided with no effect | full: 168.154, week 65 | N/A |
| (c) overtime effect | E1 `{ work: 14, cost: 546000 }` | full: 168.100, week 63 | N/A |
| (h) week 0 | nothing decided, `visibleAt: 0` | visible 163.354, week 49; full 168.154, week 65 | N/A |
| (h) week 12 | E1 undecided, then take the delay, `visibleAt: 12` | 165.154, week 55 both before and after the decision | N/A |
| (h) week 12, overtime | E1 overtime, `visibleAt: 12` | 165.100, week 53 | N/A |
| (d) student path | E1 delay, E5 `{ idle: 4, cost: 2000000 }`, E8 `{ cost: 3000000 }` | 174.354, week 69; reserve: 3.000 used, 4 weeks used, ran out | N/A |
| Upfront cost | plan with upfront 0.740 | every run's cost is 0.740 higher than with upfront 0 | N/A |
| Unspent reserve | result under plan without reserve | used 0 and 0, not ran out | N/A |
| Playback | (d) run, E1 undecided, cursor at 30 | stops at week 12 (ground start), waiting for event 0; permit 12 of 12 done | N/A |
| Playback end | all decided, cursor past the end | clamped to the run's week; every part fully done; waiting null | N/A |
| Bad input | negative `idle` or `work`, fractional weeks, `visibleAt` < 0 | throws | RangeError |

</frozen-after-approval>

## Code Map

- `app/src/engine/events.ts` -- `selectEvents(plan, draws)` → `{ actual, events }`, `GameEvent`, `EventPlan`. Reuse it; replay calls it.
- `app/src/engine/concept.ts:149` `baseCost(concept, weeks)` (plot + building + site overhead, rounded to 1,000), `constructionWeeks`, `totalWeeks`, `PARTS`.
- `app/src/engine/targets.ts:10` `Plan` -- `durations` (estimates), `reserve` `{ weeks, cost }`, `upfront`, `costExclReserve`. Take `Pick<Plan, 'concept' | 'durations' | 'choices' | 'reserve' | 'upfront' | 'costExclReserve'>`.
- `app/src/engine/adviser/record.ts` `deepFreeze` -- freeze the `Run`, as `events.ts` does.
- `app/test/draws.ts` `drawTable` -- draws for (c), (d), (h): deviations +20/+10/0/+30/−10 and risks `[0.9, 0.1, 0.9, 0.9]`.
- `app/src/engine/worked-examples.test.ts` -- `eventPlanC` and `tableCD` exist. Add `actual` to (c) R24 "take the delay" (:~355), (d) R13 (:~410) and R26 "run 4 (student)" if it fits, and (h) R34 week 0 and week 12 take the delay. Do **not** add R24, R26 or R34 to `built`, since their other answers need options from 4.3–4.5. Add a `describe` like the R30 one, with literal `it` titles per rule that call a checker for computed answers only. R13 can go into `built` (its only answer is (d)).
- `app/src/engine/rule-coverage.test.ts:12` -- remove R13, R24 and R34 from `pending`, and set `PENDING_CEILING` to 10.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/replay.ts` -- `Effect`, `Policy`, `Run`, `replay`, `timelineAt`, `reserveUse`.
- [x] `app/src/engine/replay.test.ts` -- one test per I/O row (titles start with R24, R34, R13 or R19 as fitting), plus a many-seeds test.
- [x] `app/src/engine/worked-examples.test.ts` -- wire the answers named in the Code Map.
- [x] `app/src/engine/rule-coverage.test.ts` -- shrink `pending`.
- [x] `implementering/sprint-status.yaml` -- 4-2 → `in-progress`.

**Acceptance Criteria:**
- Given 500 seeds on plans with varied estimates and every event decided with no effect, when `replay` runs with `visibleAt` past the last part's start, then it equals the full forecast. At week 0 the visible cost equals `costExclReserve`, and with permit estimate 12 the visible week equals the sum of the estimates (R34 "Start and end").
- Given any run, when `timelineAt` moves from week 0 to the end, then each part's done weeks never decrease and never exceed its duration.

## Implementation Notes

- Implemented and reviewed in this session, without subagents (Oskar working solo, 2026-12-07). The review was run inline, one lens at a time.
- `replay` calls `selectEvents` itself, so its signature follows AD-6: `(plan, draws, policy, options)`. Every event is recorded in firing order, with the week it fires and a copy of its effect.
- Worked examples: (c) R24 "take the delay", (d) R13 and (h) R34 at week 0 and at week 12 after taking the delay are computed. The other R24/R34 answers need options (4.3–4.5) and stay todos. R13 is in `built`. R26 "run 4" is not wired, because a running test titled R26 would fail the coverage gate while R26 is pending (Epic 5).
- Verified: `npm test` 986 passed, 46 todo (was 50). `tsc --noEmit`, `npm run build` and `biome check src/engine test` are clean. A full `biome check .` locally flags only untouched files (the known CRLF checkout issue).

## Spec Change Log

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | adversarial | `deepFreeze` on the run froze the caller's effect objects, a side effect on input. | low: a caller that reuses an effect object would throw when it mutates it later. | patch: the run stores a copy, and a test checks the caller's object is not frozen. |
| 2 | verification-gap | Nothing tested "the last `work` counts" when two effects hit one part (E1 and E5 at groundworks happen in example (d)), which the spec states. | medium: it is the rule 4.4's R22 option 3 (overtime on the part) will rely on. | patch: test added. |
| 3 | edge-case | `visibleAt` uses this fold's starts; with an earlier part at its estimate, a later part's start could differ from the real start. | false: an earlier part counts at its estimate only if it has not started, and then no later part has started either (starts only grow). | rejected |
| 4 | edge-case | Negative effect costs pass the checks. | false: they are needed. An opportunity saves money (S39, S40: −1.200, −0.800). | rejected |
| 5 | adversarial | `timelineAt` waits at the first undecided event even if a later one is decided. | false: decisions are made in firing order (the cursor stops at each), so a later decided event cannot exist in play. Tests that decide out of order still get a cursor that stops early, which is safe. | rejected |

## Design Notes

R34's "a part has started" uses the start in the same fold. Started parts count at their actual durations, so their starts equal the real starts, and an unstarted part's start does not matter for whether it has started.

The many-seed equality "R24 − R34 is the same for every option" is story 4.5's test. It needs options.

## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- expected: all pass, with fewer todos than 50.
- `npx tsc --noEmit -p .` and `npm run build` -- expected: clean.
- `npx biome check src/engine test` -- expected: clean.
