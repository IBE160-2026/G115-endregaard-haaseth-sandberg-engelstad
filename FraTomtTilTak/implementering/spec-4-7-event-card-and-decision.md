---
title: 'Story 4.7: Event card and decision'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '43594c8a9ac744feb27743ad3043c8b049c12e2b'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/FraTomtTilTak/implementering/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The run (4.6) stops at its first event, and nothing can decide it. The student cannot read what happened or choose.

**Approach:** When the run waits, an event card replaces the progress panel. It shows the event, its 2–4 options from `eventOptions` with "nå", "senere" and a delta, and the AI's pick tagged (R25). "Bekreft valg" dispatches `decideEvent`, which appends one log entry. `decisionsOf` reads the decisions back from the log, so the run continues.

## Boundaries & Constraints

**Always:**
- **`decideEvent` (AD-8)** is `{ type, at, index, option: OptionId, h? }`.
  - It is accepted only in stage `'run'`, for the first undecided event, with an option that `eventOptions` offers in the student's state. W comes from `selectEvents(...).actual`, mode from `modeAt`, and h from the command.
  - It logs `{ kind: 'eventDecided', at, index, event, choice: { option, h?, effect }, recommendation: R25 record, warning: R20 record | null, warnings: [] }`.
  - The recommendation is `recommend(...)` over the options built without `h` (revision 11), with `visibleAt` the event's week.
  - `decisionsOf` returns each logged effect in index order, and null for the rest.
- **Card** (UX-DR14, UX-DR15, UX-DR24):
  - Focus moves to the event title (`h2`, tabindex -1), with 1–2 sentences of what happened. The text lives in `content/events.ts`.
  - One radio row per option, with nothing preselected:
    - **nå:** the part's weeks with this option (work + idle) and the option's own cost.
    - **senere:** the visible forecast (R34) week and cost (`forecastOptions`).
    - **delta:** against the current forecast in the top bar, e.g. "+2 uker · +1,7 MNOK", in `good` when the cost goes down (FR-35).
  - "Rådgiver anbefaler" (`badge-neutral`) tags the option with the record's option id. Rådgiver also posts it once per event in the window.
- **Hire stepper** (FR-33, R21, R32):
  - It runs from 4 to 16 in steps of 4 and starts at 12. Its h rebuilds the hire row's figures.
  - Minus is `aria-disabled` at 4. Plus is `aria-disabled` at `maxHire()`, with "Maks 40 på byggeplassen samtidig" beside it.
  - Reaching the max posts the R32 record (from `hireOption` at max + 4) once per event.
- **Heavy overtime** (R20): when it is selected, the row shows a yellow warning (`infobar-warning`), and one Varsel is posted per event. It is logged via `decideEvent`.
- "Bekreft valg" stays `aria-disabled` until an option is selected. After a commit the panel returns and the run resumes. "Fortsett byggingen" and path comparison are 4.8.
- Space never toggles the run while the card is open, and there is no timer.

**Never:** no path comparison (4.8), no milestone status (4.9), no changes to option building or ranking (4.3–4.5).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Card | the run waits at E1 (plan C) | focus on the title, 3 rows (delay, overtime, hire), one tag | N/A |
| Figures | E1, plan C, seed with drawsD's E1 at groundworks | delay and overtime rows show forecasts equal to `forecastOptions` visible | N/A |
| Stepper | plus ×1 from 12 | h 16, plus disabled with the note, one R32 message; minus to 4 is disabled at 4 | N/A |
| Heavy overtime | second overrun option on an overtime part | warning row and one Varsel; logged warning on commit | N/A |
| Opportunity | O1 | take-row delta in `good` | N/A |
| Commit | select, "Bekreft valg" | one `eventDecided` entry; `decisionsOf[index]` = effect; run resumes past the event | N/A |
| Refused | wrong index, unknown option, stage not run, h > max | same state | N/A |
| Whole run | every event decided by its first option | stage 3 after the last week | N/A |

</frozen-after-approval>

## Code Map

- `app/src/engine/playthrough.ts` -- `Command`, `LogEntry`, `reduce`, `decisionsOf`.
- `app/src/engine/options.ts` -- `eventOptions`, `forecastOptions`, `hireOption`, `maxHire`, `isRefused`. `app/src/engine/adviser/recommend.ts` -- `recommend`. `app/src/engine/replay.ts` -- `modeAt`.
- `app/src/engine/derive.ts` -- `deriveRun` (the current forecast for the delta).
- `app/src/ui/surfaces/execution.ts`, `app/src/content/execution.ts` -- add the card builder and text. New `app/src/content/events.ts` (event and option names, uses `RISK_NAME`, `PART_NAME`).
- `app/src/ui/app.ts` -- `renderRun` (card when `isWaiting`), handlers `chooseOption`, `hireStep`, `confirmChoice`; Space guard.
- `app/src/ui/store.ts` -- UiState `chosen`, `hire`, the per-event message flags; `AdviserMessage` kinds `recommendation`, `capacity`, `overtimeCap` (`ui/adviserWindow.ts`, `content/adviser.ts`).
- `app/src/styles.css`.

## Tasks & Acceptance

**Execution:**
- [x] `engine/playthrough.ts` + `engine/run.test.ts` -- `decideEvent`, `eventDecided`, `decisionsOf` from the log.
- [x] `content/events.ts`, `content/execution.ts`, `content/adviser.ts` -- text.
- [x] `ui/surfaces/execution.ts`, `ui/store.ts`, `ui/adviserWindow.ts` -- card, UiState, messages.
- [x] `ui/app.ts`, `styles.css` -- wiring.
- [x] `ui/run.test.ts` -- one test per I/O row.
- [x] `implementering/sprint-status.yaml` -- 4-7 → `in-progress`.

**Acceptance Criteria:**
- Given any seed, when every event is decided by its first option through the UI, then the log has one `eventDecided` per event and the run reaches stage 3.

## Implementation Notes

- Implemented and reviewed in this session, without subagents (Oskar working solo, 2026-12-07).
- `pendingEvent(state)` (engine) gives the waiting event with its W, mode, week and earlier effects. `decideEvent` and `deriveCard` both build from it, so the card and the log cannot disagree.
- `deriveCard(state, h)` in `engine/derive.ts` gives the rows (now, later, delta), the R25 record and the R32 record. The UI only words them.
- The 4.6 test stand-in (a mocked `decisionsOf`) is gone. The end of a run is now reached by deciding every event through the UI.
- When the next event fires in the same week, the card for it opens straight after the commit, with no panel in between.
- Verified: `npm test` 1102 passed, 13 todo. `tsc --noEmit` and `npm run build` are clean, and `biome check` is clean on the changed files.

## Review Triage Log

| # | Lens | Finding | Verdict | Route |
|---|---|---|---|---|
| 1 | edge-case | Two events in the same week: after "Bekreft valg" the next card opens at once, and a test loop that pressed "Hopp til neste hendelse" broke. | false (app): the run waits at the new event, as R19 orders it. Only the test helper assumed a panel, and it is fixed (`advance`). | rejected |
| 2 | adversarial | The card's figures are recomputed (several replays) on every UiState change while it is open. | false: the clock is stopped while the card is open, so renders come only from clicks, and a replay is a fold over six parts. | rejected |
| 3 | blind | "Sett inn tiltak" does not name each risk's own measure. | low: the R10 alternatives have no student-facing names yet, and naming them is new content. | rejected (low) |

## Verification

**Commands:**
- `npm test`, `npx tsc --noEmit -p .`, `npm run build` (in `FraTomtTilTak/app`) -- expected: clean.
