---
title: 'Story 4.6: Execution surface and playback'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '1a0b035b22029699c3a28c164d84b68bf961b9e6'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After approval the game stops, because there is no stage 2. The student never sees the weeks pass or the forecast.

**Approach:** "Start byggingen" on the approved Legg frem moves the playthrough to `stage: 'run'`. The top bar and the rail switch to stage 2, a progress panel replaces the form, and a shell clock moves a playback cursor (UiState) over the run.

## Boundaries & Constraints

**Always:**
- `reduce` gets two commands, and both log nothing:
  - `startRun` is accepted only when the plan is approved and the stage is `'plan'`.
  - `finishRun` is accepted only when the stage is `'run'` and no event is undecided (`decisionsOf(state)`, which is all null until 4.7).
- `deriveRun(state, week)` returns the full run, `timelineAt`, the visible forecast (R34 at `week`) and the reserve left (the reserve minus `reserveUse`, cost and weeks). Pure, and nothing is stored.
- Top bar:
  - The stage label is "Stadium 2 av 3: Gjennomføring".
  - The three cards are *Prognose sluttkostnad*, *Prognose ferdig* and *Reserve igjen*, cost and target and weeks and target.
  - The reserve card warns when the cost or the weeks left reach 0, and Rådgiver notes it once.
- The rail shows "Uke N" and the six parts with weeks done of their total, in words and not by colour alone.
- Playback:
  - One week per tick of `WEEK_MS` = 2000 (one constant, story 6.5).
  - The run stops at the first undecided event.
  - The panel has "Pause"/"Fortsett" and "Hopp til neste hendelse".
  - Space toggles the run when focus is not on an input, select, textarea, button or contenteditable element.
  - At `run.week`, with nothing undecided, the shell dispatches `finishRun`. Stage 3 then shows "Stadium 3 av 3: Evaluering" with the final cost and week as a placeholder.
- `AppDeps.clock?: { every(ms, fn): () => void }`. `main.ts` passes `setInterval`. Tests pass a fake clock or none.
- Text goes in `content/` (Norwegian, "du"). Surfaces are pure HTML builders (AD-17).

**Never:** no event card, decisions or path comparison (4.7, 4.8), no milestone status (4.9), no 3D progress (4.10). Do not remove `?ramme`. No changes to replay, events or options.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Start | approved, "Start byggingen" | stage 'run', stage 2 label and cards, rail at uke 0, focus on the panel title | N/A |
| (c) week 0 | plan C | 163,4 MNOK, uke 49, reserve 3,0 MNOK · 4 uker (rules re-base wins over the 161,6 in epics.md) | N/A |
| Ticks | fake clock, 3 ticks | week 3, rail and cards follow | N/A |
| Stop | an undecided event's week | the clock stops, the panel shows the wait, and more ticks change nothing | N/A |
| Space | body / adviser field or a button | toggles / nothing | N/A |
| Skip | at week 0 | the cursor goes to the first event's week | N/A |
| Reserve used | visible forecast past the reserve | warning state, one note | N/A |
| Commands | `startRun` before approval or twice; `finishRun` with an event open | refused | N/A |
| End | a controller with no undecided events | `finishRun`, stage 3 placeholder | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/playthrough.ts` -- `Command`, `reduce` (the `approved` guard must let the new commands through), and new `decisionsOf`.
- `app/src/engine/derive.ts` -- new `deriveRun`. Reuse `replay`, `timelineAt` and `reserveUse`.
- `app/src/ui/app.ts` -- `AppDeps`, `render()` (branch on `stage`), `handlers`, root `keydown`.
- `app/src/ui/frame.ts` -- the stage label. `app/src/ui/surfaces/present.ts` -- the approved note.
- New `app/src/ui/surfaces/execution.ts` and `app/src/content/execution.ts`.
- `app/src/ui/store.ts` -- UiState `week`, `playing`, `reserveNoted`; `AdviserMessage` `'reserveUsedUp'` (`ui/adviserWindow.ts`).
- `app/src/main.ts`, `app/src/styles.css`.

## Tasks & Acceptance

**Execution:**
- [x] `engine/playthrough.ts`, `engine/derive.ts` + tests -- commands, `decisionsOf`, `deriveRun`.
- [x] `content/execution.ts`, `ui/surfaces/execution.ts`, `ui/store.ts`, `ui/adviserWindow.ts` -- text, builders, UiState, the note.
- [x] `ui/app.ts`, `ui/frame.ts`, `ui/surfaces/present.ts`, `main.ts`, `styles.css` -- wiring, the clock and Space.
- [x] `ui/app.test.ts` -- one test per I/O row.
- [x] `implementering/sprint-status.yaml` -- 4-6 → `in-progress`.

**Acceptance Criteria:**
- Given stage 2, when the fake clock ticks to an event's week, then the cards equal `deriveRun` at that week, and further ticks leave the cursor there.

## Implementation Notes

- Implemented and reviewed in this session, without subagents (Oskar working solo, 2026-12-07).
- `isWaiting`, `isFinished` and `reserveUsedUp` live in `ui/surfaces/execution.ts`, so the panel and the clock use the same test for "stopped".
- The run test reaches stage 3 by mocking `decisionsOf` (and `reduce` for `finishRun`), because 4.7's decisions do not exist yet. The engine side of `finishRun` is tested in `engine/run.test.ts`.
- Verified: `npm test` 1090 passed, 13 todo. `tsc --noEmit` and `npm run build` are clean, and `biome check` is clean on the changed files. The 13 files it flags are untouched (the known CRLF issue).

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | edge-case | The stage 2 cards hold "Reserve" and "MNOK", but `renderRun` never called `markCards`, so those terms had no explanation there (story 2.10). | low: every student sees these cards. | patch: `markCards()` at the end of `renderRun`. |
| 2 | verification-gap | The reserve test's seed search had no upper bound, so a rules change could make it hang instead of fail. | low | patch: stop at 1000 and assert that a seed was found. |
| 3 | blind | The top bar's warning count is not updated in stage 2. | false: after approval the draft is frozen, so `warn(state)` cannot change, and the shown count stays current. | rejected |
| 4 | adversarial | Space on a focused button both clicks it and toggles the run. | false: the listener skips buttons, fields and terms, and the test presses Space on "Hopp til neste hendelse" and in the adviser field. | rejected |
| 5 | edge-case | A plan with a reserve of 0 shows the warning and the note at week 0. | false: the reserve is used up from the start, and the spec defines the warning as a part being 0. | rejected |

## Design Notes

Until 4.7 no event can be decided, so a real run stops at its first event. The end is tested through the controller and through `reduce`.

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run build`, `npx biome check src` (in `FraTomtTilTak/app`) -- expected: clean.
- Manual: `npm run dev`, `?ramme&seed=115`. Approve a plan, start, and watch it stop at the first event.
