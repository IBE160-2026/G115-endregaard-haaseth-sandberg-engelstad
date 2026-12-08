---
title: 'Story 5.5: Debrief: plan against actual, milestones and past warnings'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: '26767af3e9f1c1cb51bc015b635dbbc10a889760'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Stage 3 shows only the final cost and week. The student never sees their plan over what happened, or the warnings they overrode beside the result (FR-15, FR-23, FR-32).

**Approach:**
- A pure `planVsActual(plan, run, openWarnings)` gives:
  - each part's planned and actual weeks
  - each milestone's final state
  - each warning open at approval, with what happened
- The *Plan mot faktisk* section draws this as a Gantt overlay with "Vis som tabell", the milestones and the warnings in words.

**Decisions (Oskar, 2026-12-08):**
- The section is its own module. Until Trond's 5.4 debrief page is merged, it shows in stage 3 under the finished panel. 5.4 then places it in its section order (4, after *Det som betydde mest*).
- The R9 warning is shown without the reference project it cites. That source arrives with retro item B1 (group decision, then Hedda).

## Boundaries & Constraints

**Always:**
- **Planned weeks:** each part starts where the part before it ends, from week 0, using the approved estimates (as in `ui/gantt.ts`). Actual weeks are the full run's `parts[p].start/finish`.
- **Late:** a part is late when its actual finish is after its planned finish. The row says "N uker for sent" in text, as well as the colour.
- **Milestones:** each shows its week, its part's actual finish and its final R31 state, from `milestoneState(week, finish, finish)` (`Nådd` or `Ikke nådd`), using the names from 4.9.
- **Past warnings:** taken from the `planApproved` entry's `openWarnings`.
  - **R9 on a part:** "Rådgiver advarte: rundt {reference} uker. Du planla {estimate}. Faktisk: {actual}." The reference is from `referenceDurations(plan.concept)`, and the actual is the part's run duration. If the actual is no closer to the reference than to the estimate (|actual − reference| ≥ |actual − estimate|), it adds "Her tok Rådgiver feil: det gikk som du planla."
  - **FR-13 cost and week:** the warning label (5.7's `warningLabel`), plus the final figure against the target. It is "right" when the final figure misses the target, and otherwise it adds "Her tok Rådgiver feil."
  - **Any other key:** the label only.
- "Vis som tabell" is a `<details>` with one row per part: plan from–to, actual from–to, and status. It has the milestone rows under it.
- The section markup follows 5.4's pattern: `<section class="card debrief-section" id="debrief-plan" data-section="plan">` with an `h2` titled "Plan mot faktisk".
- The text lives in the new `content/debriefPlan.ts`.

**Never:**
- no edits to Trond's 5.4 files (not on `main`)
- no citation field (B1)
- no other debrief section
- no engine change outside the new pure function

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| On time | every part finishes by its plan | no late rows, status "I rute" | N/A |
| Late part | frame plan 19→26, actual 22→33 | "7 uker for sent" | N/A |
| Milestone | Råbygg ferdig week 29, frame finishes 33 | week 29, actual 33, *Ikke nådd* | N/A |
| R9 right | ref 13, planned 10, actual 16 | "Rådgiver advarte: rundt 13 uker. Du planla 10. Faktisk: 16." | N/A |
| R9 wrong | ref 13, planned 10, actual 10 | the same, plus "Her tok Rådgiver feil …" | N/A |
| FR-13 cost wrong | final cost ≤ target | label, figures, "Her tok Rådgiver feil." | N/A |
| No warnings | `openWarnings` empty | "Ingen varsler stod åpne da du godkjente planen." | N/A |

</frozen-after-approval>

## Code Map

- **New `engine/debrief/planActual.ts`:** pure `planVsActual(plan: ApprovedPlan, run: Run, openWarnings, targets)`.
  - It takes data, not a `Playthrough`, like Hedda's `bridge.ts`, `impact.ts` and `trust.ts`.
  - It uses `referenceDurations` (`engine/concept.ts`), `milestoneState` (`engine/derive.ts`) and `PARTS`.
- **New `content/debriefPlan.ts`:** the title, headings, status words and the warning sentences. Reuse `PART_NAME`/`MILESTONE_NAME`/`GANTT` (`content/schedule.ts`), `MILESTONES_RUN.state` (`content/execution.ts`), `warningLabel` (`content/decisionLog.ts`) and `formatNokAsMnok`/`formatWeek`.
- **New `ui/surfaces/debriefPlan.ts`:** `debriefPlanHtml(view)`.
  - The SVG overlay has two bars per part: plan (outline) and actual (solid, `g-late` when late). It has the target line and a diamond for each milestone.
  - It has the table and the warnings list.
  - The layout follows `ui/gantt.ts` (LABEL_W, CHART_W, ROW_H, axis steps). Lift those helpers rather than copy them.
- `ui/app.ts` `renderRun`, stage 3 branch: `finishedHtml(f) + debriefPlanHtml(planVsActual(…))`. The run is `f.run`, and the open warnings come from the `planApproved` log entry.
- `styles.css`: the plan and actual bars, the late colour and the warnings list (new rules at the end).
- **Tests:**
  - `engine/debrief/planActual.test.ts`: the matrix
  - `ui/app.run.test.ts`: stage 3 shows the section, the table and a warning

## Tasks & Acceptance

**Execution:**
- [x] `engine/debrief/planActual.ts` + test
- [x] `content/debriefPlan.ts`, `ui/surfaces/debriefPlan.ts`, `styles.css`
- [x] `ui/app.ts` + `ui/app.run.test.ts`
- [x] `implementering/sprint-status.yaml`: 5-5 `done` in the merging PR (B6)

**Acceptance Criteria:**
- Given a finished run, when stage 3 opens, then *Plan mot faktisk* shows every part's planned and actual weeks, with late parts named in text.
- Given "Vis som tabell", when it is opened, then the same data shows as a table.
- Given a plan approved over an R9 warning, when the section renders, then the warning shows again beside the actual weeks.

## Implementation Notes

- Implemented and reviewed in this session without subagents (Oskar merges his own PRs on 2026-12-08). The story was claimed first as draft PR #112 (B5).
- **`ui/gantt.ts`:** `ganttAxis` and `GANTT_LAYOUT` are lifted out of `ganttSvgHtml`, so both charts share the axis and the sizes. The stage 1 Gantt tests are unchanged.
- **Placement:** the section shows under `finishedHtml` in stage 3. When Trond's 5.4 lands, `debriefHtml` should take `debriefPlanHtml(planVsActual(…))` as section 4. The markup already follows his `section()` pattern (`card debrief-section`, `data-section="plan"`).
- **Screenshot:** `.shots/oskar-5-5-plan.mjs` (local), seed 1, Råbygg at 3 weeks. The section shows three past warnings:
  - Grunnarbeid: 13/10/25
  - Råbygg: 6/3/5 (Rådgiver right)
  - the budget: 201,2 against 171,0 MNOK

  Late parts read "N uker for sent", and the table opens.
- Verified:
  - `npm test` gives 1355 passed and 6 todo.
  - `tsc` and `build` are clean.
  - `biome check src` is clean.
## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | blind | In stage 3 the section sits in the narrow form column, so the chart (min 600 px) scrolls sideways. | low: it is readable by scrolling, and the table holds the same data. Its home is the full-width debrief page from 5.4, which places it there. | rejected (low) |
| 2 | edge-case | Parts after a late part are also "late", so one overrun turns every later row red. | false: that is what happened. Each later part did finish after its planned week, and the text gives the weeks for each. The rule ("actual finish after planned finish") is in the frozen intent. | rejected |
| 3 | edge-case | `planVsActual` reads the first `planApproved` entry; a second approval would be missed. | false: `reduce` accepts `approvePlan` only once (the plan is frozen after approval), so the log has at most one. | rejected |
| 4 | verification-gap | The app test does not force an R9 warning in stage 3. | low: the R9 wording is tested in `planActual.test.ts` (right and wrong), and the screenshot shows it in the page. The app test checks that the warnings region renders. | rejected (low) |
## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .`, `npm run build` and `npx biome check src`. All four should be clean.

**Manual checks:**
- Screenshot stage 3 after a plan approved with Råbygg at 3 weeks. The R9 warning, the late bars and the table should all be there.
