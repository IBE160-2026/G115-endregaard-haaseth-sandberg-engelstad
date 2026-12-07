---
title: 'Story 4.9: Milestone status during the run'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '4ea45f6cf16c0c396d605f8ff954c49c01fd6e8d'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** In stage 2 the rail shows the six parts, but not the 2–3 milestones the student kept in stage 1. The student cannot see a milestone slip while there is still time to respond (FR-32).

**Approach:** `deriveRun` gives each approved milestone an R31 state at the playback week, and the rail lists them under the parts, with the state in words: *Planlagt*, *I fare*, *Nådd* or *Ikke nådd*.

## Boundaries & Constraints

**Always:**
- Use a pure `milestoneState(milestoneWeek, finish, now)` in `engine/derive.ts`, where `finish` is the part's finish in the visible run (R34) and `now` is the clamped playback week. It checks R31 in order:
  - **Nådd:** `finish ≤ now` and `finish ≤ milestoneWeek`
  - **Ikke nådd:** either finished late, or `now > milestoneWeek` while the part is unfinished
  - **I fare:** `finish > milestoneWeek`
  - **Planlagt:** none of the above
- `RunFigures.milestones` is one `{part, week, state}` per `approved.milestones`, in plan order. It is derived, never stored (AD-7).
- It is re-checked on every render: each week and after each decision.
- **Rail (UX-DR4):** add a "Milepæler" list under the parts. Each row has the milestone name (`MILESTONE_NAME`), the week ("uke 29") and a badge with the state in words:
  - neutral for *Planlagt*
  - warn for *I fare*
  - ok for *Nådd*
  - bad for *Ikke nådd*

  The text is always shown, so the state is never told by colour alone. In stage 3 the rail shows the final states.
- Text lives in `content/execution.ts`.
- Worked example (e) becomes tests (`checkRule('R31')`), R31 is added to `built`, and R31 leaves `pending`; the ceiling drops to 0.

**Never:**
- no debrief milestone table (Epic 5)
- no cost or time effect (R31)
- no new command, log entry or UiState
- no change to stage 1's milestone step

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Example (e), week 0 | plan (c), unedited milestones 29/37 | both *Planlagt* | N/A |
| Example (e), week 12 | E1 delay and E5 impact decided | visible 39/47, both *I fare* | N/A |
| Example (e), week 30 | groundworks still running | *Råbygg ferdig* *Ikke nådd*, *Tett bygg* *I fare* | N/A |
| On time | part finishes at or before its week | *Nådd* | N/A |
| Late finish | part finishes after its week | *Ikke nådd* | N/A |
| Edited week | example (e) variant, week 41 | ends *Nådd* | N/A |
| Rail | any state | name, week, badge text | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/derive.ts`: `deriveRun`, `RunFigures` (`visibleRun.parts[p].finish`, `timeline.week`). `state.approved.milestones` holds `{part, week}` with the weeks resolved at approval (`engine/playthrough.ts` `ApprovedPlan`).
- `app/src/ui/surfaces/execution.ts`: `runRailHtml`. Badge classes: `BAND_CLASS` in `ui/surfaces/concept.ts` (badge-ok/warn/bad) and `.badge-neutral` (4.7). `content/schedule.ts`: `MILESTONE_NAME`.
- `app/src/content/execution.ts`: add `MILESTONE_STATE` names and a `milestones` heading/week to `RUN`. `styles.css`: the rail list.
- Tests:
  - `engine/run.test.ts`: R31 tests for `milestoneState` and `deriveRun.milestones`
  - `engine/worked-examples.test.ts`: example (e) `actual`s. These come from `replay(replayPlanC, tableCD(), decide({...}), {visibleAt})`. The debrief answer reads the full run's finishes.
  - `engine/rule-coverage.test.ts`
  - `ui/app.run.test.ts`: rail rows

## Tasks & Acceptance

**Execution:**
- [x] `engine/derive.ts` + `engine/run.test.ts`: `milestoneState`, `RunFigures.milestones`
- [x] `engine/worked-examples.test.ts`, `engine/rule-coverage.test.ts`: example (e), R31 built
- [x] `content/execution.ts`, `ui/surfaces/execution.ts`, `styles.css`: the rail list
- [x] `ui/app.run.test.ts`: the rail shows the states in words and follows playback
- [x] `implementering/sprint-status.yaml`: set 4-9 to `done` in the merging PR (B6)

**Acceptance Criteria:**
- Given example (e), when the run passes weeks 0, 12 and 30, then *Råbygg ferdig* goes from *Planlagt* to *I fare* to *Ikke nådd*.
- Given a part that finishes on time, when it finishes, then its milestone shows *Nådd* in the rail.
- Given any status, when it is shown in the rail, then it has a text label.

## Implementation Notes

- Implemented and reviewed in this session without subagents (Oskar is working solo, 2026-12-07). The story was claimed first as draft PR #97 (B5).
- `milestoneState` uses the visible run's finish for "finished" too. A part that has finished has started, and a started part counts at its actual weeks (R34), so it matches the full run. The rail and the debrief therefore agree.
- Example (e) is computed with `replay` and `milestoneState` directly. Its debrief answer reads the full run's finishes and does not build the Epic 5 table. This also empties `pending` in `rule-coverage.test.ts`, so every rule now has a running test.
- Screenshots (`.shots/oskar-stage2-flow.mjs`, local):
  - Week 12: groundworks runs 11 weeks, so the frame finishes in week 30. That is after week 29, so *Råbygg ferdig* shows *I fare*.
  - Stage 3: both milestones show *Ikke nådd* (frame finished in week 33, envelope in week 43).
- Verified:
  - `npm test` gives 1192 passed and 6 todo.
  - `tsc` and `build` are clean.
  - `lint` is clean for the changed files. The 9 local errors are CRLF line endings in untouched `api/` files.

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | edge-case | While the cursor waits at an event, a milestone could show a stale state. | false: `deriveRun` uses the clamped `timeline.week` for both the visible run and `now`, and the rail re-renders after each decision. | rejected |
| 2 | edge-case | The badges were made for light cards, and the rail is dark. | low: the screenshots show readable text on every badge, and the state is in words. The rail's look belongs to the restyle. | rejected (low) |
| 3 | verification-gap | A state change in the rail is not announced to screen readers. | low: the rail is not a live region, the same as the parts. The panel's status line and the adviser carry the announcements. | rejected (low) |

## Verification

**Commands:**
- In `FraTomtTilTak/app`, run `npm test`, `npx tsc --noEmit -p .`, `npm run build` and `npm run lint`. All four should be clean.
- Take a screenshot with `node .shots/oskar-stage2-flow.mjs` (local) and check the rail by eye.
