---
title: 'Story 4.8: Path comparison'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: 'b086d66faea405e71a49dd90dbd4ba1a736e646e'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After "Bekreft valg" (4.7) the run simply continues. The student never sees what the choice did against what the AI would have done (FR-22).

**Approach:** After each commit the run pauses, and the form column shows two path cards, "Din vei" and "AI-veien". Each shows the week and cost against the targets with an R29 band. "Fortsett byggingen" resumes playback.

## Boundaries & Constraints

**Always:**
- `derivePaths(state, index)` in `engine/derive.ts` is pure and reads only the log entry for event `index` (R34, FR-22):
  - **Din vei** is `replay` with the decisions before the event, the student's effect for it and no later events, visible at the event's week.
  - **AI-veien** is the R25 record's `visibleCost` and `visibleWeek`, computed from the same state at commit.
  - Each path gets its bands from `costBand` and `weekBand`, together with the AI's option id.
- When the student picked the AI's option (same id, and for hire the same h as R25 ranked, 12), both cards show the same figures.
- **UI (UX-DR16):**
  - The `path-card`s sit side by side in the form column. Each has the completion week and final cost against the target and a band badge (`BAND_CLASS`, `BAND_NAME`); the band is in words, not colour alone.
  - The AI card names the AI's choice. Focus goes to the panel title.
  - UiState `comparing` holds the event index. While it is set the clock is stopped, and Space does not toggle.
  - "Fortsett byggingen" clears `comparing` and sets `playing`. If the next event waits in the same week, its card opens.
- Text lives in `content/execution.ts`.

**Never:** no debrief AI path (R26, Epic 5), no milestone status (4.9), no new log entry or command (the comparison is derived).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| After commit | any decision | two cards, focus on the title, clock stopped, log unchanged by the panel | N/A |
| Din vei | committed option | equals `forecastOptions` visible for that option at the event week | N/A |
| AI-veien | same commit | equals the record's `visibleCost` and `visibleWeek` | N/A |
| Same choice | the student picks the AI's option | both cards show the same figures and bands | N/A |
| Bands | figures over the target | the band word matches `costBand`/`weekBand` | N/A |
| Fortsett | press | the panel closes and the clock runs (or the next card opens) | N/A |
| Space | while comparing | nothing | N/A |
| Bad index | no `eventDecided` for the index | `derivePaths` throws | RangeError |

</frozen-after-approval>

## Code Map

- `app/src/engine/derive.ts` -- add `derivePaths`. Reuse `replay`, `decisionsOf` and `targets`. `app/src/engine/targets.ts` -- `costBand`, `weekBand`.
- `app/src/engine/playthrough.ts` -- `EventDecided` (`choice.effect`, `recommendation.values`).
- `app/src/ui/surfaces/execution.ts`, `app/src/content/execution.ts` -- `pathsHtml`, text. `app/src/ui/surfaces/concept.ts` -- `BAND_CLASS`; `content/frame.ts` -- `BAND_NAME`.
- `app/src/ui/app.ts` -- `confirmChoice`, `renderRun` form key, handler `continueRun`, `togglePlay` guard. `app/src/ui/store.ts` -- UiState `comparing`.
- Tests: `app/src/engine/run.test.ts`, `app/src/ui/app.run.test.ts` (its `decide` helper must now press "Fortsett byggingen").

## Tasks & Acceptance

**Execution:**
- [x] `engine/derive.ts` + `engine/run.test.ts` -- `derivePaths`.
- [x] `content/execution.ts`, `ui/surfaces/execution.ts`, `ui/store.ts`, `ui/app.ts`, `styles.css` -- panel and flow.
- [x] `ui/app.run.test.ts` -- one test per I/O row; adapt the 4.7 tests.
- [x] `implementering/sprint-status.yaml` -- 4-8 → `done` in the merging PR (B6).

**Acceptance Criteria:**
- Given any seed, when every event is decided through the UI with "Fortsett byggingen" after each, then the run reaches stage 3, and every comparison matched `derivePaths` at its index.

## Implementation Notes

- Implemented and reviewed in this session, without subagents (Oskar working solo, 2026-12-07). Claimed first as draft PR #92 (B5).
- `derivePaths` finds the event's week by replaying the decisions before it, so "Din vei" equals the card's "Senere" for the committed option. The test asserts this.
- The panel is a form state (`paths:<index>`), like the card. The clock's run condition and `togglePlay` both check `comparing`.
- Screenshots (`.shots/oskar-stage2-flow.mjs`, local): when the student picks the AI's option, the cards are equal (uke 50, 164,1 MNOK). When the picks differ, they show 53/167,3 against 52/167,2, which matches the card. After the screenshots, the student card's note became "Du valgte «…»." to match the AI card's wording.
- Verified: `npm test` 1170 passed, 13 todo. `tsc`, `build` and `lint` are clean.

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | edge-case | `chosenAt` falls back to 'delay' when no entry is found. | false: `comparing` is set only after `decideEvent` was accepted, so the entry always exists. | rejected |
| 2 | adversarial | A hire at 16 against the AI's hire at 12 shows two different paths with the same option name. | false: these are two different paths (revision 11, the AI ranks at 12). The note names the option, and the figures differ honestly. | rejected |
| 3 | verification-gap | The panel's narrow cards wrap "164,1 MNOK / 171,0 MNOK På mål" onto two lines. | low: it is readable, and the layout belongs to the restyle. | rejected (low) |

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run build` and `npm run lint` (in `FraTomtTilTak/app`) -- expected: clean.
- Screenshot: `node .shots/stage2.mjs` (local, git-ignored), with the comparison panel checked by eye.
