---
title: 'R1 F7: Rådgivers egen plan as a third reference path'
type: 'feature'
created: '2026-12-11'
status: 'done'
baseline_commit: 'cb612eb808687148800e080f56ea20129332d761'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Manual test round 1 (story 6.3, follow-up F7): after each event decision the student's path and the AI path (FR-22) are computed from the student's own plan. With an unrealistic plan and the recommended choices they are identical, so the comparison teaches nothing about the plan itself.

**Approach:** Keep FR-22 exactly as it is and add a third, clearly labelled reference, *Rådgivers egen plan*: the adviser's stage 1 plan for the student's concept (R12 via `suggestedPlan`), run through the same seed with the AI's choices (R25), shown as week and MNOK against the targets in one line under the path comparison after each decision, and once in the debrief.

Decisions (approved in advance by Trond, 2026-12-11; the recommended option each time):
- **Which plan.** `suggestedPlan(concept)` for the student's approved concept: reference durations, suggested responses, suggested reserve (R12). Not the R14 reference concept, so the line isolates the planning, not the concept choice.
- **Its events.** Events depend on the plan (R17 avoided risks, R18 gaps against the estimates, R33's count). The adviser's plan therefore gets its own events from the same seed by the same rules (`selectEvents`), and the AI decides each by R25 in its own run (as `aiPath`, R26 run 3). Actual durations are the same as the student's (R16 depends only on concept and draws).
- **After each decision.** The adviser's visible forecast (R34) at the same playback week as the student's comparison (`visibleAt` of `derivePaths`): its events in parts started by that week are decided as the AI decided them, later parts count at the adviser's estimates. This never reveals actual durations the student has not seen.
- **In the debrief.** The adviser's full final run (R24): final week and cost with R29 bands.

## Boundaries & Constraints

**Always:** pure and deterministic in `src/engine` (same seed + plan + difficulty → same figures); bands by R29 against `targets()`; Norwegian UI text in `src/content`.

**Never:** change R25/R26/R27/R30, `derivePaths`' existing `student`/`ai` figures, `deriveDebrief`'s existing fields, or any existing test or worked figure; edit `simulation-rules.md`, `prd.md`, `.logs/`, `sprint-status.yaml`, `epics.md`, `02. Arkiv/`; restyle the debrief or the event card. UI change is one added line in the path comparison and one in the debrief's AI section.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Worked check | steel 7, seed 115, easy | Adviser plan = reference plan; events E5 (week 12), E1 envelope +3 (week 35), E8 (week 46); AI picks overtime, overtime, now; final week 64, 172.452 MNOK (På mål / Litt over against 67 / 171) | N/A |
| Early decision | visible at week 12 | Only E5 decided; frame–handover at the adviser's estimates | N/A |
| Student's plan = adviser's plan | estimates and responses as suggested | Adviser line equals the AI path at every decision | N/A |
| No decision yet / no plan | — | Same errors as `derivePaths` / `deriveDebrief` | throws |

</frozen-after-approval>

## Code Map

- `app/src/engine/targets.ts` -- `suggestedPlan(concept)` (R12): the adviser's plan; reuse.
- `app/src/engine/adviser/aiPath.ts` -- `aiPath(plan, draws, difficulty)`: R26 run 3, AI effects per event; reuse unchanged.
- `app/src/engine/replay.ts` -- `replay(plan, draws, policy, { visibleAt })`: R24/R34.
- `app/src/engine/derive.ts` -- `derivePaths` (story 4.8) and `deriveDebrief` (5.4/5.6): add the adviser figure next to the existing ones.
- `app/src/engine/debrief/types.ts` -- `DebriefView`: add `adviser` and `adviserBands`.
- `app/src/ui/surfaces/execution.ts` `pathsHtml`, `app/src/ui/surfaces/debriefClose.ts` `aiHtml` -- one line each; `app/src/content/execution.ts` `PATHS`, `app/src/content/debriefClose.ts` `AI_PATH` -- the text.
- `app/src/ui/surfaces/debrief.fixture.ts` -- add the two new fields to the fixture.

## Tasks & Acceptance

**Execution:**
- [x] `app/src/engine/adviser/ownPlan.ts` -- new: `adviserRun(concept, draws, difficulty)` (plan + `aiPath`) and `adviserAt(concept, draws, difficulty, week)` (visible forecast) -- one pure source for both views.
- [x] `app/src/engine/derive.ts`, `debrief/types.ts` -- `PathsFigures.adviser: PathFigures`; `DebriefView.adviser`, `adviserBands`.
- [x] `app/src/content/*.ts`, `app/src/ui/surfaces/{execution,debriefClose}.ts`, `debrief.fixture.ts` -- one `<p data-path="adviser">` line each.
- [x] `app/src/engine/adviser/ownPlan.test.ts` and UI tests -- I/O matrix, determinism, the line renders.
- [x] `implementering/deferred-work.md` -- one entry: FR-22/FR-26 and the rules need a line for Rådgivers egen plan in a PRD PR (owner Trond).

**Acceptance Criteria:**
- Given any decided event, when the comparison shows, then `student` and `ai` are unchanged and a third line *Rådgivers egen plan* shows week and MNOK with targets.
- Given a finished playthrough, when the debrief shows, then the AI section has one line with the adviser plan's final week and cost against the targets.
- Given the same seed, concept and difficulty, when computed twice, then the figures are equal.

## Implementation Notes

- **Superseded 2026-12-11 by `spec-f7-ai-own-plan.md`.** Oskar decided AI-veien itself plays the AI's own plan (the R14 reference plan, always the best option), so the third line *Rådgivers egen plan* is removed and `ownPlan.ts` now serves AI-veien.

- Checkpoint 1 (spec approval): approved in advance by Trond, 2026-12-11 (Approve and continue).
- Implemented directly in this session (already a delegated agent with the full context), not through a further implementation subagent.
- `adviserAt` decides the adviser's events by `run.events[i].week <= week`: an event fires at its part's start, so these are exactly the events of parts started by `week` (R34), and none is left undecided in a started part.
- The UI lines reuse the existing `path-note` and `debrief-note` classes, so `styles.css` is untouched.
- Figures: seed 115, steel 7, easy: week 64, 172.452 MNOK (hand-checked in `ownPlan.test.ts`). Example (d)'s draws: week 65, 172.830 MNOK (debrief fixture).
- Verification (before review): `npm test` 97 files / 1709 tests pass; lint and tsc clean. After the review patches: 1710 pass.
- Review patch: `adviserAt(…, studentStarted)` also cuts at the first part the student has not started, so the adviser line never shows an actual duration ahead of the student (Edge Case Hunter). `derivePaths` passes the count from its own run.

## Spec Change Log

## Review Triage Log

Review pass 1 (Blind Hunter, Edge Case Hunter, Verification Gap; 2026-12-11).

| # | Layer | Finding | Verdict | Evidence / route |
|---|---|---|---|---|
| 1 | Edge | `adviserAt` used the student's week on the adviser's own (possibly faster) timeline, so an adviser part the student had not reached could count at its actual duration | medium | Real: the adviser plan has the same actual durations, so it revealed them early, against the intent. Patch: `adviserAt` takes the student's started-part count and cuts before the next adviser part; test at week 30 with 2 parts started. |
| 2 | Edge | Two adviser events at one part in the same week are both decided at that week | low | Matches the spec ("events in parts started by that week are decided"); the adviser's events need not match the student's index. The fix would need a new mapping. Rejected. |
| 3 | Edge | Test helper `followed` loops forever if `decideEvent` is refused | low | Real in a broken future; direct fix. Patch: throw when the state is unchanged. |
| 4 | Edge | "Adviser plan = AI path" test passes vacuously with no decisions | low | Direct fix. Patch: `expect(indices.length).toBeGreaterThan(0)`. |
| 5 | Edge, Blind | `aiPath` recomputed on every comparison and debrief render | low | At most 4 events: a few replays per render, not noticeable. A memo adds state. Rejected. |
| 6 | Blind | The debrief `AI_PATH.adviser` doc comment states the wrong format | low | Direct correction. Patch. |
| 7 | Blind | The band is plain text, not a badge | low | Deliberate: one plain line so the restyle PRs (F9/F10/F12) merge; the band is in words. Rejected. |
| 8 | Blind | PRD §8.3 still lists the feature as out of scope | false | Already recorded in deferred-work.md for a PRD PR (owner Trond); the fix is a PRD edit outside this PR. |
| 9 | Blind | The spec is not in the diff | false | The diff left out the untracked spec on purpose (it is the claims file); it is committed with the change. |
| 10 | Blind | The F7 UI test hard-codes the targets | low | Direct correction. Patch: `app.run.test.ts` reads `targets` from `derivePaths`. The debrief test keeps the fixture's literal text, as its neighbours do. |
| 11 | Blind | The R1 F7 test checks only that the paths differ; no case between events | low | Patch: the unrealistic plan's adviser figure is pinned to the worked 172.452 / week 64 (it does not depend on the student's plan), and week 30 is pinned at 168.823 / week 60. |
| 12 | Blind | The determinism test is weak | low | Covered by #11: the adviser figure is the same for two different student plans. No further change. |
| 13 | Blind | `adviserAt`'s comment hides its assumptions (event at part start, firing order) | low | Patch: the comment names R19 and the shared firing order. |
| 14 | Blind | "trekkene" is engine jargon, and the wording differs between the two lines | low | Patch: both say "med de samme faktiske varighetene og Rådgivers valg". The repeated line after each decision is kept (one line by brief). |
| 15 | Blind | The generic `Result` export name | low | Direct correction. Patch: `AdviserResult`. |
| 16 | Verification | No gaps found | — | — |

After the patches: `npm test` 97 files / 1710 tests pass; lint and `tsc --noEmit` clean. Nothing deferred.

## Design Notes

**How Rådgivers egen plan gets its events (new note, F7).** The events depend on the plan: R17 skips a risk the plan avoids, R18 measures the overrun against the plan's estimates, and R33 counts the other events. A plan with other estimates or responses can therefore have other events than the student's. The adviser's plan runs through the rules on its own, from the same seed: same draws, same actual durations, its own event list, each decided by R25 in its own run. The PRD lists this as out of MVP scope (§8.3) and FR-22/FR-26 do not mention it, so a PRD PR must add it (deferred-work entry).

## Verification

**Commands:**
- `npm test` (in `FraTomtTilTak/app`) -- all pass, worked-example and rule-coverage tests unchanged.
- `npm run lint`, `npx tsc --noEmit` -- clean.
